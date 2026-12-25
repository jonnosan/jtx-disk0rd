/** The page's one source of truth: which unit, does it answer, its screen and lights, which keys are held. */
import { useEffect, useReducer } from "preact/hooks";
import { guardJobs, holdUnit } from "jtx-panel-kit/src/core/guards.js";
import { keyRules, Keys, type RawKeyRules } from "jtx-panel-kit/src/core/keys.js";
import { Log } from "jtx-panel-kit/src/core/log.js";
import { MidiPorts, midiSupport, requestMidi, type Side } from "jtx-panel-kit/src/core/midi.js";
import { Poller } from "jtx-panel-kit/src/core/poller.js";
import { tap, type Port } from "jtx-panel-kit/src/core/port.js";
import { Session, type Exchange } from "jtx-panel-kit/src/core/session.js";
import { DemoUnit } from "../demo/unit.js";
import type { Layout } from "../device/kbs.js";
import { done, sender } from "../device/keys.js";
import { describe, RESULT_WORDS, STORE_DAMAGED } from "../device/meaning.js";
import { BLOCK, CAN, crc32, decode, encode, cut, goodName, MOST, screenAnswer, type Reply } from "../device/protocol.js";
import { UnitScreen } from "../device/screen.js";
import panel from "../panel.json" with { type: "json" };

export const RULES = keyRules(panel.rules as RawKeyRules);
type Topic = "state" | "screen";
const REMEMBER = "disk0rd-ports";
const remembered = (): Partial<Record<Side, string>> => { try { return JSON.parse(localStorage.getItem(REMEMBER) ?? "{}") as Partial<Record<Side, string>>; } catch { return {}; } };
const wants = <K extends Reply["op"]>(...ops: K[]) => (m: Uint8Array) => { const r = decode(m); return r && (ops as string[]).includes(r.op) ? (r as Extract<Reply, { op: K }>) : undefined; };

/** What the unit answered instead of doing it. */
class Said extends Error { constructor(readonly result: string, words?: string) { super(words ?? RESULT_WORDS[result] ?? "the unit refused it"); } }

export class Model {
  mode: "none" | "demo" | "unit" = "none";
  unit: DemoUnit | null = null;
  ports: MidiPorts | null = null;
  session: Session | null = null;
  keys: Keys | null = null;
  log = new Log(describe, 12_000);
  screen = new UnitScreen();
  lights: [number, number] = [0, 0];
  pads = 0;
  playing = false;
  /** the whole screen was read since the unit last answered */
  fresh = false;
  /** a piece of the screen was lost: it stays drawn as it was until the whole screen was read over it */
  private torn = false;
  /** the card's SYX folder, or null: not looked at yet */
  files: { name: string; size: number }[] | null = null;
  /** the list isn't whole: it was cancelled, or the card gave an error */
  partly = false;
  /** it was read once by itself since the unit was connected; after that only when asked */
  listed = false;
  /** Cancel was pressed: also asked between two files of one choice */
  stopped = false;
  progress: { done: number; of: number } | null = null;
  /** a caught dump is still only in the unit's memory */
  unsaved = false;
  /** SEND or CATCH is running on the unit */
  private working = false;
  private whole = 0;
  firmware: { version: number; can: number } | null = null;
  message = "";
  private poller: Poller | null = null;
  private offs: (() => void)[] = [];
  private ears: Record<Topic, Set<() => void>> = { state: new Set(), screen: new Set() };

  on(t: Topic, fn: () => void) { this.ears[t].add(fn); return () => void this.ears[t].delete(fn); }
  tell(t: Topic = "state") { for (const e of [...this.ears[t]]) e(); }
  get linked() { return this.session?.status.phase === "ready"; }
  /** an older version of ours has no screen or keys for the page */
  get hasFiles() { return this.linked && !!this.firmware && (this.firmware.can & CAN.files) !== 0; }
  get panels() { return !!this.firmware && (this.firmware.can & CAN.panel) !== 0; }
  /** light of a panel code: 0 to 63 by key number, the pads by theirs */
  lit(code: number) {
    if (code >= 66) return ((this.pads >> (code - 66)) & 1) === 1;
    return code < 64 && Math.floor(this.lights[code >> 5]! / 2 ** (code & 31)) % 2 === 1;
  }

