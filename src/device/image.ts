/** The knob banks a visitor chose, in the place our firmware keeps them (0x080FF000), for a start without a card. */
import { LayoutError, nameFault, type Layout } from "./kbs.js";

export const BANKS_AT = 0xff000, BANKS_SIZE = 408;
export function crc32(d: ArrayLike<number>) {
  let c = ~0;
  for (let i = 0; i < d.length; i++) {
    c ^= d[i]!;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}
const text = (s: string) => {
  const fault = nameFault(s);
  if (fault) throw new LayoutError(`"${s}": ${fault}`);
  return Array.from({ length: 12 }, (_, i) => (i < s.length ? s.charCodeAt(i) : 0));
};
export function banksBlock(l: Layout): Uint8Array {
  if (l.banks.length < 1 || l.banks.length > 6) throw new LayoutError("1 to 6 banks.");
  const out = [0x44, 0x53, 0x4b, 1, l.banks.length, ...Array.from({ length: 7 }, (_, i) => (l.favourites[i] ? (l.favourites[i]![0] << 4) | l.favourites[i]![1] : 255))];
  for (const b of l.banks) {
    if (!Number.isInteger(b.channel) || b.channel < 1 || b.channel > 16) throw new LayoutError(`${b.name}: channel ${b.channel}.`);
    out.push(...text(b.name), b.channel - 1);
    for (let k = 0; k < 4; k++) {
      const q = b.knobs[k] ?? { label: "--", cc: 3 };
      if (!Number.isInteger(q.cc) || q.cc < 0 || q.cc > 119) throw new LayoutError(`${q.label}: CC ${q.cc}.`);
      out.push(...text(q.label), q.cc);
    }
  }
  while (out.length < BANKS_SIZE - 4) out.push(0);
  const c = crc32(out);
  return Uint8Array.from([...out, c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24]);
}
/** Our image (already checked) with other banks. Only that block differs. */
export function withBanks(image: Uint8Array, l: Layout): Uint8Array {
  if (image.length !== BANKS_AT + BANKS_SIZE) throw new RangeError(`an image of ${image.length} bytes`);
  const out = image.slice();
  out.set(banksBlock(l), BANKS_AT);
  return out;
}
