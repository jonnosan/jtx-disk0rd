import { describe, expect, it } from "vitest";
import { sha256 } from "../src/device/patch.js";
import { sectors } from "jtx-panel-kit/install/dfu";
import { FakeChip, FLASH_NAME } from "jtx-panel-kit/testing/fakechip";
import { APP, backup, FLASH, install, LOADER_SECTOR, rightChip, whatIs } from "../src/install/kordbot.js";

// images of our own making, shaped like the real ones
const noise = (n: number, seed: number) => Uint8Array.from({ length: n }, () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 24);
const maker = noise(300_001, 1);
const ours = new Uint8Array(310_408).fill(0xff); ours.set(maker); ours.set([1, 0x20, 0, 0xbf], 0x54d6); ours.set([9, 9, 9], 0x80dc); ours.set(noise(5000, 2), 305_408);
const EDITS = [0x54d6, 0x80dc].map((at) => [at, 4] as const);
const loaders = [maker.slice(0, APP), ours.slice(0, APP)];
const put = async (c: FakeChip, image: Uint8Array) => install(c.dfu(), c.sectors, image, await sha256(image), loaders);
const holds = (c: FakeChip, image: Uint8Array) => Buffer.compare(c.flash.subarray(0, image.length), image) === 0;

describe("the update mode", () => {
  it("knows the chip by its sectors", () => {
    expect(rightChip(sectors(FLASH_NAME))).toBe(true);
    for (const n of ["@Internal Flash  /0x08000000/128*0002Kg", "@Option Bytes  /0x1FFFC000/01*016 e", "@Internal Flash  /0x08000000/04*016Ka,01*064Kg,07*128Kg", ""]) expect(rightChip(sectors(n)), n).toBe(false);
  });
  it("reads any stretch as it is", async () => {
    const c = new FakeChip(maker);
    expect(Buffer.compare(await c.dfu().read(FLASH + 5, 5001), c.flash.subarray(5, 5006))).toBe(0);
  });
});
describe("on and off again", () => {
  it("there and back, and the first sector is never touched", async () => {
    const c = new FakeChip(maker), kept = await backup(c.dfu());
    expect(whatIs(kept, maker, ours, EDITS)).toBe("maker");
    await put(c, ours); expect(holds(c, ours)).toBe(true); expect(whatIs(c.flash, maker, ours, EDITS)).toBe("ours");
    expect(c.erased.at(-1)).toBe(FLASH + LOADER_SECTOR); // the boot loader last
    c.flash[305_500]! ^= 1; c.flash[0x80dd]! ^= 5; c.flash[0x80df]! ^= 1; expect(whatIs(c.flash, maker, ours, EDITS)).toBe("near"); // another version: other bytes at our places too
    c.flash[0x9000]! ^= 1; expect(whatIs(c.flash, maker, ours, EDITS)).toBe("other");
    await put(c, maker); expect(holds(c, maker)).toBe(true);
    expect(c.erased).not.toContain(FLASH); expect(whatIs(c.flash, maker, ours, EDITS)).toBe("maker");
  });
  it("unplugged at any moment: doing it again finishes it", async () => {
    const whole = new FakeChip(maker); whole.left = 1e9; await put(whole, ours); const all = 1e9 - whole.left;
    for (let k = 0; k < 60; k++) {
      const c = new FakeChip(maker); c.left = Math.floor((all * k) / 60);
      await expect(put(c, ours)).rejects.toThrow();
      expect(Buffer.compare(c.flash.subarray(0, LOADER_SECTOR), maker.subarray(0, LOADER_SECTOR))).toBe(0);
      expect(whatIs(c.flash, maker, ours, EDITS) === "ours").toBe(holds(c, ours)); // unplugged in the last check, it is finished
      c.left = Infinity; await put(c, ours); expect(holds(c, ours)).toBe(true);
    }
    for (let left = all - 40; left < all; left++) { const c = new FakeChip(maker); c.left = left; await expect(put(c, ours)).rejects.toThrow(); c.left = Infinity; await put(c, maker); expect(holds(c, maker)).toBe(true); }
  });
  it("writes nothing when something is wrong first", async () => {
    const c = new FakeChip(maker), before = c.flash.slice(), good = await sha256(ours);
    const bad = ours.slice(); bad[APP + 9]! ^= 1;
    await expect(install(c.dfu(), c.sectors, bad, good, loaders)).rejects.toThrow("isn't whole");
    const strange = ours.slice(); strange[0x5000]! ^= 1;
    await expect(put(c, strange)).rejects.toThrow("start-up part");
    await expect(install(c.dfu(), sectors("@Internal Flash  /0x08000000/128*0002Kg"), ours, good, loaders)).rejects.toThrow("chip");
    const other = new FakeChip(noise(300_001, 7)); await expect(put(other, ours)).rejects.toThrow("isn't a KordBot's"); expect(other.erased).toEqual([]);
    c.flip = 70_000; await expect(backup(c.dfu())).rejects.toThrow("differ");
    expect(c.erased).toEqual([]); expect(Buffer.compare(c.flash, before)).toBe(0);
  });
  it("says of an accident whether anything was changed", async () => {
    const c = new FakeChip(maker); c.left = 3; await expect(put(c, ours)).rejects.toThrow("before anything was written");
    c.left = 60; await expect(put(c, ours)).rejects.toThrow(/broke off.*won't start until.*back to update mode/); expect(c.erased.length).toBeGreaterThan(0);
    c.left = 5; await expect(backup(c.dfu())).rejects.toThrow("Nothing was written");
  });
  it("sees a byte that went in wrong", async () => {
    const c = new FakeChip(maker), d = c.dfu(), write = d.write.bind(d);
    d.write = async (at, data, tell) => { await write(at, data, tell); c.flash[APP + 77]! ^= 1; };
    await expect(install(d, c.sectors, ours, await sha256(ours), loaders)).rejects.toThrow("isn't what was sent");
    expect(c.erased).not.toContain(FLASH + LOADER_SECTOR);
  });
});