  startDemo(banks: Layout["banks"], stock = false) {
    this.stop();
    const u = new DemoUnit(banks, stock);
    u.start();
    this.unit = u;
    this.mode = "demo";
    this.link(u);
  }
  /** Only on the owner's click: the browser may ask for MIDI permission. */
  async connect(): Promise<void> {
    const ok = midiSupport();
    if (!ok.ok) return this.say(ok.reason === "insecure" ? "Web MIDI needs the page over https." : `${ok.reason === "safari" ? "Safari" : "This browser"} has no Web MIDI. Use Chrome or Edge on a computer, or try the demo unit.`);
    let access;
    try { access = await requestMidi(); } catch { return this.say("The browser did not allow MIDI. Allow it for this page (the icon by the address) and try again."); }
    this.stop();
    const ports = new MidiPorts(access, remembered());
    this.ports = ports;
    this.mode = "unit";
    this.link(ports.port);
    const s = this.session;
    this.offs.push(ports.watch((link, back) => {
      if (link === "unplugged" || link === "failed" || link === "none") s?.unplugged();
      if (back) s?.recheck();
      this.tell();
    }));
    if (ports.link === "open") s?.recheck(); else s?.unplugged();
    this.tell();
  }
  rememberPort(side: Side, name: string | null) {
    try { const r = remembered(); if (name) r[side] = name; else delete r[side]; localStorage.setItem(REMEMBER, JSON.stringify(r)); } catch { /* no storage: chosen again next time */ }
  }

