/** The firmware steps: what is chosen, found and saved, and the job that writes. Views only draw it. Order and rules of writing are install/kordbot.ts. */
import { keep, kept } from "jtx-panel-kit/core/store";
import { keepFile } from "jtx-panel-kit/files/save";
import { type DfuBrowser, openDfu, type Opened } from "jtx-panel-kit/install/dfu";
import { SendJob } from "jtx-panel-kit/install/job";
import type { Outcome } from "jtx-panel-kit/install/send";
import { Walk } from "jtx-panel-kit/install/walk";
import { FakeChip } from "jtx-panel-kit/testing/fakechip";
import patchFile from "../../firmware/patch.json" with { type: "json" };
import { apply, sha256, type Patch } from "../device/patch.js";
import { APP, backup, type Found, install, InstallError, type Step, whatIs } from "../install/kordbot.js";

export const patch = patchFile as unknown as Patch;
export type Way = "on" | "off";
interface Files { maker: Uint8Array; ours: Uint8Array; edits: (readonly [number, number])[] }
const STEPS = [
  { id: "choose" }, { id: "risk", ticks: [{ id: "risk", text: "read what can go wrong" }] }, { id: "own", ticks: [{ id: "own", text: "look after your own things" }] },
  { id: "file" }, { id: "find" }, { id: "send" }, { id: "check" },
] as const;
/** Files of our own for the pretend unit: nothing of the maker's. */
const pretend = (): Files => {
  let s = 7;
  const maker = Uint8Array.from({ length: 200_000 }, () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 24), ours = new Uint8Array(210_000).fill(0xff);
  ours.set(maker); ours.set([1, 32, 0, 191], 0x54d6); ours.fill(0x42, 205_000);
  return { maker, ours, edits: [[0x54d6, 4]] };
};
/** The whole job as one bar of 1000: from here on the unit is changed. */
const PARTS = { backup: [0, 0], check: [0, 100], erase: [100, 250], write: [250, 800], verify: [800, 980], loader: [980, 999] } as const satisfies Record<Step, readonly [number, number]>;
const WORDS: Record<Step, string> = { backup: "Reading your KordBot, twice", check: "Checking its start-up part", erase: "Clearing the old firmware", write: "Writing", verify: "Reading it back", loader: "The start-up part, last" };
/** which way a job that broke off was going, so that finishing it means that one */
const WAY = "disk0rd:way";
export const usbHere = () => typeof navigator !== "undefined" && "usb" in navigator;
const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

export class Flasher {
  way: Way = "on";
  /** on a pretend unit */
  demo = !usbHere();
  files: Files | null = null;
  checking = false;
  found: Found | null = null;
  /** the backup of the unit that was found is in a file */
  kept = false;
  /** a download can't be seen to have worked: the owner says so */
  asked = false;
  /** reading the unit: 0 to 1 */
  reading: number | null = null;
  said: { text: string; bad: boolean } | null = null;
  phase: Step = "check";
  /** pull the pretend cable half way */
  accident = false;
  walk = this.steps();
  readonly job: SendJob;
  private unit: Opened | null = null;
  private fake: FakeChip | null = null;
  private saved: Uint8Array | null = null;
  private readonly ears = new Set<() => void>();

  constructor(private readonly usb: () => DfuBrowser = () => navigator.usb as unknown as DfuBrowser) {
    this.job = new SendJob({ name: "disk0rd", blocks: 1000, firstWritten: PARTS.check[1], tell: () => this.tell() });
    if (this.demo) this.job.use(false);
  }
  on(fn: () => void) { this.ears.add(fn); return () => void this.ears.delete(fn); }
  tell() { for (const e of [...this.ears]) e(); }
  private steps() {
    const w = new Walk("disk0rd", STEPS, {
      until: "send",
      lacks: (s) => {
        if (s === "file" && !this.files) return ["choose the maker's file"];
        if (this.job.state.is === "done") return []; // what was found and saved before the writing is let go of after it
        if (s === "find") return !this.found ? ["find the KordBot"] : !this.kept ? ["save the backup"] : [];
        return s === "send" ? ["write it"] : [];
      },
      running: () => this.busy,
    });
    w.subscribe(() => this.tell());
    return w;
  }
  get busy() { return this.job.running || this.reading !== null || this.checking || (!this.demo && this.job.elsewhere); }
  /** Another unit may be there now: the last one's backup says nothing about it. */
  private forget() { void this.unit?.close(); this.unit = null; this.found = null; this.kept = this.asked = false; this.saved = null; }

