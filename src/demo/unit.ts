/** The demo unit: a model of a KordBot with our firmware, for trying the page with no hardware. Nothing of the maker's is in it; its screen is our own drawing and
 *  far simpler than the real one. It has the knob banks, four pages (F1 to F4), key and pad lights, and answers as the firmware does: refusals, "nothing changed",
 *  letting go of held keys after 3 s of silence. It makes no sound. `stock`: a unit with the maker's firmware, which answers nothing. */
import patch from "../../firmware/patch.json" with { type: "json" };
import { Simulator } from "jtx-panel-kit/src/core/simulator.js";
import type { Layout } from "../device/kbs.js";
import { crc32, HEADER, HEIGHT, WIDTH } from "../device/protocol.js";
import { letters } from "./font.js";

const col = (r: number, g: number, b: number) => ((r >> 3) << 8) | ((g >> 3) << 3) | (b >> 5);
const BLACK = 0, WHITE = col(255, 255, 255), GREY = col(150, 156, 170), DARK = col(40, 44, 54), RED = col(255, 40, 30), LINE = col(110, 10, 8);
const PAGES = ["PLAY", "SEQUENCER", "MIXER", "SETUP"];
const MENU: Record<number, string[]> = { 0: ["Mode", "Scale", "Octave"], 1: ["Automation", "Metronome", "Quantize", "Arp"], 3: ["MIDI Settings", "SD Card", "Appearance", "About"] };
const two = (n: number) => [(n >> 7) & 127, n & 127];
const seven = (b: Uint8Array, k: number) => { let n = 0; for (let i = 0; i < k; i++) n = n * 128 + b[i]!; return n; };
const wide = (n: number, k: number) => Array.from({ length: k }, (_, i) => Math.floor(n / 128 ** (k - 1 - i)) % 128);

const pretend = (n: number, seed: number) => Uint8Array.from({ length: n }, (_, i) => (i === 0 ? 0xf0 : i === n - 1 ? 0xf7 : i < 4 ? 0x7d + (i > 1 ? 1 : 0) : (i * 37 * seed + (i >> 5)) & 127));
const nib = (d: ArrayLike<number>) => Array.from(d).flatMap((b) => [b >> 4, b & 15]);
const sum = (d: ArrayLike<number>) => { const c = crc32(d); return nib([c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255, c & 255]); };

export class DemoUnit extends Simulator {
  readonly name = "Demo unit";
  page = 1; bank = 0; line = 0; playing = false;
  values: number[][];
  /** the CCs and notes it would send, newest first */
  sent: { channel: number; cc: number; value: number; label: string }[] = [];
  /** a pretend card: files of our own */
  readonly card = new Map<string, Uint8Array>([["DEMO BANK.SYX", pretend(1200, 1)], ["DEMO PATCH.SYX", pretend(180, 2)]]);
  private got: Uint8Array | null = null;
  private put: { name: string; data: Uint8Array } | null = null;
  private now = new Uint16Array(WIDTH * HEIGHT);
  private shown = new Uint16Array(WIDTH * HEIGHT).fill(0xffff);
  private held = new Set<number>();
  private quiet = 0;

  constructor(readonly banks: Layout["banks"], readonly stock = false) {
    super(2, { queue: 16 });
    this.values = banks.map(() => [64, 64, 64, 64]);
    this.draw();
  }
  protected loop() { if (this.held.size && ++this.quiet > 1500) { this.held.clear(); this.draw(); } }
  protected short() { /* it makes no sound */ }

