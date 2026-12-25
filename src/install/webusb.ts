/** Finds and opens the update mode of the KordBot's chip through the browser's own chooser. */
import { Dfu, DFU_FILTER, DfuError, sectors, type Sector } from "./dfu.js";
export interface Opened { chip: Dfu; sectors: Sector[]; close(): Promise<void> }
export const usbSupport = () => typeof navigator !== "undefined" && "usb" in navigator;

/** A string of the device, asked for directly: some systems leave the browser without the interfaces' names. */
async function names(d: USBDevice): Promise<Map<string, string>> {
  const get = async (type: number, index: number, lang: number, n: number) => {
    const r = await d.controlTransferIn({ requestType: "standard", recipient: "device", request: 6, value: (type << 8) | index, index: lang }, n);
    if (r.status !== "ok" || !r.data) throw new DfuError("the unit doesn't say what it is");
    return new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength);
  };
  const c = await get(2, 0, 0, 1024), out = new Map<string, string>();
  for (let i = 0; i + 1 < c.length && c[i]! > 1; i += c[i]!) if (c[i + 1] === 4 && c[i + 8]) {
    const s = await get(3, c[i + 8]!, 0x409, 255);
    out.set(`${c[i + 2]}.${c[i + 3]}`, String.fromCharCode(...Array.from({ length: (s[0]! - 2) >> 1 }, (_, k) => s[2 + 2 * k]! | (s[3 + 2 * k]! << 8))));
  }
  return out;
}
export async function open(): Promise<Opened> {
  const d = await navigator.usb.requestDevice({ filters: [DFU_FILTER] }).catch((e: unknown) => {
    throw e instanceof DOMException && e.name === "NotFoundError" ? new DfuError("No unit was chosen. If the list was empty, the KordBot isn't in update mode yet.") : e;
  });
  await d.open();
  try {
    if (!d.configuration) await d.selectConfiguration(1);
    const asked = await names(d).catch(() => new Map<string, string>());
    for (const i of d.configuration!.interfaces) for (const a of i.alternates) {
      if (a.interfaceClass !== 0xfe || a.interfaceSubclass !== 1) continue;
      const name = asked.get(`${i.interfaceNumber}.${a.alternateSetting}`) ?? a.interfaceName ?? "";
      if (!/^@Internal Flash/.test(name)) continue;
      await d.claimInterface(i.interfaceNumber);
      await d.selectAlternateInterface(i.interfaceNumber, a.alternateSetting);
      return { chip: new Dfu(d, i.interfaceNumber), sectors: sectors(name), close: () => d.close().catch(() => undefined) };
    }
    throw new DfuError("This isn't a KordBot in update mode.");
  } catch (e) { await d.close().catch(() => undefined); throw e; }
}
