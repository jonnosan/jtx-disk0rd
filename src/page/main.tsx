import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { LogView } from "jtx-panel-kit/src/view/LogView.js";
import { Panel } from "jtx-panel-kit/src/view/Panel.js";
import { PortPicker } from "jtx-panel-kit/src/view/PortPicker.js";
import type { Action, Control, Encoder, Key, PanelData } from "jtx-panel-kit/src/view/types.js";
import { called } from "../device/protocol.js";
import type { Layout } from "../device/kbs.js";
import raw from "../panel.json" with { type: "json" };
import { fault, keep, load } from "./layout.js";
import { Model, useModel } from "./model.js";
import { Banks } from "./views/Banks.js";
import { Chords } from "./views/Chords.js";
import { Firmware } from "./views/Firmware.js";
import { Help } from "./views/Help.js";
import { BugReport, FirmwareSource, firmwareNow, pageNow, PageSource } from "./views/Links.js";
import { Sysex } from "./views/Sysex.js";

declare const __PAGE_VERSION__: string;
const m = new Model(), panel = raw as unknown as PanelData;
const byId = new Map(panel.controls.map((c) => [c.id, c]));
/** every light with its name and colour: the kit asks for its brightness */
const lamps: PanelData = { ...panel, controls: panel.controls.map((c) => (c.kind === "key" && c.code >= 24 && c.code !== 64 && c.code !== 65 ? { ...c, lamp: String(c.code), lampColor: "#ff4a3d" } : c)) };
const NO = new Uint8Array(0);
function act(id: string, a: Action) {
  const c = byId.get(id), k = m.keys;
  if (!c || !k) return;
  if (!m.linked) return m.say("The unit isn't answering, so nothing was sent.");
  if (c.kind === "key") { if (a.do === "down") k.down(c.code, { latch: !!a.latch }); else if (a.do === "up") k.up(c.code); else if (a.do === "press") k.press(c.code); }
  else if (c.kind === "encoder") { if (a.do === "turn") k.turn(a.steps, c.id); else if (a.do === "press") m.click(c.click! - 300); else if (a.do === "down") k.down(c.click!); else if (a.do === "up") k.up(c.click!); }
}
function Live() {
  useModel(m); useModel(m, "screen");
  const st = m.keys?.state(), of = (code: number) => (st?.latched.has(code) ? "latched" : st?.down.has(code) ? "down" : null);
  const data = { ...lamps, controls: lamps.controls.map((c) => (c.kind === "pixels" ? { ...c, palette: m.screen.palette } : c)) };
  return <Panel data={data} lights={NO} lamps={(n) => (m.fresh && m.lit(Number(n)) ? 1 : 0)} pixels={() => (m.fresh ? m.screen.pixels : null)} value={() => 0} max={1} say={(c: Control) => { const n = st?.turning.get(c.id); return n ? `${Math.abs(n)} steps waiting` : ""; }}
    linked={m.linked && m.fresh} act={act} held={(c: Key) => of(c.code)} pressed={(c: Encoder) => of(c.click ?? -1)} latchHint="Shift+click holds it down" />;
}
function Bar() {
  useModel(m);
  const s = m.session?.status, where = m.mode === "demo" ? "Demo unit" : m.ports?.port.name ?? "";
  const words = m.mode === "none" ? "Not connected" : m.ports && m.ports.link !== "open" ? (m.ports.link === "unplugged" ? `${where}: unplugged` : "Choose the ports") : m.linked ? where : s?.phase === "checking" ? `${where}, asking …` : `${where} does not answer`;
  return (
    <header class="bar">
      <h1>disk0rd</h1><span class={`lamp ${m.linked ? "on" : m.mode !== "none" ? "wait" : ""}`} /><strong id="link">{words}</strong>
      {m.linked && m.firmware && <span class="muted" id="version">{called(m.firmware.version)}</span>}
      {m.mode === "demo" && <span class="demo">no hardware, no sound</span>}
      {s?.busy && <span class="busy">{s.busy}</span>}
      <span class="grow" />
      {m.mode !== "none" && <><button id="release" disabled={!m.linked} onClick={() => m.keys?.releaseAll("Let go of every key.")}>Let go</button><button id="disconnect" onClick={() => void m.disconnect()}>Disconnect</button></>}
    </header>
  );
}
function Start({ layout, firmware }: { layout: Layout; firmware: () => void }) {
  useModel(m);
  const phase = m.session?.status.phase, silent = m.mode !== "none" && !m.linked && (phase !== "checking" || (!!m.ports && m.ports.link !== "open"));
  if (m.mode !== "none" && !silent) return null;
  if (silent) return (
    <section class="start">{m.ports && <><h2>Which ports</h2><PortPicker ports={m.ports} onChoose={(s, n) => m.rememberPort(s, n)} /></>}
      {(!m.ports || m.ports.link === "open") && <><h2>It does not answer</h2><ul>
        <li><b>Still the maker's firmware?</b> It never answers this page. <button class="link" onClick={firmware}>Put disk0rd on</button>.</li>
        <li><b>The wrong port?</b> Choose the KordBot's own for both directions.</li><li><b>The cable:</b> it must carry data, not only power.</li><li><b>Another program</b> may have the port, on Windows above all: close it.</li>
        <li><b>Was it catching or sending a file?</b> It answers when that is over. <button class="link" id="stop-job" onClick={() => m.cancel()}>Tell it to stop</button>.</li></ul>
        <p class="muted">The page sends nothing but a question, once a second, and goes on by itself when the unit answers.</p></>}</section>);
  return (
    <section class="start"><p class="lead">Your KordBot's screen and keys in the browser, and its knobs as named controllers for any synth.</p>
      <div class="ways">
        <div class="way"><h3>Demo unit</h3><p>No hardware needed. A model of a KordBot, with a simpler screen.</p><button class="main" id="demo" onClick={() => m.startDemo(layout.banks)}>Start the demo unit</button></div>
        <div class="way"><h3>My KordBot has disk0rd</h3><p>On a USB cable, in Chrome or Edge.</p><button id="mine" onClick={() => void m.connect()}>Connect my KordBot</button></div>
        <div class="way"><h3>My unit still has its original firmware</h3><p>What it is, how to put it on, and how to take it off again.</p><button id="stock" onClick={firmware}>Show me</button></div>
      </div></section>);
}
const TABS = { banks: "Knob banks", chords: "Chord banks", sysex: "SysEx files", firmware: "Firmware", log: "MIDI log", help: "Help" } as const;
type Tab = keyof typeof TABS;
function App() {
  useModel(m);
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) in TABS ? (location.hash.slice(1) as Tab) : "banks")), [layout, setLayout] = useState(load);
  useEffect(() => { const bye = () => m.leaving(); addEventListener("pagehide", bye); return () => removeEventListener("pagehide", bye); }, []);
  const go = (t: Tab) => { setTab(t); history.replaceState(null, "", `#${t}`); }, names = Object.keys(TABS) as Tab[];
  const firmware = () => { go("firmware"); requestAnimationFrame(() => document.getElementById("views")?.scrollIntoView()); };
  const note = m.keys?.state().note;
  return (
    <>
      <Bar />
      {m.message && <p class="notice" role="alert">{m.message}</p>}
      <main>
        <Live />
        <p class="caption" role="status">{note ? note.text : m.linked && !m.panels ? "This version of disk0rd has no screen for the page: put the new one on." : m.linked ? "Click a key, drag a knob. Shift+click holds SHIFT down." : "The panel wakes up when a unit is connected."}</p>
        <Start layout={layout} firmware={firmware} />
        <nav role="tablist" aria-label="Views" id="views">{names.map((t, i) => (
          <button key={t} role="tab" id={`tab-${t}`} aria-selected={t === tab} tabIndex={t === tab ? 0 : -1} onClick={() => go(t)} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = names[(i + d + names.length) % names.length]!; go(n); document.getElementById(`tab-${n}`)?.focus(); }}>{TABS[t]}</button>))}</nav>
        <div class="view" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "banks" ? <Banks m={m} layout={layout} change={(l) => { setLayout(l); if (!fault(l)) keep(l); }} />
            : tab === "chords" ? <Chords /> : tab === "sysex" ? <Sysex m={m} /> : tab === "firmware" ? null
            : tab === "log" ? <><LogView log={m.log} what="the screen and the lights" about={() => `${pageNow()}; ${firmwareNow(m)}`} /><p>Something wrong? Copy the log, then <BugReport m={m} /> and paste it there.</p></>
            : <Help m={m} version={__PAGE_VERSION__} firmware={firmware} />}
          <div hidden={tab !== "firmware"}><Firmware m={m} layout={layout} /></div>{/* always there: a write goes on while another tab is looked at */}
        </div>
      </main>
      <footer><b><BugReport m={m}>Report a bug</BugReport></b> · Source code: <FirmwareSource>the firmware</FirmwareSource> · <PageSource>this page</PageSource>. An independent project, not made or endorsed by ISLA Electronics.</footer>
    </>
  );
}
render(<App />, document.getElementById("app")!);
