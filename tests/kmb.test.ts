import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BankError, noteName, padFault, readBank, readNotes, writeBank, type Pad } from "../src/device/kmb.js";

const pads = (...p: Pad[]): Pad[] => [...p, ...Array<Pad>(12 - p.length).fill({ kind: "empty" })];
describe("chord banks", () => {
  it("writes what it reads, every kind of pad", () => {
    const x = pads({ kind: "notes", name: "Cmaj9", shift: 0, notes: [48, 52, 55, 59, 62] }, { kind: "empty" }, { kind: "other", name: "F#m7", shift: -5, type: 1, data: [6, 10, 3], end: 0 }, { kind: "other", name: "Dia", shift: 12, type: 2, data: [1, 2, 3, 4, 5], end: 0 },
      { kind: "other", name: "Voicing", shift: 0, type: 5, data: Array.from({ length: 24 }, (_, i) => i), end: 7 }, { kind: "notes", name: "", shift: 0, notes: [0, 1, 2, 3, 4, 5, 6, 127] });
    const d = writeBank(x); expect(readBank(d)).toEqual(x); expect(d.length).toBe(2 + 21 + 15 + 18 + 20 + 39 + 24 + 6 * 15 + 12); expect(d.length).toBeLessThanOrEqual(512);
  });
  it("refuses what isn't one, and says what is wrong with a pad", () => {
    const d = writeBank(pads({ kind: "notes", name: "A", shift: 0, notes: [60] }));
    for (const bad of [new Uint8Array(0), new Uint8Array(9), d.subarray(0, 12), Uint8Array.from([2, 12, 1, ...Array<number>(12).fill(65), 9, 0]), Uint8Array.from([2, 12, 1, ...Array<number>(12).fill(65), 4, 0, 200])]) expect(() => readBank(bad)).toThrow(BankError);
    const n = { kind: "notes", name: "A", shift: 0, notes: [60] } as const;
    for (const p of [{ ...n, name: "TWELVE CHARS" }, { ...n, name: "Ä" }, { ...n, notes: [] }, { ...n, notes: [128] }, { ...n, notes: [1, 2, 3, 4, 5, 6, 7, 8, 9] }] as Pad[]) { expect(padFault(p)).not.toBeNull(); expect(() => writeBank(pads(p))).toThrow(BankError); }
  });
  it("reads notes as people write them", () => {
    expect(readNotes("G4, C4 eb4  67")).toEqual([60, 63, 67]); expect(readNotes("")).toEqual([]); expect(readNotes("Cb4 B#3")).toEqual([59, 60]); expect(readNotes(Array.from({ length: 128 }, (_, i) => noteName(i)).join(" "))).toHaveLength(128);
    for (const s of ["H4", "C", "128", "C#", "G#9"]) expect(() => readNotes(s), s).toThrow(BankError);
  });
  const dir = process.env.KORDBOT_BANKS; // the maker's expansion pack, if you have it
  it.skipIf(!dir || !existsSync(dir))("reads the maker's banks and writes them back the same", () => {
    const all: string[] = [], walk = (p: string) => { for (const f of readdirSync(p)) { const q = join(p, f); if (statSync(q).isDirectory()) walk(q); else if (f.endsWith(".kmb")) all.push(q); } }; walk(dir!);
    let same = 0; const other: string[] = [];
    for (const f of all) { const d = new Uint8Array(readFileSync(f)); if (Buffer.compare(writeBank(readBank(d)), d) === 0) same++; else other.push(f); }
    console.log(`${same} of ${all.length} the same`, other.slice(0, 3)); expect(all.length).toBeGreaterThan(1000); expect(same).toBe(all.length);
  });
});