  protected answer(m: Uint8Array): Uint8Array | null {
    if (this.stock || !HEADER.every((b, i) => m[i] === b) || m[m.length - 1] !== 0xf7) return null;
    this.quiet = 0;
    const op = m[4]!, p = m.subarray(5, -1), say = (...b: number[]) => Uint8Array.from([...HEADER, ...b, 0xf7]), no = (why: number) => say(0x7f, op, why);
    switch (op) {
      case 0x00: return p.length ? no(1) : say(0x01, 0x4b, 0x42, patch.version, 23);
      case 0x70: return p.length !== 1 ? no(1) : (p[0] ? this.shown.fill(0xffff) : 0, say(0x71, ...this.piece()));
      case 0x78: return say(0x79, +this.now.some((c, i) => c !== this.shown[i]), +this.playing, ...this.lights());
      case 0x72: case 0x74:
        if (p.length !== (op === 0x72 ? 2 : 1) || p[0]! > 77) return no(1);
        if (op === 0x74) { this.key(p[0]!, true); this.key(p[0]!, false); } else this.key(p[0]!, p[1]! > 0);
        return say(0x73);
      case 0x76:
        if (p.length !== 3 || p[0]! > 7 || p[1]! > 3 || Math.abs(p[2]! - 64) > 8) return no(1);
        if (p[1] === 0) this.turn(p[0]!, p[2]! - 64);
        return say(0x73);
      case 0x60: { const f = this.card.get(String.fromCharCode(...p.subarray(1))); return f ? say(0x61, 0, ...two(1), ...wide(f.length, 4)) : say(0x61, 4, ...two(0), ...wide(0, 4)); }
      case 0x62: { let n = 1; while (this.card.has(`DUMP00${n}.SYX`) && n < 9) n++; const name = `DUMP00${n}.SYX`, f = pretend(640, n + 2); this.card.set(name, f); return say(0x63, 0, ...two(1), ...wide(f.length, 4), ...Array.from(name, (c) => c.charCodeAt(0))); }
      case 0x68: { const f = [...this.card][p[0]! * 128 + p[1]!]; return say(0x69, 0, ...wide(f?.[1].length ?? 0, 5), ...Array.from(f?.[0] ?? "", (c) => c.charCodeAt(0))); }
      case 0x6a: { const f = this.got = this.card.get(String.fromCharCode(...p)) ?? null; return say(0x6b, f ? 0 : 4, ...wide(f?.length ?? 0, 5), ...sum(f ?? [])); }
      case 0x6c: { const at = seven(p, 5), n = p[5]! * 128 + p[6]!; return this.got && at + n <= this.got.length ? say(0x6d, ...nib(this.got.subarray(at, at + n))) : no(2); }
      case 0x58: { const name = String.fromCharCode(...p.subarray(5)), there = [...this.card.keys()].some((k) => k.toLowerCase() === name.toLowerCase()); this.put = there ? null : { name, data: new Uint8Array(seven(p, 5)) }; return say(0x59, there ? 14 : 0); }
      case 0x5a: { const d = Uint8Array.from({ length: (p.length - 5) / 2 }, (_, i) => (p[5 + 2 * i]! << 4) | p[6 + 2 * i]!); if (!this.put) return no(2); this.put.data.set(d, seven(p, 5)); return say(0x5b, ...sum(d)); }
      case 0x5c: { const q = this.put; this.put = null; if (!q) return say(0x59, 10); if (sum(q.data).join() !== [...p].join()) return say(0x59, 11); this.card.set(q.name, q.data); return say(0x59, 0); }
      case 0x64: return say(0x73);
      default: return no(0);
    }
  }
  private lights() {
    const on = [new Set([56 + this.page, 24, ...this.held].filter((k) => k < 64)), new Set([...this.held].filter((k) => k >= 66).map((k) => k - 66))];
    on[1]!.add(this.bank);
    if (this.playing) on[0]!.add(62);
    const word = (s: Set<number>, from: number) => [...s].filter((k) => k >= from && k < from + 32).reduce((n, k) => n + 2 ** (k - from), 0);
    return [...wide(word(on[0]!, 0), 5), ...wide(word(on[0]!, 32), 5), ...wide(word(on[1]!, 0), 3)];
  }
  private key(k: number, down: boolean) {
    if (!down) { this.held.delete(k); return this.draw(); }
    const flip = (n: number) => (this.bank = (n + this.banks.length) % this.banks.length);
    if (k >= 56 && k < 60) { this.page = k - 56; this.line = 0; }
    else if (k === 62) this.playing = !this.playing;
    else if (k === 64) flip(this.bank + 1);
    else if (k === 65) flip(this.bank - 1);
    else if (k >= 66 && this.held.has(60) && k - 66 < this.banks.length) flip(k - 66);
    this.held.add(k);
    this.draw();
  }
  private turn(knob: number, steps: number) {
    const menu = MENU[this.page];
    if (knob === 0 && menu) this.line = Math.max(0, Math.min(menu.length - 1, this.line + steps));
    if (knob >= 4) {
      const b = this.banks[this.bank]!, q = b.knobs[knob - 4], v = this.values[this.bank]!;
      if (q) { v[knob - 4] = Math.max(0, Math.min(127, v[knob - 4]! + 2 * steps)); this.sent.unshift({ channel: b.channel, cc: q.cc, value: v[knob - 4]!, label: q.label }); this.sent.length = Math.min(this.sent.length, 8); }
    }
    this.draw();
  }

