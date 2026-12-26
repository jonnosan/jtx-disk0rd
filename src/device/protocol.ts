/** The messages of our KordBot firmware (F0 7D 4B 42 op ... F7). Numbers are 7 bits a byte, high first. No I/O. */
export const HEADER = [0xf0, 0x7d, 0x4b, 0x42] as const;
export const WIDTH = 320, HEIGHT = 240;
/** Where SEND goes out and CATCH listens. */
export const PORT = { usb: 1, din: 2, both: 3 } as const;
/** Knob steps in one message. */
export const MOST_STEPS = 8;
/** What a unit says it can do (the ping's last byte; from version 5; banks: can start with knob banks built in, from 6; none are, here; files: the card's SYX folder, from 9). */
export const CAN = { monitor: 1, librarian: 2, panel: 4, files: 16 } as const;

const wide = (n: number) => [(n >> 7) & 127, n & 127];
const num = (b: ArrayLike<number>, at: number, k: number) => {
  let n = 0;
  for (let i = 0; i < k; i++) n = n * 128 + (b[at + i] ?? 0);
  return n;
};

/** The name people see. The version byte: 1 to 15 were 0.1 to 0.15; from 16 on the high half counts whole versions, 0x10 is 1.0. */
export const called = (version: number): string => `disk0rd v${version >> 4}.${version & 15}`;

export type Request =
  | { op: "ping" }
  | { op: "screen"; again: boolean }
  | { op: "state" }
  | { op: "key"; key: number; velocity: number }
  | { op: "tap"; key: number }
  | { op: "turn"; knob: number; steps: number }
  | { op: "knob"; knob: number; what: "click" | "down" | "up" }
  | { op: "send"; name: string; ports: 1 | 2 | 3 }
  | { op: "catch"; ports: 1 | 2 | 3; quiet: number }
  | { op: "cancel" | "save" | "forget" }
  | { op: "list"; skip: number }
  | { op: "fetch"; name: string }
  | { op: "read"; at: number; length: number }
  | { op: "store"; name: string; size: number }
  | { op: "write"; at: number; data: Uint8Array }
  | { op: "commit"; crc: number };

