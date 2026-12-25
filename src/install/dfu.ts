/** The STM32's own update mode (DfuSe, ST's application note AN3156) over WebUSB: read, erase, write. Nothing here is the KordBot's; what may be
 *  written where is `kordbot.ts`. Never asks to remove read protection: that erases the chip. Written from the note; `webdfu` (devanlai, ISC), which the maker's
 *  own updater uses, showed that a browser can do it. */
import { sleep } from "jtx-panel-kit/src/core/timer.js"; // keeps time in a hidden tab, where setTimeout slows to one a second

export const DFU_FILTER = { vendorId: 0x0483, productId: 0xdf11 };
const DNLOAD = 1, UPLOAD = 2, GETSTATUS = 3, CLRSTATUS = 4, ABORT = 6;
const IDLE = 2, DNBUSY = 4, DNLOAD_IDLE = 5, UPLOAD_IDLE = 9, ERROR = 10;
export class DfuError extends Error {}

/** The part of a USBDevice this needs. */
export interface UsbLike {
  controlTransferOut(setup: USBControlTransferParameters, data?: BufferSource): Promise<{ status?: string; bytesWritten: number }>;
  controlTransferIn(setup: USBControlTransferParameters, length: number): Promise<{ status?: string; data?: DataView }>;
}
export interface Sector { at: number; size: number }
/** "@Internal Flash  /0x08000000/04*016Kg,01*064Kg,07*128Kg" as sectors that can be read, erased and written. */
export function sectors(name: string): Sector[] {
  const m = /^@.*?\/0x([0-9a-f]+)\/(.+)$/i.exec(name.trim());
  if (!m) return [];
  let at = parseInt(m[1]!, 16);
  const out: Sector[] = [];
  for (const part of m[2]!.split(",")) {
    const q = /^(\d+)\*(\d+)([ KM])([a-g])$/i.exec(part.trim());
    if (!q || q[4]!.toLowerCase() !== "g") return []; // g: readable, erasable and writable
    const size = Number(q[2]) * { " ": 1, K: 1024, M: 1048576 }[q[3]!.toUpperCase() as " " | "K" | "M"]!;
    for (let i = 0; i < Number(q[1]); i++, at += size) out.push({ at, size });
  }
  return out;
}

export class Dfu {
  constructor(private readonly usb: UsbLike, private readonly iface: number, readonly block = 2048, private readonly rest: (ms: number) => Promise<unknown> = (ms) => sleep(ms)) {}
  private setup(request: number, value: number): USBControlTransferParameters {
    return { requestType: "class", recipient: "interface", request, value, index: this.iface };
  }
  private async out(request: number, value = 0, data?: Uint8Array) {
    const r = await this.usb.controlTransferOut(this.setup(request, value), data as BufferSource | undefined);
    if (r.status !== "ok" || r.bytesWritten !== (data?.length ?? 0)) throw new DfuError(`the unit didn't take request ${request} (${r.status})`);
  }
  private async status() {
    const r = await this.usb.controlTransferIn(this.setup(GETSTATUS, 0), 6);
    if (r.status !== "ok" || r.data?.byteLength !== 6) throw new DfuError("no status from the unit");
    const d = r.data;
    return { status: d.getUint8(0), wait: d.getUint8(1) | (d.getUint8(2) << 8) | (d.getUint8(3) << 16), state: d.getUint8(4) };
  }
  /** To the idle state, from wherever an earlier job left it. */
  async ready() {
    for (let i = 0; i < 4; i++) {
      const s = await this.status();
      if (s.state === IDLE) return;
      await this.out(s.state === ERROR ? CLRSTATUS : ABORT);
    }
    throw new DfuError("the unit doesn't come to rest");
  }
  /** After a command or a block: the first status starts it, then wait until it is done. */
  private async finish(what: string) {
    let s = await this.status();
    for (let i = 0; s.state === DNBUSY && i < 500; i++) {
      await this.rest(Math.min(Math.max(s.wait, 1), 5000));
      s = await this.status();
    }
    if (s.state !== DNLOAD_IDLE || s.status) {
      await this.out(CLRSTATUS).catch(() => undefined);
      throw new DfuError(`${what} failed (status ${s.status}, state ${s.state})`);
    }
  }
  private async command(op: number, at: number, what: string) {
    await this.out(DNLOAD, 0, Uint8Array.from([op, at & 255, (at >>> 8) & 255, (at >>> 16) & 255, at >>> 24]));
    await this.finish(what);
  }
  async read(at: number, size: number, tell: (done: number) => void = () => undefined): Promise<Uint8Array> {
    await this.ready();
    await this.command(0x21, at, "setting the address");
    await this.ready();
    const out = new Uint8Array(size);
    // whole blocks always: the note can be read as if a shorter one were counted by its own length
    for (let done = 0, n = 2; done < size; n++) {
      const want = Math.min(this.block, size - done);
      const r = await this.usb.controlTransferIn(this.setup(UPLOAD, n), this.block);
      if (r.status !== "ok" || r.data?.byteLength !== this.block) throw new DfuError(`reading stopped at ${done} of ${size} bytes`);
      out.set(new Uint8Array(r.data.buffer, r.data.byteOffset, want), done);
      tell((done += want));
    }
    const s = await this.status();
    if (s.state !== UPLOAD_IDLE && s.state !== IDLE) throw new DfuError("reading didn't end as it should");
    await this.ready();
    return out;
  }
  async erase(at: number) {
    await this.ready();
    await this.command(0x41, at, `erasing 0x${at.toString(16)}`);
  }
  /** Into erased flash. */
  async write(at: number, data: Uint8Array, tell: (done: number) => void = () => undefined) {
    await this.ready();
    for (let done = 0; done < data.length; ) { // the address before every block, as dfu-util does: a short last one can't go astray
      const part = data.subarray(done, done + this.block);
      await this.command(0x21, at + done, "setting the address");
      await this.out(DNLOAD, 2, part.slice());
      await this.finish(`writing at 0x${(at + done).toString(16)}`);
      tell((done += part.length));
    }
    await this.ready();
  }
}