  /** A job that broke off, here or before a reload: from the first step, the way it was going. */
  finish() { this.begin(kept(WAY) === "off" ? "off" : "on", false); }
  /** To an earlier step. What was written is behind it: the unit that is there now is found, saved and written afresh. */
  go(id: string) {
    if (this.busy) return;
    const at = (x: string) => this.walk.steps.findIndex((s) => s.id === x);
    this.said = null;
    if (at(id) < at("send") && this.job.state.is === "done") {
      this.job.reset(); this.forget(); this.walk.untick("own");
      if (at(id) > at("own")) id = "own"; // the card of the unit that is there now is asked about first
    }
    this.walk.go(id);
    this.tell();
  }
  next() { this.said = null; this.walk.next(); this.tell(); }
  /** From the first step, on a real or a pretend unit. */
  begin(way: Way = this.way, demo = this.demo) {
    if (this.busy) return;
    this.forget();
    if (demo !== this.demo) { this.files = null; this.fake = null; }
    this.demo = demo; this.way = way; this.said = null;
    this.job.use(!demo); this.job.reset();
    this.walk = this.steps();
    this.tell();
  }
  /** Straight back to update mode after a job that broke off: what was read and ticked stays. */
  again() {
    if (this.busy) return;
    this.forget(); this.job.reset(); this.said = null;
    this.walk.go("find");
  }
  async choose(file: Blob | null) {
    if (this.busy) return;
    this.checking = true; this.forget(); this.job.reset(); this.files = null; this.said = null; this.tell();
    try {
      if (!file) this.files = pretend();
      else {
        const maker = new Uint8Array(await file.arrayBuffer()), ours = await apply(patch, maker);
        this.files = { maker, ours, edits: patch.edits.map(([at, h]) => [at, h.length / 2] as const) };
      }
      this.said = { text: file ? "That is the right file. Our version was made from it and checked, on this computer." : "Pretend files made.", bad: false };
    } catch (e) { this.said = { text: `${why(e)} The page needs the file of 5 October 2026 exactly.`, bad: true }; }
    this.checking = false; this.tell();
  }
  async find() {
    const f = this.files;
    if (this.busy || !f) return;
    this.forget(); this.job.reset(); this.said = null; this.reading = 0; this.tell();
    try {
      if (this.demo) {
        this.fake ??= new FakeChip(f.maker);
        this.fake.left = Infinity;
        this.unit = { chip: this.fake.dfu(() => new Promise((r) => setTimeout(r, 1))), sectors: this.fake.sectors, close: async () => undefined };
      } else this.unit = await openDfu(this.usb(), { none: "No unit was chosen. If the list was empty, the KordBot isn't in update mode yet.", other: "This isn't a KordBot in update mode." });
      const all = await backup(this.unit.chip, (_s, d, of) => { this.reading = d / of; this.tell(); });
      this.found = whatIs(all, f.maker, f.ours, f.edits);
      if (this.demo) this.kept = true; else this.saved = all;
    } catch (e) { this.forget(); this.said = { text: why(e), bad: true }; }
    this.reading = null; this.tell();
  }
  /** Writing is allowed once the backup is really in a file: the browser says so, or else the owner does. */
  async save(name: string) {
    const d = this.saved;
    if (!d || this.busy) return;
    const how = await keepFile(name, d);
    if (this.saved !== d) return; // another unit was found meanwhile
    if (how === "saved") { this.kept = true; this.asked = false; this.said = null; }
    // the place may have held the good one from before
    if (how === "failed") this.kept = this.asked = false;
    if (how === "failed") this.said = { text: "The browser couldn't write the backup there, and what lies there now isn't whole. Save it again, somewhere else.", bad: true };
    if (how === "given") { this.asked = true; this.said = { text: "The backup was sent to your downloads. Look there, then tick the box.", bad: false }; }
    this.tell();
  }
  have(on: boolean) { if (!this.busy && this.asked) { this.kept = on; this.said = null; this.tell(); } }

  async send() {
    const f = this.files, unit = this.unit;
    if (this.busy || !f || !unit || !this.kept || this.job.state.is === "done") return;
    const image = this.way === "on" ? f.ours : f.maker;
    this.said = null; this.phase = "check";
    if (this.demo && this.accident) { this.fake!.left = 120; this.accident = false; }
    await this.job.run(async ({ progress }): Promise<Outcome> => {
      if (!this.demo) keep(WAY, this.way); // here it is this tab's: one that was refused must not change it
      let at = 0;
      try {
        await install(unit.chip, unit.sectors, image, await sha256(image), [f.maker.slice(0, APP), f.ours.slice(0, APP)], (s, d, of) => {
          const [a, b] = PARTS[s];
          this.phase = s;
          progress?.((at = Math.max(at, Math.floor(a + ((b - a) * d) / of))), 1000);
        });
        return { is: "done" };
      } catch (e) {
        if (!(e instanceof InstallError)) throw e;
        return { is: "failed", confirmed: at, written: e.begun, stopped: false, why: e.message };
      }
    });
    this.forget(); // also after a failure: it is found, read and saved again
    this.tell();
  }
  /** What it is doing, in words, or null. */
  get doing(): string | null { return this.reading !== null ? WORDS.backup : this.job.running ? WORDS[this.phase] : null; }
}