/** Files in one piece of READ and WRITE. */
export const BLOCK = 256;
/** The unit's memory for one file. */
export const MOST = 100_560;
const NAME = /^(?!\.)[ !#-)+-.0-9;=@-[\]-{}~]{1,40}(?<![ .])$/;
/** A name the unit takes, for the card's SYX folder. */
export const goodName = (n: string) => NAME.test(n);
const septets = (n: number, k: number) => Array.from({ length: k }, (_, i) => Math.floor(n / 128 ** (k - 1 - i)) % 128);
const nibbles = (d: ArrayLike<number>) => Array.from(d).flatMap((b) => [b >> 4, b & 15]);
const ascii = (n: string) => { if (!goodName(n)) throw new RangeError(`name ${n}`); return Array.from(n, (c) => c.charCodeAt(0)); };
export function crc32(d: ArrayLike<number>) {
  let c = ~0;
  for (let i = 0; i < d.length; i++) { c ^= d[i]!; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
  return ~c >>> 0;
}

const whole = (what: string, n: number, lo: number, hi: number) => {
  if (!Number.isInteger(n) || n < lo || n > hi) throw new RangeError(`${what} ${n}`);
  return n;
};

/** Only what is on this list can be sent by the page: no peek, poke or call. */
export function encode(r: Request): Uint8Array {
  const body = (): number[] => {
    switch (r.op) {
      case "ping": return [0x00];
      case "screen": return [0x70, r.again ? 1 : 0];
      case "state": return [0x78];
      case "key": return [0x72, whole("key", r.key, 0, 77), whole("velocity", r.velocity, 0, 127)];
      case "tap": return [0x74, whole("key", r.key, 0, 77)];
      case "turn": return [0x76, whole("knob", r.knob, 0, 7), 0, 64 + whole("steps", r.steps, -MOST_STEPS, MOST_STEPS)];
      case "knob": return [0x76, whole("knob", r.knob, 0, 7), { click: 1, down: 2, up: 3 }[r.what], 64];
      case "send":
        return [0x60, r.ports, ...ascii(r.name)];
      case "catch": return [0x62, r.ports, whole("quiet", r.quiet, 1, 127)];
      case "cancel": return [0x64];
      case "save": return [0x66];
      case "forget": return [0x67];
      case "list": return [0x68, ...wide(whole("skip", r.skip, 0, 16383))];
      case "fetch": return [0x6a, ...ascii(r.name)];
      case "read": return [0x6c, ...septets(whole("place", r.at, 0, MOST), 5), ...wide(whole("length", r.length, 1, BLOCK))];
      case "store": return [0x58, ...septets(whole("size", r.size, 1, MOST), 5), ...ascii(r.name)];
      case "write": whole("length", r.data.length, 1, BLOCK); return [0x5a, ...septets(whole("place", r.at, 0, MOST), 5), ...nibbles(r.data)];
      case "commit": return [0x5c, ...nibbles([r.crc >>> 24, (r.crc >>> 16) & 255, (r.crc >>> 8) & 255, r.crc & 255])];
    }
  };
  return Uint8Array.from([...HEADER, ...body(), 0xf7]);
}

export const RESULTS = ["ok", "cancelled", "busy", "no-card", "no-file", "too-big", "not-sysex", "firmware", "card", "line", "nothing", "damaged", "full", "unsaved", "there"] as const;
export type Result = (typeof RESULTS)[number];
/** A piece of the screen: one colour a pixel, row by row. Colours are 13 bits: 5 red, 5 green, 3 blue. */
export interface Piece { x: number; y: number; w: number; h: number; pixels: Uint16Array }
export type Reply =
  | { op: "ping"; version: number; can: number }
  | { op: "screen"; piece: Piece | null }
  | { op: "state"; changed: boolean; playing: boolean; lights: [number, number]; pads: number }
  | { op: "done" }
  | { op: "sent" | "caught"; result: Result; messages: number; bytes: number; name: string }
  | { op: "listening" }
  | { op: "entry"; result: Result; size: number; name: string }
  | { op: "fetched"; result: Result; size: number; crc: number }
  | { op: "data"; data: Uint8Array }
  | { op: "stored"; result: Result }
  | { op: "wrote"; crc: number }
  | { op: "refused"; request: number; why: number };

function piece(b: Uint8Array): Piece | null {
  if (b.length < 10) return null;
  const [x, y, w, h] = [num(b, 0, 2), num(b, 2, 2), num(b, 4, 2), num(b, 6, 2)];
  if (!w || !h || x + w > WIDTH || y + h > HEIGHT) return null;
  const pixels = new Uint16Array(w * h), places = new Int32Array(8).fill(-1);
  let at = 0, next = 0;
  for (let i = 8; i < b.length; ) {
    const c = b[i++]!;
    if (c < 0x40) {
      if (i >= b.length || at >= pixels.length) return null;
      pixels[at++] = places[next++ & 7] = (c << 7) | b[i++]!;
      continue;
    }
    const colour = places[(c >> 3) & 7]!;
    let n = c & 7;
    if (!n && !(n = b[i++] ?? 0)) { n = num(b, i, 2); i += 2; }
    if (colour < 0 || !n || i > b.length || at + n > pixels.length) return null;
    pixels.fill(colour, at, (at += n));
  }
  return at === pixels.length ? { x, y, w, h, pixels } : null;
}

/** null: not ours, or not whole. */
export function decode(m: Uint8Array): Reply | null {
  if (m.length < 6 || m[m.length - 1] !== 0xf7 || !HEADER.every((b, i) => m[i] === b)) return null;
  const op = m[4], b = m.subarray(5, -1);
  if (op === 0x01 && b.length >= 3 && b[0] === 0x4b && b[1] === 0x42) return { op: "ping", version: b[2]!, can: b[3] ?? CAN.monitor | CAN.librarian };
  if (op === 0x71) {
    if (!b.length) return { op: "screen", piece: null };
    const p = piece(b);
    return p && { op: "screen", piece: p };
  }
  if (op === 0x79 && b.length === 15) return { op: "state", changed: !!b[0], playing: !!b[1], lights: [num(b, 2, 5), num(b, 7, 5)], pads: num(b, 12, 3) };
  if (op === 0x73 && !b.length) return { op: "done" };
  if (op === 0x65 && !b.length) return { op: "listening" };
  if ((op === 0x61 || op === 0x63) && b.length >= 7) {
    const result = RESULTS[b[0]!];
    return result ? { op: op === 0x61 ? "sent" : "caught", result, messages: num(b, 1, 2), bytes: num(b, 3, 4), name: String.fromCharCode(...b.subarray(7)) } : null;
  }
  const whole8 = (at: number) => { let v = 0; for (let i = 0; i < 8; i++) v = v * 16 + (b[at + i]! & 15); return v; }, result = RESULTS[b[0] ?? 99];
  if (op === 0x69 && b.length >= 6 && result) return { op: "entry", result, size: num(b, 1, 5), name: String.fromCharCode(...b.subarray(6)) };
  if (op === 0x6b && b.length === 14 && result) return { op: "fetched", result, size: num(b, 1, 5), crc: whole8(6) };
  if (op === 0x6d && b.length && b.length % 2 === 0) return { op: "data", data: Uint8Array.from({ length: b.length / 2 }, (_, i) => (b[2 * i]! << 4) | (b[2 * i + 1]! & 15)) };
  if (op === 0x59 && b.length === 1 && result) return { op: "stored", result };
  if (op === 0x5b && b.length === 8) return { op: "wrote", crc: whole8(0) };
  if (op === 0x7f && b.length === 2) return { op: "refused", request: b[0]!, why: b[1]! };
  return null;
}

/** 13 bits to red, green, blue. */
export const rgb = (c: number): [number, number, number] => {
  const five = (v: number) => (v << 3) | (v >> 2);
  return [five((c >> 8) & 31), five((c >> 3) & 31), Math.round(((c & 7) * 255) / 7)];
};
export { wide };

/** Is it one of these answers, but not whole? Some computers cut a SysEx short when the unit's Start or Stop falls into it (seen on macOS: the unit had sent it whole). */
export const cut = (m: Uint8Array, ...ops: number[]) => m.length > 5 && HEADER.every((b, i) => m[i] === b) && ops.includes(m[4]!) && !decode(m);

/** What came for "screen". The unit counts a damaged piece as sent, so the whole screen has to be asked for again. */
export function screenAnswer(m: Uint8Array): { piece: Piece | null } | "damaged" | undefined {
  const r = decode(m);
  if (r) return r.op === "screen" ? { piece: r.piece } : undefined;
  return cut(m, 0x71) ? "damaged" : undefined;
}
