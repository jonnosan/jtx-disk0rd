import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import banks from "../vectors/banks.json";
import patch from "../firmware/patch.json";
import vectors from "../vectors/messages.json";
import { LayoutError, nameFault, write, type Layout } from "../src/device/kbs.js";
import { apply, fromHex, PatchError, sha256, type Patch } from "../src/device/patch.js";
import { whatIs } from "../src/install/kordbot.js";
import { crc32, decode, encode, HEIGHT, rgb, screenAnswer, WIDTH, type Request } from "../src/device/protocol.js";

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const said = (note: string) => vectors.messages.filter((m) => m.note === note);
const reply = (note: string) => decode(fromHex(said(note)[0]!.in));

describe("messages, against the firmware", () => {
  it("asks as the firmware was asked", () => {
    const same: [string, Request][] = [
      ["ping", { op: "ping" }], ["tap F2", { op: "tap", key: 57 }], ["hold SHIFT", { op: "key", key: 60, velocity: 100 }], ["let SHIFT go", { op: "key", key: 60, velocity: 0 }],
      ["turn knob 5 by -3", { op: "turn", knob: 4, steps: -3 }], ["click knob 1", { op: "knob", knob: 0, what: "click" }], ["state", { op: "state" }],
      ["send a file", { op: "send", name: "A.SYX", ports: 1 }], ["save again: nothing kept", { op: "save" }], ["first file", { op: "list", skip: 0 }], ["fetch", { op: "fetch", name: "A.SYX" }], ["read", { op: "read", at: 0, length: 9 }], ["store", { op: "store", name: "NEW.SYX", size: 10 }],
      ["write", { op: "write", at: 0, data: fromHex("f07d7e7e0102030405f7") }], ["commit", { op: "commit", crc: crc32(fromHex("f07d7e7e0102030405f7")) }], ["forget", { op: "forget" }]];
    for (const [note, r] of same) expect(hex(encode(r)), note).toBe(said(note)[0]!.out);
  });
  it("knows an answer that was cut short, as macOS left it when a Start fell into it", () => {
    for (const h of ["f07d4b4271000000000240 00f7", "f07d4b4271000000000050 00f7", "f07d4b427100f7"]) expect(screenAnswer(fromHex(h.replace(/ /g, "")))).toBe("damaged");
    expect(screenAnswer(fromHex("f07d4b4271f7"))).toEqual({ piece: null });
    expect(screenAnswer(fromHex("f07d4b4273f7"))).toBeUndefined();
    expect(screenAnswer(fromHex("f07d7e7e71f7"))).toBeUndefined();
    const whole = fromHex(said("screen")[0]!.in);
    expect(screenAnswer(whole)).toMatchObject({ piece: { x: expect.any(Number) } });
    for (let n = 6; n < whole.length - 1; n += 3) expect(screenAnswer(Uint8Array.from([...whole.subarray(0, n), 0xf7]))).toBe("damaged");
  });
  it("the firmware's README is about this version: its checksum, and how it differs from the maker's", () => {
    const text = readFileSync("firmware/README.md", "utf8");
    expect(text).toContain(patch.result.sha256); expect(text).toContain(`## disk0rd v${patch.version >> 4}.${patch.version & 15} against ISLA's build`);
  });
  it("draws the whole screen", async () => {
    const all = new Uint16Array(WIDTH * HEIGHT).fill(0xffff);
    const pieces = said("screen").map((m) => decode(fromHex(m.in)));
    expect(pieces.at(-1)).toEqual({ op: "screen", piece: null });
    for (const r of pieces) {
      if (r?.op !== "screen") throw new Error("not a screen");
      const p = r.piece;
      if (p) for (let j = 0; j < p.h; j++) all.set(p.pixels.subarray(j * p.w, (j + 1) * p.w), (p.y + j) * WIDTH + p.x);
    }
    expect(await sha256(new Uint8Array(all.buffer))).toBe(vectors.screen_sha256);
  });
  it("reads the rest", () => {
    expect(reply("ping")).toEqual({ op: "ping", version: patch.version, can: 23 });
    expect(reply("state")).toEqual({ op: "state", changed: false, playing: false, lights: [0x80000001, 0x12345678], pads: 0x805 });
    expect(reply("tap F2")).toEqual({ op: "done" });
    expect(reply("a key that isn't there")).toEqual({ op: "refused", request: 0x74, why: 1 });
    expect(reply("send a file")).toEqual({ op: "sent", result: "ok", messages: 2, bytes: 9, name: "" });
    expect([reply("first file"), reply("no more files")]).toEqual([{ op: "entry", result: "ok", size: 9, name: "A.SYX" }, { op: "entry", result: "ok", size: 0, name: "" }]);
    const file = fromHex("f0430102f7f04305f7"), fresh = fromHex("f07d7e7e0102030405f7");
    expect(reply("fetch")).toEqual({ op: "fetched", result: "ok", size: 9, crc: crc32(file) }); expect(reply("read")).toEqual({ op: "data", data: file }); expect(reply("write")).toEqual({ op: "wrote", crc: crc32(fresh) });
    expect([reply("store"), reply("commit"), reply("store again"), reply("fetch none")]).toMatchObject([{ result: "ok" }, { result: "ok" }, { result: "there" }, { result: "no-file" }]);
    expect(reply("send none")).toMatchObject({ op: "sent", result: "no-file" });
    expect(reply("save again: nothing kept")).toMatchObject({ op: "caught", result: "nothing" });
  });
  it("takes nothing broken for good", () => {
    const m = fromHex(said("screen")[0]!.in);
    for (let cut = 1; cut < 40; cut++) expect(decode(Uint8Array.from([...m.subarray(0, -1 - cut), 0xf7]))).toBeNull();
    for (const at of [5, 6, 7, 9, 10, 11, 12]) { const x = m.slice(); x[at] = 0x7f; expect(decode(x)).toBeNull(); }
    expect(decode(fromHex("f07d50000000f7"))).toBeNull();
  });
  it("can't be made to send what isn't on the list", () => {
    for (const r of [{ op: "tap", key: 78 }, { op: "tap", key: -1 }, { op: "turn", knob: 8, steps: 1 }, { op: "turn", knob: 0, steps: 9 }, { op: "key", key: 1, velocity: 128 },
      { op: "send", name: "../A.SYX", ports: 1 }, { op: "send", name: "", ports: 1 }, { op: "send", name: "Ä.SYX", ports: 1 }, { op: "catch", ports: 1, quiet: 0 }] as Request[]) expect(() => encode(r)).toThrow(RangeError);
  });
  it("turns colours into light", () => { expect([rgb(0), rgb(0x1fff), rgb(31 << 8)]).toEqual([[0, 0, 0], [255, 255, 255], [255, 0, 0]]); });
});

