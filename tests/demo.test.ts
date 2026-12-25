import { afterEach, describe, expect, it, vi } from "vitest";
import banks from "../vectors/banks.json";
import { DemoUnit } from "../src/demo/unit.js";
import type { Layout } from "../src/device/kbs.js";
import { describe as means } from "../src/device/meaning.js";
import { PORT, rgb } from "../src/device/protocol.js";
import { banksBlock } from "../src/device/image.js";
import { write } from "../src/device/kbs.js";
import { fault } from "../src/page/layout.js";
import { Model } from "../src/page/model.js";
import vectors from "../vectors/messages.json";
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
  it("shows its screen and lights, and flips banks", async () => {
    m = new Model(); m.startDemo(LAYOUT.banks); await until(same);
    expect(m.firmware).toMatchObject({ version: 6, can: 15 }); expect([m.lit(57), m.lit(56), m.lit(66), m.lit(67)]).toEqual([true, false, true, false]);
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
  it("says there is no card", async () => {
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
    for (const x of [b({}), { ...b({}), favourites: Array(7).fill([0, 0]) }, ...banks.map((q) => q.layout)] as Layout[]) { expect(fault(x)).toBeNull(); expect(() => (write(x), banksBlock(x))).not.toThrow(); }
  });
});
