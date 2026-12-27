/** For tests/firmware.mjs: simulated KordBots in update mode behind navigator.usb, and a save dialog that only counts. */
import type { Setup } from "jtx-panel-kit/install/dfu";
import { FakeChip, FLASH_NAME } from "jtx-panel-kit/testing/fakechip";
const w = window as unknown as Record<string, unknown>;
const unit = (image: Uint8Array) => {
  const c = new FakeChip(image);
  let open = false;
  const alt = { alternateSetting: 0, interfaceClass: 0xfe, interfaceSubclass: 1, interfaceName: FLASH_NAME };
  const need = () => { if (!open) throw new DOMException("The device must be opened first.", "InvalidStateError"); };
  return { chip: c, configuration: { interfaces: [{ interfaceNumber: 0, alternates: [alt] }] }, async open() { open = true; }, async close() { open = false; }, async selectConfiguration() {}, async claimInterface() { need(); }, async selectAlternateInterface() { need(); },
    async controlTransferOut(s: Setup, d?: BufferSource) { need(); return c.controlTransferOut(s, d); },
    async controlTransferIn(s: Setup, n: number) { need(); return s.requestType === "standard" ? { status: "stall" } : c.controlTransferIn(s, n); } };
};
const t = { units: [] as ReturnType<typeof unit>[], now: -1, saves: 0, save: "ok" as "ok" | "cancel" | "fail", add(b64: string, change = -1) { const d = Uint8Array.from(atob(b64), (x) => x.charCodeAt(0)); if (change >= 0) d[change]! ^= 1; t.units.push(unit(d)); } };
w.t = t;
Object.defineProperty(navigator, "usb", { configurable: true, value: { async requestDevice() { const u = t.units[t.now]; if (!u) throw new DOMException("No device selected.", "NotFoundError"); return u; } } });
w.showSaveFilePicker = async () => { if (t.save === "cancel") throw new DOMException("cancelled", "AbortError"); return { async createWritable() { if (t.save === "fail") throw new Error("disk full"); return { async write() {}, async close() { t.saves++; } }; } }; };
