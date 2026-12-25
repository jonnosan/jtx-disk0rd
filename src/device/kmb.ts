/** Chord banks as KordBot+ bank files (.kmb, for the card's /banks): read and written as the unit's own code does, byte for byte.
 *  Twelve pads: in use, name (12, at most 11 letters), kind, semitones up or down, and what the kind needs; then a byte for each pad. */
export const PADS = 12, NOTES = 8;
export class BankError extends Error {}
/** `notes`: a pad with its own notes, the kind this page makes. `other`: made on the KordBot (a chord shape and root, a degree of a scale, a voicing): kept as it is. */
export type Pad =
  | { kind: "empty" }
  | { kind: "notes"; name: string; shift: number; notes: number[] }
  | { kind: "other"; name: string; shift: number; type: 1 | 2 | 3 | 5; data: number[]; end: number };
/** bytes after the shift, by kind */
const MORE: Record<number, number> = { 0: 0, 1: 3, 2: 5, 3: 5, 5: 24 };

export function readBank(d: Uint8Array): Pad[] {
  if (d.length < 2 || d.length > 4096 || d[0] !== 2 || d[1]! < 1 || d[1]! > PADS) throw new BankError("This isn't a KordBot bank file.");
  let at = 2;
  const take = (n: number) => { if (at + n > d.length) throw new BankError("The bank file is cut short."); return d.subarray(at, (at += n)); };
  const pads: Pad[] = [];
  for (let i = 0; i < d[1]!; i++) {
    const used = take(1)[0]!, letters = take(12), end = letters.indexOf(0), name = String.fromCharCode(...letters.subarray(0, end < 0 || end > 11 ? 11 : end)), [type, s] = take(2) as unknown as [number, number], shift = s > 127 ? s - 256 : s;
    if (type === 4) { const n = take(1)[0]!; if (n > NOTES) throw new BankError(`Pad ${i + 1} has ${n} notes.`); const notes = [...take(n)]; pads.push(used ? { kind: "notes", name, shift, notes } : { kind: "empty" }); continue; }
    const more = MORE[type];
    if (more === undefined) throw new BankError(`Pad ${i + 1} is of a kind this page doesn't know.`);
    const data = [...take(more)];
    pads.push(used && type ? { kind: "other", name, shift, type: type as 1, data, end: 0 } : { kind: "empty" });
  }
  if (d.length - at >= pads.length) pads.forEach((p, i) => { if (p.kind === "other" && p.type === 5) p.end = d[at + i]!; });
  while (pads.length < PADS) pads.push({ kind: "empty" });
  return pads;
}

/** What is wrong with a pad, or null. */
export function padFault(p: Pad): string | null {
  if (p.kind === "empty") return null;
  if (!/^[ -~]{0,11}$/.test(p.name)) return "the name: at most 11 plain letters, digits and signs.";
  if (p.kind === "other") return null;
  if (!p.notes.length) return "it has a name but no notes.";
  if (p.notes.length > NOTES) return `at most ${NOTES} notes.`;
  return p.notes.every((n) => Number.isInteger(n) && n >= 0 && n <= 127) ? null : "a note outside the MIDI range.";
}
export function writeBank(pads: readonly Pad[]): Uint8Array {
  if (pads.length !== PADS) throw new BankError("A bank has 12 pads.");
  const out = [2, PADS];
  pads.forEach((p, i) => {
    const no = padFault(p);
    if (no) throw new BankError(`Pad M${i + 1}: ${no}`);
    if (p.kind === "empty") return void out.push(...Array<number>(15).fill(0));
    out.push(1, ...Array.from({ length: 12 }, (_, k) => (k < p.name.length ? p.name.charCodeAt(k) : 0)), p.kind === "notes" ? 4 : p.type, p.shift & 255);
    out.push(...(p.kind === "notes" ? [p.notes.length, ...p.notes] : p.data));
  });
  for (const p of pads) out.push(p.kind === "other" && p.type === 5 ? p.end : 0);
  return Uint8Array.from(out);
}

const LETTERS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** Middle C, note 60, is C4 here. */
export const noteName = (n: number) => `${LETTERS[n % 12]}${Math.floor(n / 12) - 1}`;
/** "C4 Eb4 67" as notes, lowest first, each once; throws with the word it can't read. */
export function readNotes(s: string): number[] {
  const out = new Set<number>();
  for (const w of s.trim().split(/[\s,]+/).filter(Boolean)) {
    const m = /^([a-g])([#♯b♭]?)(-?\d)$/i.exec(w), n = /^\d{1,3}$/.test(w) ? Number(w) : m ? { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]!.toUpperCase()]! + (m[2] ? ("#♯".includes(m[2]) ? 1 : -1) : 0) + 12 * (Number(m[3]) + 1) : NaN;
    if (!(n >= 0 && n <= 127)) throw new BankError(`"${w}" isn't a note.`);
    out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}
/** The commoner of the KordBot's 32 chord shapes, by their names on its keys. */
export const SHAPES: Record<string, number[]> = {
  Maj: [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], Maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "6": [0, 4, 7, 9], m6: [0, 3, 7, 9], "9": [0, 4, 7, 10, 14], Maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], m11: [0, 3, 7, 10, 14, 17],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], sus2: [0, 2, 7], sus4: [0, 5, 7], "7sus4": [0, 5, 7, 10], "6/9": [0, 4, 7, 9, 14],
};
