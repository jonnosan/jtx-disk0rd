import { afterEach, describe, expect, it, vi } from "vitest";
import banks from "../vectors/banks.json";
import { DemoUnit } from "../src/demo/unit.js";
import type { Layout } from "../src/device/kbs.js";
import { describe as means } from "../src/device/meaning.js";
import { goodName, PORT, rgb } from "../src/device/protocol.js";
import { write } from "../src/device/kbs.js";
import { cardName } from "../src/page/views/Sysex.js";
import { fault } from "../src/page/layout.js";
import { Model } from "../src/page/model.js";
import vectors from "../vectors/messages.json";
import patch from "../firmware/patch.json";
import { fromHex } from "../src/device/patch.js";

const LAYOUT = banks[0]!.layout as Layout;
vi.stubGlobal("document", { hidden: false, visibilityState: "visible", addEventListener() {}, removeEventListener() {} });
const until = async (what: () => boolean, ms = 3000) => { const t = Date.now(); while (!what()) { if (Date.now() - t > ms) throw new Error("never came"); await new Promise((r) => setTimeout(r, 5)); } };
let m: Model;
afterEach(() => m?.stop());
/** the page's picture is the unit's, colour by colour */
const same = () => {
  const now = (m.unit as unknown as { now: Uint16Array }).now;
  return m.fresh && now.every((c, i) => m.screen.palette[m.screen.pixels.data[i]!] === `#${rgb(c).map((v) => v.toString(16).padStart(2, "0")).join("")}`);
};
describe("the page on the demo unit", () => {
  it("a key held when the page starts another unit, or stops, is let go on the one it was held on", async () => {
    for (const end of ["again", "stop"] as const) {
      m = new Model(); m.startDemo(LAYOUT.banks); await until(() => m.linked);
      const u = m.unit!, heard: string[] = [], send = u.send.bind(u);
      u.send = (x: Uint8Array) => { heard.push(Buffer.from(x).toString("hex")); send(x); };
      m.keys!.down(60, { latch: true }); await until(() => heard.some((h) => h.endsWith("3c64f7")) && m.keys!.state().latched.has(60));
      const down = heard.find((h) => h.endsWith("3c64f7"))!; expect(down, heard.slice(-6).join(" ")).toBeTruthy();
      if (end === "again") m.startDemo(LAYOUT.banks); else m.stop();
      expect(heard.at(-1), end).toBe(down.replace("3c64", "3c00")); // the same key, let go: at once, before anything else
      m.stop();
    }
  });
  it("shows its screen and lights, and flips banks", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    expect(m.firmware).toMatchObject({ version: patch.version, can: 23 }); expect([m.lit(57), m.lit(56), m.lit(66), m.lit(67)]).toEqual([true, false, true, false]);
    m.keys!.press(64); await until(() => m.unit!.bank === 1 && same() && m.lit(67));
    m.keys!.down(60); m.keys!.press(69); m.keys!.up(60); await until(() => m.unit!.bank === 3 && same());
    expect(m.keys!.state().down.size).toBe(0);
  });
  it("turns a knob: every step arrives, in the right bank", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    m.keys!.turn(12, "e5"); await until(() => m.unit!.values[0]![0] === 88 && same());
    expect(m.unit!.sent[0]).toMatchObject({ label: "CUTOFF", cc: 70, channel: 9, value: 88 });
  });
  it("sends a unit with the maker's firmware nothing but the question", async () => {
    m = new Model(); const u = new DemoUnit(LAYOUT.banks, true), out: string[] = [], send = u.send.bind(u);
    m.startDemo(LAYOUT.banks, true); m.unit!.send = (x: Uint8Array) => { out.push(Buffer.from(x).toString("hex")); send(x); };
    m.keys!.press(57); await until(() => m.session!.status.phase === "silent" && out.length >= 1);
    expect(new Set(out)).toEqual(new Set(["f07d4b4200f7"]));
  });
  it("lets go of a held key when the page goes to the background", async () => {
    const heard: (() => void)[] = [], doc = { hidden: false, visibilityState: "visible", addEventListener: (_: string, f: () => void) => heard.push(f), removeEventListener() {} };
    vi.stubGlobal("document", doc); m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    m.keys!.down(60, { latch: true }); await until(() => m.keys!.state().latched.has(60) && m.keys!.state().down.has(60));
    doc.hidden = true; heard.forEach((f) => f()); await until(() => !m.keys!.state().latched.size && !m.keys!.state().down.size); doc.hidden = false;
  });
  it("reads the screen again when an answer was cut short, and keeps the picture up meanwhile", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, real = u.answer.bind(u), phases = new Set<string>(); let cuts = 3, dark = 0;
    m.on("state", () => { if (m.session) phases.add(m.session.status.phase); });
    u.answer = (x) => { if (!m.fresh) dark++; const a = real(x); if (a && a[4] === 0x71 && a.length > 20 && cuts) { cuts--; return Uint8Array.from([...a.subarray(0, 12), 0xf7]); } return a; };
    m.keys!.press(64); await until(() => cuts === 0); await until(() => m.unit!.bank === 1 && same() && !(m as unknown as { torn: boolean }).torn);
    expect(dark).toBe(0); expect(phases.has("silent")).toBe(false);
  });
  it("doesn't wait for a report of a file sent that arrived cut short", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, real = u.answer.bind(u);
    u.answer = (x) => { const a = real(x); return a && a[4] === 0x61 ? Uint8Array.from([...a.subarray(0, 9), 0xf7]) : a; };
    await m.library({ op: "send", name: "NONE.SYX", ports: PORT.din }); expect(m.message).toContain("arrived damaged"); await until(() => m.linked);
  });
  it("lets a key go when the answer to its down was lost", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null; held: Set<number> }, real = u.answer.bind(u); let lose = 1;
    u.answer = (x) => { const a = real(x); if (x[4] === 0x72 && x[6]! > 0 && lose) { lose--; return null; } return a; };
    m.keys!.down(60); await until(() => lose === 0); m.keys!.up(60);
    await until(() => m.linked && u.held.size === 0); expect(m.keys!.state().down.size).toBe(0);
  });
  it("stops a catch when it leaves, and only then", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const out: string[] = [], u = m.unit!, send = u.send.bind(u);
    u.send = (x: Uint8Array) => { out.push(Buffer.from(x).toString("hex")); if (x[4] !== 0x62) send(x); }; // a unit that is listening says nothing yet
    void m.library({ op: "catch", ports: PORT.din, quiet: 20 }); await until(() => out.some((x) => x.startsWith("f07d4b4262")));
    expect(out.find((x) => x.startsWith("f07d4b4262"))).toBe("f07d4b42620214f7"); expect(out).not.toContain("f07d4b4264f7");
    await m.disconnect(); expect(out.at(-1)).toBe("f07d4b4264f7");
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same); const u2 = m.unit!, out2: string[] = [], send2 = u2.send.bind(u2); u2.send = (x: Uint8Array) => { out2.push(Buffer.from(x).toString("hex")); send2(x); };
    await m.disconnect(); expect(out2).not.toContain("f07d4b4264f7");
  });
  it("offers a caught dump that isn't saved again, until it is", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, say = u.answer.bind(u); let result = 8; // the card gave an error
    u.answer = (x) => (x[4] === 0x62 || x[4] === 0x66 ? Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x63, result, 0, 1, 0, 0, 0, 9, 0xf7]) : x[4] === 0x67 ? Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x63, 0, 0, 0, 0, 0, 0, 0, 0xf7]) : say(x));
    await m.library({ op: "catch", ports: PORT.din, quiet: 20 }); expect(m.unsaved).toBe(true);
    result = 3; await m.library({ op: "catch", ports: PORT.din, quiet: 20 }); expect(m.unsaved).toBe(true); await m.library({ op: "send", name: "A.SYX", ports: 1 }).then(() => (m.unsaved = true));
    result = 0; await m.library({ op: "save" }); expect(m.unsaved).toBe(false);
    result = 8; await m.library({ op: "catch", ports: PORT.din, quiet: 20 }); await m.library({ op: "forget" }); expect(m.unsaved).toBe(false);
  });
  it("starts the palette again when it is full", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    for (let c = 0; c < 40; c++) m.screen.put({ x: 0, y: 0, w: 8, h: 1, pixels: Uint16Array.from({ length: 8 }, (_, i) => 1000 + c * 8 + i) });
    expect(m.screen.over).toBe(true); expect(m.screen.palette.length).toBe(256);
    await until(() => m.screen.palette.length < 20 && same() && !m.screen.over, 6000);
  }, 8000);
  it("lists the card, and copies both ways", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    await m.list(); expect(m.files!.map((f) => f.name)).toEqual(["DEMO BANK.SYX", "DEMO PATCH.SYX"]);
    expect(await m.fetch("DEMO BANK.SYX")).toEqual(m.unit!.card.get("DEMO BANK.SYX")); expect(m.message).toBe("");
    const x = Uint8Array.from({ length: 5000 }, (_, i) => (i ? (i === 4999 ? 0xf7 : i & 127) : 0xf0));
    expect(await m.store("NEW ONE.SYX", x)).toBe(true); expect(m.unit!.card.get("NEW ONE.SYX")).toEqual(x); expect(m.files!.length).toBe(3);
    expect(await m.store("new one.syx", x)).toBeUndefined(); expect(m.message).toContain("already");
    for (const [n, d, why] of [["A/B", x, "name"], ["T.SYX", Uint8Array.from([1, 2]), "isn't SysEx"], ["B.SYX", new Uint8Array(100561).fill(0xf0), "too big"]] as const) { expect(await m.store(n, d)).toBeUndefined(); expect(m.message, n).toContain(why); }
    expect(m.log.entries.length).toBeLessThan(40); // the pieces are counting lines
    await m.library({ op: "catch", ports: PORT.din, quiet: 20 }); expect(m.files!.map((f) => f.name)).toContain("DUMP001.SYX");
  });
  it("notices a copy that arrives damaged, and one that is cut off", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, say = u.answer.bind(u); let spoil = 0x6c;
    u.answer = (x) => { const a = say(x); if (x[4] === spoil && a) a[5] = a[5]! ^ 1; return a; };
    expect(await m.fetch("DEMO BANK.SYX")).toBeUndefined(); expect(m.message).toContain("damaged");
    spoil = 0x5a; expect(await m.store("Q.SYX", Uint8Array.from([0xf0, 1, 0xf7]))).toBeUndefined(); expect(m.unit!.card.has("Q.SYX")).toBe(false);
  });
  it("says a file is saved when it is, though the card can't be read after", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same); await m.list();
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, say = u.answer.bind(u); let lists = 0;
    u.answer = (x) => (x[4] === 0x68 ? (lists++, Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x69, 2, 0, 0, 0, 0, 0, 0xf7])) : say(x)); // busy
    expect(await m.store("N1.SYX", Uint8Array.from([0xf0, 1, 0xf7]))).toBe(true); expect(await m.store("N2.SYX", Uint8Array.from([0xf0, 2, 0xf7]))).toBe(true);
    expect([lists, m.files!.length, m.message]).toEqual([0, 4, ""]);
    await m.list(); expect(m.message).toContain("playing"); expect(m.files!.length).toBe(4); expect(m.partly).toBe(false);
  });
  it("stops a copy when asked, and nothing is saved", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit!, out: number[] = [], send = u.send.bind(u); u.send = (x: Uint8Array) => { out.push(x[4]!); send(x); };
    const x = new Uint8Array(20_000).fill(1); x[0] = 0xf0; x[19_999] = 0xf7; const p = m.store("LONG.SYX", x); await until(() => (m.progress?.done ?? 0) > 1000); m.cancel();
    expect(await p).toBeUndefined(); expect(m.message).toContain("cancelled, nothing was saved"); expect(u.card.has("LONG.SYX")).toBe(false); expect(out).not.toContain(0x64); expect(out).not.toContain(0x5c);
    for (let i = 0; i < 60; i++) u.card.set(`F${i}.SYX`, x); const l = m.list(); await until(() => (m.files?.length ?? 0) >= 20); m.cancel(); await l; expect(m.partly).toBe(true); await m.list(); expect([m.files!.length, m.partly]).toEqual([62, false]);
  });
  it("offers to save the dump that stands in the way of a copy", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, say = u.answer.bind(u); let r = 13;
    u.answer = (x) => (x[4] === 0x58 || x[4] === 0x5c ? Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x59, x[4] === 0x58 && r !== 13 ? 0 : r, 0xf7]) : x[4] === 0x5a ? (say(Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x58, 0, 0, 0, 0, 3, 81, 0xf7])), say(x)) : say(x));
    await m.store("Q.SYX", Uint8Array.from([0xf0, 1, 0xf7])); expect(m.unsaved).toBe(true);
    r = 11; await m.store("Q.SYX", Uint8Array.from([0xf0, 1, 0xf7])); expect(m.message).toContain("nothing was saved"); expect(m.message).not.toContain(".BAD");
  });
  it("doesn't say forgotten when the unit wouldn't", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same); m.unsaved = true;
    const u = m.unit! as unknown as { answer(x: Uint8Array): Uint8Array | null }, say = u.answer.bind(u); let r = 2;
    u.answer = (x) => (x[4] === 0x67 ? Uint8Array.from([0xf0, 0x7d, 0x4b, 0x42, 0x63, r, 0, 0, 0, 0, 0, 0, 0xf7]) : say(x));
    await m.library({ op: "forget" }); expect(m.unsaved).toBe(true); expect(m.message).toContain("playing"); r = 0; await m.library({ op: "forget" }); expect(m.unsaved).toBe(false); expect(m.message).toBe("Forgotten.");
  });
  it("makes names the card takes", () => {
    const all = Array.from({ length: 127 }, (_, i) => String.fromCharCode(i)); expect(all.filter((c) => c >= " " && c <= "~" && !goodName(`A${c}B`)).join("")).toBe('"*/:<>?\\|');
    for (const [a, b] of [["Bank 1.syx", "Bank 1.syx"], ['Größe: "A/B"?.syx', "Groe AB.syx"], [".hidden", "hidden"], ["x".repeat(60) + ".syx", "x".repeat(36) + ".syx"], ["日本.syx", "FILE.syx"]] as const) { expect(goodName(cardName(a)), cardName(a)).toBe(true); expect(cardName(a)).toBe(b); }
  });
  it("says there is no such file", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    await m.library({ op: "send", name: "A.SYX", ports: 1 }); expect(m.message).toContain("no such file");
  });
  it("has words for every message the firmware was heard to say", () => {
    for (const v of vectors.messages) { expect(means("in", fromHex(v.in)).text, v.note).not.toBe("unknown"); expect(means("out", fromHex(v.out)).text, v.note).not.toBe("unknown"); }
  });
});
describe("knob bank tables from anywhere", () => {
  const b = (o: object) => ({ banks: [{ name: "AB", channel: 1, knobs: [{ label: "XY", cc: 1 }], ...o }], favourites: [] });
  it("refuses what can't be written, and what it takes can be", () => {
    for (const x of [null, 3, [], {}, b({ knobs: [] }), b({ name: "A" }), b({ channel: 0 }), b({ channel: "9" }), b({ knobs: [{ label: "XY", cc: 120 }] }), b({ knobs: Array(5).fill({ label: "XY", cc: 1 }) }), { ...b({}), favourites: [[0, 1]] }, { ...b({}), favourites: [[1, 0]] }, { ...b({}), favourites: "x" }]) expect(fault(x), JSON.stringify(x)).not.toBeNull();
    for (const x of [b({}), { ...b({}), favourites: Array(7).fill([0, 0]) }, ...banks.map((q) => q.layout)] as Layout[]) { expect(fault(x)).toBeNull(); expect(() => write(x)).not.toThrow(); }
  });
});