describe("knob banks, against the files that were loaded on a unit", () => {
  for (const b of banks) it(b.name, async () => {
    const file = write(b.layout as Layout);
    expect(file.length).toBe(b.size);
    expect(await sha256(file)).toBe(b.sha256);
  });
  it("says what is wrong with a name", () => {
    expect([nameFault("X"), nameFault("TWELVE CHARS"), nameFault("Ä4"), nameFault("CUTOFF")].map(Boolean)).toEqual([true, true, true, false]);
    const l = structuredClone(banks[0]!.layout) as Layout;
    for (const spoil of [(x: Layout) => (x.banks[0]!.channel = 17), (x: Layout) => (x.banks[0]!.knobs[0]!.cc = 128), (x: Layout) => (x.banks[0]!.name = "?".repeat(12)), (x: Layout) => (x.favourites = [[5, 9]]), (x: Layout) => (x.banks = [])]) {
      const x = structuredClone(l); spoil(x); expect(() => write(x)).toThrow(LayoutError);
    }
  });
});

describe("the patch", () => {
  it("is ours: a few bytes in the maker's file, the rest behind it", () => {
    const inside = patch.edits.filter(([at]) => (at as number) < patch.maker.size);
    expect(inside.reduce((n, [, h]) => n + (h as string).length / 2, 0)).toBeLessThanOrEqual(1200);
    expect(patch.edits.length - inside.length).toBe(1);
  });
  it("refuses another file", async () => {
    await expect(apply(patch as Patch, new Uint8Array(patch.maker.size))).rejects.toThrow(PatchError);
    await expect(apply(patch as Patch, new Uint8Array(3))).rejects.toThrow(PatchError);
  });
  const own = process.env.KORDBOT_COMBO;                        // the maker's file, if you have it; it is not in this repository
  it.skipIf(!own || !existsSync(own))("makes the maker's file into ours", async () => {
    const out = await apply(patch as Patch, new Uint8Array(readFileSync(own!)));
    expect(await sha256(out)).toBe(patch.result.sha256);
    expect(Buffer.from(out).includes("CUTOFF\0")).toBe(Buffer.from(readFileSync(own!)).includes("CUTOFF\0")); // nobody's knob banks are built in
    // our earlier versions, if they are at hand too
    for (const f of (process.env.DISK0RD_OLD ?? "").split(":").filter(Boolean)) {
      const flash = new Uint8Array(0x100000).fill(0xff); flash.set(new Uint8Array(readFileSync(f)));
      expect(whatIs(flash, new Uint8Array(readFileSync(own!)), out, patch.edits.map(([at, h]) => [at as number, (h as string).length / 2] as const)), f).toBe("near");
    }
    const spoiled = structuredClone(patch) as Patch; spoiled.edits[0]![1] = "00".repeat(spoiled.edits[0]![1].length / 2);
    await expect(apply(spoiled, new Uint8Array(readFileSync(own!)))).rejects.toThrow(PatchError);
  });
});