  private link(port: Port) {
    const s = new Session(tap(port, (d, m) => this.log.add(d, m)), { message: encode({ op: "ping" }), match: (m) => { const r = wants("ping")(m); if (r) this.firmware = r; return r; } }, 400);
    this.session = s;
    this.keys = new Keys(s, sender((m) => { if (this.ports && this.ports.link !== "open") return false; s.port.send(m); return true; }), RULES);
    this.offs.push(this.keys.subscribe(() => this.tell()), s.subscribe((now) => {
      if (now.phase !== "ready" && this.fresh) { this.fresh = false; this.tell("screen"); }
      this.tell();
    }));
    this.poller = new Poller(s, [{ every: 1, job: (x) => this.look(x) }], { gapMs: 15, retryMs: 1000, paused: () => document.hidden || (!!this.ports && this.ports.link !== "open") });
    // hidden, the page asks nothing, and the unit lets go of held keys by itself after 3 s: the page must know
    const hide = () => { if (document.hidden) this.keys?.releaseAll("Let go: the page went to the background."); };
    document.addEventListener("visibilitychange", hide);
    this.offs.push(() => document.removeEventListener("visibilitychange", hide));
    this.offs.push(holdUnit("disk0rd-unit", s.busy), guardJobs(s));
    this.tell();
  }
  /** One round: the lights, then at most four pieces of the screen, so that keys and knobs get in between. */
  private async look(x: Exchange) {
    if (!this.firmware) await x(encode({ op: "ping" }), (m) => { const r = wants("ping")(m); if (r) this.firmware = r; return r; });
    if (!this.panels) return;
    const st = await x(encode({ op: "state" }), wants("state"));
    if (st.lights.some((l, i) => l !== this.lights[i]) || st.pads !== this.pads || st.playing !== this.playing) {
      this.lights = st.lights; this.pads = st.pads; this.playing = st.playing;
      this.tell("screen");
    }
    if (this.screen.over && Date.now() - this.whole > 3000) this.fresh = false; // another colour theme: the palette anew
    if (!st.changed && this.fresh && !this.torn) return;
    let again = !this.fresh || this.torn, grew = false;
    if (!this.fresh) this.screen.reset(); // new colour numbers; for a lost piece alone the old ones stay, and the picture with them
    for (let i = 0; again || i < 4; i++) {
      const answer = await x(encode({ op: "screen", again: again && i === 0 }), screenAnswer, 1000);
      if (answer === "damaged") { this.torn = true; if (grew) this.tell("screen"); await new Promise((r) => setTimeout(r, 30)); return; } // the unit may still be sending the rest, and hears nothing until it has
      const { piece } = answer;
      if (!piece) { if (again) { this.fresh = true; this.torn = false; grew = true; this.screen.over = false; this.whole = Date.now(); } break; }
      grew = this.screen.put(piece) || grew;
      if (again && i > 400) break; // it keeps changing: drawn as it comes
    }
    if (grew) this.tell("screen");
  }
  /** A knob's press, as the one message the firmware has for it. */
  click(knob: number) {
    void this.session?.run((x) => x(encode({ op: "knob", knob, what: "click" }), done), { control: true }).catch(() => undefined);
  }
  /** SEND and CATCH from the card. The unit says when it has finished; it may take minutes at DIN speed. */
  async library(r: { op: "send"; name: string; ports: 1 | 2 | 3 } | { op: "catch"; ports: 1 | 2 | 3; quiet: number } | { op: "save" | "forget" }) {
    const s = this.session;
    if (!s) return;
    try {
      const a = await s.job({ send: `sending ${"name" in r ? r.name : ""}`, catch: "catching a dump", save: "saving the dump", forget: "forgetting the dump" }[r.op], async (x) => {
        this.working = r.op === "send" || r.op === "catch";
        try { const a = await x(encode(r), (m) => wants("sent", "caught", "refused")(m) ?? (cut(m, 0x61, 0x63) ? "cut" as const : undefined), 15 * 60_000);
          if (a === "cut") { this.listed = false; throw new Error("It has finished, but its report arrived damaged. Look at the list of files, or do it again"); }
          return a; } finally { if (this.session === s) this.working = false; }
      });
      if (r.op === "forget" && a.op === "caught" && a.result === "ok") { this.unsaved = false; return this.say("Forgotten."); }
      if (a.op !== "refused") {
        const stuck = ["card", "no-card", "busy", "full"].includes(a.result);
        // with a dump still held the unit may say "no card" or "busy" before it says so: that doesn't make it saved
        this.unsaved = a.result === "unsaved" || (stuck && (this.unsaved || r.op === "save" || (a.op === "caught" && a.bytes > 0)));
      }
      this.say(a.op === "refused" ? "The KordBot refused that." : `${a.op === "sent" ? "Sending" : "Catching"}: ${RESULT_WORDS[a.result]}.${a.bytes ? ` ${a.messages} message${a.messages === 1 ? "" : "s"}, ${a.bytes.toLocaleString("en")} bytes${a.name ? `, saved as ${a.name}` : ""}.` : ""}`);
      if (a.op === "caught" && this.hasFiles && this.session === s) await this.list();
    } catch (e) { this.say(e instanceof Error ? `${e.message}.` : "It didn't work."); }
  }
  /** A job on the card's files. What the unit says no with is told in words; undefined: it didn't happen. */
  private async files_<T>(why: string, fn: (x: Exchange) => Promise<T>): Promise<T | undefined> {
    const s = this.session;
    if (!s || !this.hasFiles) return;
    this.stopped = false;
    try { return await s.job(why, fn); } catch (e) {
      if (e instanceof Said && e.result === "unsaved") this.unsaved = true; // then Save and Forget are offered
      this.say(`${why[0]!.toUpperCase()}${why.slice(1)}: ${e instanceof Error ? e.message : "it didn't work"}.`);
    } finally { this.progress = null; this.tell(); }
  }
  /** Between two pieces: has the owner pressed Cancel? */
  private go(then: string) { if (this.stopped) throw new Error(`cancelled${then}`); }
  /** Reads what is in the folder. What was read before an error stays, marked as not all. */
  async list() {
    this.listed = true;
    await this.files_("reading the card", async (x) => {
      const out: { name: string; size: number }[] = [], show = (all: boolean) => { this.files = [...out].sort((a, b) => a.name.localeCompare(b.name)); this.partly = !all; };
      try {
        for (;;) {
          this.go("");
          const e = await x(encode({ op: "list", skip: out.length }), wants("entry", "refused"), 6000);
          if (e.op === "refused") throw new Said("refused"); if (e.result !== "ok") throw new Said(e.result);
          if (!e.name) return show(true);
          out.push({ name: e.name, size: e.size });
          if (out.length % 10 === 0) { show(false); this.tell(); }
        }
      } catch (e) { if (out.length || !this.files) show(false); throw e; }
    });
  }
  /** A file from the card, whole and checked, or undefined. */
  fetch(name: string): Promise<Uint8Array | undefined> {
    return this.files_(`copying ${name}`, async (x) => {
      const f = await x(encode({ op: "fetch", name }), wants("fetched", "refused"), 6000);
      if (f.op === "refused") throw new Said("refused"); if (f.result !== "ok") throw new Said(f.result);
      const out = new Uint8Array(f.size);
      for (let at = 0; at < f.size; ) {
        this.go("");
        const p = await x(encode({ op: "read", at, length: Math.min(BLOCK, f.size - at) }), wants("data", "refused"), 2000);
        if (p.op === "refused" || p.data.length !== Math.min(BLOCK, f.size - at)) throw new Error("the KordBot stopped giving it: try again");
        out.set(p.data, at); at += p.data.length; this.progress = { done: at, of: f.size }; this.tell();
      }
      if (crc32(out) !== f.crc) throw new Error("it arrived damaged: try again");
      return out;
    });
  }
  /** A file onto the card under a new name. Nothing there is ever written over. */
  store(name: string, data: Uint8Array): Promise<true | undefined> {
    return this.files_(`copying ${name}`, async (x) => {
      if (!goodName(name)) throw new Error("that name can't go on the card");
      if (data.length > MOST) throw new Said("too-big");
      if (data[0] !== 0xf0 || data[data.length - 1] !== 0xf7) throw new Said("not-sysex");
      const ok = (r: Extract<Reply, { op: "stored" | "refused" }>) => { if (r.op === "refused") throw new Said("refused"); if (r.result !== "ok") throw new Said(r.result, r.result === "damaged" ? STORE_DAMAGED : undefined); };
      ok(await x(encode({ op: "store", name, size: data.length }), wants("stored", "refused"), 6000));
      for (let at = 0; at < data.length; ) {
        this.go(", nothing was saved");
        const part = data.subarray(at, at + BLOCK), w = await x(encode({ op: "write", at, data: part }), wants("wrote", "refused"), 2000);
        if (w.op === "refused" || w.crc !== crc32(part)) throw new Error("a piece didn't arrive: nothing was saved, try again");
        at += part.length; this.progress = { done: at, of: data.length }; this.tell();
      }
      this.go(", nothing was saved");
      ok(await x(encode({ op: "commit", crc: crc32(data) }), wants("stored", "refused"), 15_000));
      if (!this.files) this.partly = true; // never read: there may be more
      this.files = [...(this.files ?? []), { name, size: data.length }].sort((a, b) => a.name.localeCompare(b.name)); // it is there: no need to read them all again
      return true as const;
    });
  }
  /** Goes out past the queue: the job it stops is what the queue waits for. */
  /** SEND and CATCH are the unit's own jobs and need the message; a copy is ours to stop. */
  cancel() { this.stopped = true; if (this.working || !this.linked || !this.session?.status.busy) this.tellCancel(); }
  private tellCancel() { if (!this.ports || this.ports.link === "open") this.session?.port.send(encode({ op: "cancel" })); }
  /** Leaving in the middle: else the unit goes on catching, and takes the next visit's questions for the dump. */
  private endWork() { this.stopped = true; if (this.working) { this.working = false; this.tellCancel(); } }

  stop() {
    this.endWork();
    this.keys?.releaseAll(); this.keys?.dispose(); this.poller?.stop();
    for (const off of this.offs.splice(0)) off();
    this.session?.close(); this.unit?.close(); this.ports?.close();
    this.unit = this.session = this.poller = this.keys = this.ports = null;
    this.mode = "none"; this.screen = new UnitScreen(); this.lights = [0, 0]; this.pads = 0; this.playing = this.fresh = this.torn = this.unsaved = false; this.firmware = null; this.files = null; this.progress = null; this.partly = this.listed = false;
    this.tell("screen"); this.tell();
  }
  /** Held keys let go first, then the session closes. */
  async disconnect() {
    const s = this.session;
    this.endWork();
    if (s && this.linked && this.keys) { this.keys.releaseAll(); await Promise.race([s.run(async () => 0), new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined); }
    this.stop();
  }
  leaving() { if (this.linked) this.keys?.releaseAtOnce(); this.stop(); }
  say(text: string) { this.message = text; this.tell(); setTimeout(() => { if (this.message === text) { this.message = ""; this.tell(); } }, 9000); }
}
export function useModel(m: Model, t: Topic = "state") {
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => m.on(t, () => again(0)), [m, t]);
}
