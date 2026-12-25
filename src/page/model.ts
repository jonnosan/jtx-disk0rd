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
import { describe, RESULT_WORDS } from "../device/meaning.js";
import { CAN, decode, encode, type Reply } from "../device/protocol.js";
import { UnitScreen } from "../device/screen.js";
import panel from "../panel.json" with { type: "json" };

export const RULES = keyRules(panel.rules as RawKeyRules);
type Topic = "state" | "screen";
const REMEMBER = "disk0rd-ports";
const remembered = (): Partial<Record<Side, string>> => { try { return JSON.parse(localStorage.getItem(REMEMBER) ?? "{}") as Partial<Record<Side, string>>; } catch { return {}; } };
const wants = <K extends Reply["op"]>(...ops: K[]) => (m: Uint8Array) => { const r = decode(m); return r && (ops as string[]).includes(r.op) ? (r as Extract<Reply, { op: K }>) : undefined; };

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
    if (!st.changed && this.fresh) return;
    let again = !this.fresh, grew = false;
    if (again) this.screen.reset();
    for (let i = 0; again || i < 4; i++) {
      const { piece } = await x(encode({ op: "screen", again: again && i === 0 }), wants("screen"), 1000);
      if (!piece) { if (again) { this.fresh = true; grew = true; this.screen.over = false; this.whole = Date.now(); } break; }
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
        try { return await x(encode(r), wants("sent", "caught", "refused"), 15 * 60_000); } finally { if (this.session === s) this.working = false; }
      });
      if (r.op === "forget" && a.op === "caught") { this.unsaved = false; return this.say("Forgotten."); }
      if (a.op !== "refused") {
        const stuck = ["card", "no-card", "busy", "full"].includes(a.result);
        // with a dump still held the unit may say "no card" or "busy" before it says so: that doesn't make it saved
        this.unsaved = a.result === "unsaved" || (stuck && (this.unsaved || r.op === "save" || (a.op === "caught" && a.bytes > 0)));
      }
      this.say(a.op === "refused" ? "The KordBot refused that." : `${a.op === "sent" ? "Sending" : "Catching"}: ${RESULT_WORDS[a.result]}.${a.bytes ? ` ${a.messages} messages, ${a.bytes.toLocaleString("en")} bytes${a.name ? `, saved as ${a.name}` : ""}.` : ""}`);
    } catch (e) { this.say(e instanceof Error ? `${e.message}.` : "It didn't work."); }
  }
  /** Goes out past the queue: the job it stops is what the queue waits for. */
  cancel() { if (!this.ports || this.ports.link === "open") this.session?.port.send(encode({ op: "cancel" })); }
  /** Leaving in the middle: else the unit goes on catching, and takes the next visit's questions for the dump. */
  private endWork() { if (this.working) { this.working = false; this.cancel(); } }

  stop() {
    this.endWork();
    this.keys?.releaseAll(); this.keys?.dispose(); this.poller?.stop();
    for (const off of this.offs.splice(0)) off();
    this.session?.close(); this.unit?.close(); this.ports?.close();
    this.unit = this.session = this.poller = this.keys = this.ports = null;
    this.mode = "none"; this.screen = new UnitScreen(); this.lights = [0, 0]; this.pads = 0; this.playing = this.fresh = this.unsaved = false; this.firmware = null;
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