  private box(x: number, y: number, w: number, h: number, c: number) { for (let j = y; j < y + h; j++) this.now.fill(c, j * WIDTH + x, j * WIDTH + x + w); }
  private text(s: string, x: number, y: number, c: number, size = 2) {
    letters(s, (dx, dy) => { const X = x + dx * size, Y = y + dy * size; if (X >= 0 && X + size <= WIDTH && Y + size <= HEIGHT) this.box(X, Y, size, size, c); });
  }
  private draw() {
    this.now.fill(BLACK);
    const b = this.banks[this.bank]!;
    this.text("DEMO", 8, 8, RED);
    this.text(PAGES[this.page]!, 70, 8, WHITE);
    this.text(this.playing ? "PLAYING" : "STOPPED", 228, 8, this.playing ? RED : GREY);
    this.text(b.name, 8, 34, WHITE, 3);
    this.text(`${this.bank + 1}/${this.banks.length}`, 270, 38, GREY);
    if (this.held.has(60)) ["Hold SHIFT and press", "a pad, M1 to M6,", "to pick a bank"].forEach((t, i) => this.text(t, 8, 80 + i * 26, WHITE));
    else if (this.page === 2) this.banks.forEach((q, i) => { this.box(14 + i * 50, 80, 30, 84, i === this.bank ? RED : DARK); this.text(`${i + 1}`, 24 + i * 50, 170, WHITE); void q; });
    else MENU[this.page]!.forEach((t, i) => { if (i === this.line) this.box(0, 72 + i * 28, WIDTH, 26, LINE); this.text(t, 10, 78 + i * 28, WHITE); });
    for (let i = 0; i < 4; i++) {
      const q = b.knobs[i], x = 4 + i * 79, v = this.values[this.bank]![i]!;
      this.box(x, 198, 74, 4, DARK);
      if (!q) continue;
      this.box(x, 198, Math.round((74 * v) / 127), 4, RED);
      this.text(q.label, x + Math.max(0, Math.floor((74 - q.label.length * 6) / 2)), 208, GREY, 1);
      this.text(String(v), x + Math.floor((74 - String(v).length * 12) / 2), 221, WHITE);
    }
  }
  /** The next changed piece as the firmware sends it: at most 16 rows, colours new or from the last eight. */
  private piece(): number[] {
    let y0 = 0;
    const row = (y: number) => { for (let x = 0; x < WIDTH; x++) if (this.now[y * WIDTH + x] !== this.shown[y * WIDTH + x]) return true; return false; };
    while (y0 < HEIGHT && !row(y0)) y0++;
    if (y0 === HEIGHT) return [];
    let h = 1, x0 = WIDTH, x1 = 0;
    while (h < 16 && y0 + h < HEIGHT && row(y0 + h)) h++;
    for (let y = y0; y < y0 + h; y++) for (let x = 0; x < WIDTH; x++) if (this.now[y * WIDTH + x] !== this.shown[y * WIDTH + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const w = x1 - x0 + 1, px: number[] = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x <= x1; x++) { px.push(this.now[y * WIDTH + x]!); this.shown[y * WIDTH + x] = this.now[y * WIDTH + x]!; }
    const out = [...two(x0), ...two(y0), ...two(w), ...two(h)], places = Array<number>(8).fill(-1);
    let next = 0;
    for (let i = 0; i < px.length; ) {
      const c = px[i]!, at = places.indexOf(c);
      if (at < 0) { places[next++ & 7] = c; out.push(...two(c)); i++; continue; }
      let n = 1;
      while (i + n < px.length && px[i + n] === c && n < 16383) n++;
      out.push(...(n < 8 ? [0x40 | (at << 3) | n] : n < 128 ? [0x40 | (at << 3), n] : [0x40 | (at << 3), 0, ...two(n)]));
      i += n;
    }
    return out;
  }
}
