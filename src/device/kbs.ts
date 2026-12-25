/** Knob banks as a KordBot+ sequence file: six tracks are six banks, a track's four lanes are knobs E5 to E8. Works on stock firmware.
 *  Byte for byte what the studio's `kordbotseq.py` writes, whose files have been loaded on a unit. */
export interface Knob { label: string; cc: number }
export interface Bank { name: string; channel: number; knobs: Knob[] }
/** Places on the mixer page, E2 to E8: [bank, knob], from 0. */
export interface Layout { banks: Bank[]; favourites: [number, number][] }

const PATTERNS = 32, STEPS = 16, UNUSED: Knob = { label: "--", cc: 3 };
export class LayoutError extends Error {}

export const nameFault = (s: string): string | null =>
  !/^[ -~]*$/.test(s) ? "Only plain letters, digits and signs." : s.length < 2 ? "At least 2 characters." : s.length > 11 ? "At most 11 characters." : null;
const text = (s: string) => {
  const fault = nameFault(s);
  if (fault) throw new LayoutError(`"${s}": ${fault}`);
  return Array.from({ length: 12 }, (_, i) => (i < s.length ? s.charCodeAt(i) : 0));
};

export function write(layout: Layout): Uint8Array {
  const { banks, favourites } = layout;
  if (banks.length < 1 || banks.length > 6) throw new LayoutError("1 to 6 banks.");
  if (favourites.length > 7) throw new LayoutError("At most 7 favourites.");
  for (const [b, k] of favourites) if (!banks[b]?.knobs[k]) throw new LayoutError("A favourite that isn't there.");
  const out: number[] = [0x4b, 0x42, 0x53, 0x31, 1, 2, 0, 0];
  const chunk = (kind: number, body: number[]) => out.push(kind, body.length & 255, body.length >> 8, ...body);
  chunk(1, [120, 0, 0]);
  chunk(13, Array.from({ length: 7 }, (_, i) => (favourites[i] ? (favourites[i]![0] << 4) | favourites[i]![1] : 0xff)));
  banks.forEach((b, t) => {
    if (!Number.isInteger(b.channel) || b.channel < 1 || b.channel > 16) throw new LayoutError(`${b.name}: channel ${b.channel}.`);
    if (b.knobs.length < 1 || b.knobs.length > 4) throw new LayoutError(`${b.name}: 1 to 4 knobs.`);
    chunk(6, [t, b.channel - 1, ...text(b.name), 0, 3, 0xff, 0xff, 2, 0xff]);
  });
  for (let p = 0; p < PATTERNS; p++)
    banks.forEach((b, t) => {
      for (let k = 0; k < 4; k++) {
        const { label, cc } = b.knobs[k] ?? UNUSED;
        if (!Number.isInteger(cc) || cc < 0 || cc > 119) throw new LayoutError(`${label}: CC ${cc}.`);
        chunk(5, [p, t, k, 1, ...text(label), cc, b.channel - 1, 0, ...Array<number>(STEPS).fill(0)]);
        chunk(9, [p, t, k, 127, 0, 0, 4, 72, 0]);
      }
    });
  chunk(0, []);
  return Uint8Array.from(out);
}
