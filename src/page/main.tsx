import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useLive } from "jtx-panel-kit/app/live";
import { Notice, Shell } from "jtx-panel-kit/app/Shell";
import { Start } from "jtx-panel-kit/app/Start";
import { Strip } from "jtx-panel-kit/app/Strip";
import { Trouble } from "jtx-panel-kit/app/Trouble";
import { noMidi } from "jtx-panel-kit/core/link";
import { actOn, heldBy } from "jtx-panel-kit/view/act";
import { LogView } from "jtx-panel-kit/view/LogView";
import { Panel } from "jtx-panel-kit/view/Panel";
import type { Control, PanelData } from "jtx-panel-kit/view/types";
import { called } from "../device/protocol.js";
import raw from "../panel.json" with { type: "json" };
import { Flasher } from "./flasher.js";
import { fault, keep, load } from "./layout.js";
import { Model, useModel } from "./model.js";
import { Banks } from "./views/Banks.js";
import { firmwareNow, pageNow, reportOf, SOURCES, Untested } from "./views/bits.js";
import { Chords } from "./views/Chords.js";
import { Firmware } from "./views/Firmware.js";
import { Help } from "./views/Help.js";
import { Sysex } from "./views/Sysex.js";

const m = new Model(), flasher = new Flasher(), panel = raw as unknown as PanelData;
/** every light with its name and colour: the kit asks for its brightness */
const lamps: PanelData = { ...panel, controls: panel.controls.map((c) => (c.kind === "key" && c.code >= 24 && c.code !== 64 && c.code !== 65 ? { ...c, lamp: String(c.code), lampColor: "#ff4a3d" } : c)) };
const NO = new Uint8Array(0);
const act = actOn(panel, () => m.keys, (c, a) => {
  if (!m.linked) return m.say("The unit isn't answering, so nothing was sent."), true;
  if (c.kind !== "encoder" || a.do !== "press") return false;
  return m.click(c.click! - 300), true; // a knob's click is one message, not a press and a release
});
function Live() {
  useModel(m); useModel(m, "screen");
  const st = m.keys?.state();
  const data = { ...lamps, controls: lamps.controls.map((c) => (c.kind === "pixels" ? { ...c, palette: m.screen.palette } : c)) };
  return <Panel data={data} lights={NO} lamps={(n) => (m.fresh && m.lit(Number(n)) ? 1 : 0)} pixels={() => (m.fresh ? m.screen.pixels : null)} value={() => 0} max={1} say={(c: Control) => { const n = st?.turning.get(c.id); return n ? `${Math.abs(n)} steps waiting` : ""; }}
    linked={m.linked && m.fresh} act={act} {...heldBy(m.keys)} latchHint="Shift+click holds it down" />;
}
const TABS = [["start", "Start"], ["panel", "Panel"], ["banks", "Knob banks"], ["chords", "Chord banks"], ["sysex", "SysEx files"], ["firmware", "Firmware"], ["log", "MIDI log"], ["help", "Help"]].map(([id, name]) => ({ id: id!, name: name! }));

function App() {
  useModel(m);
  useLive((again) => flasher.on(again));
  const [tab, setTab] = useState("start"), [layout, setLayout] = useState(load);
  useEffect(() => { const bye = () => m.leaving(); addEventListener("pagehide", bye); return () => removeEventListener("pagehide", bye); }, []);
  useEffect(() => scrollTo(0, 0), [tab]);
  // a KordBot that answers runs: whatever broke off before has been put right
  useEffect(() => { if (m.linked && m.mode === "unit" && !flasher.demo) void flasher.job.runs(); }, [m.linked, m.mode]);
  const go = (t: string) => setTab(t), firmware = () => go("firmware");
  // a real unit is being written to, from here or from another tab: nothing here may connect, or give advice that ends in its power being cut
  const writing = flasher.job.elsewhere || (!flasher.demo && flasher.job.running), wait = () => (m.say("Not now: a KordBot is being written to. Wait until that has ended."), true);
  const demo = (stock = false) => { if (m.startDemo(layout.banks, stock)) go("panel"); }, mine = () => void (writing ? wait() : m.connect().then((ok) => ok && go("panel")));
  const { link } = m, note = m.keys?.state().note, on = m.mode !== "none", f = flasher;
  const version = m.linked && m.firmware ? called(m.firmware.version) : "";
  const inUse = <button class="main" id="in-use" onClick={() => go("panel")}>In use now: show the panel</button>;
  const causes = (
    <ul>
      <li><b>Still the maker's firmware?</b> It never answers this page. <button class="link" onClick={firmware}>Put disk0rd on</button>.</li>
      <li><b>The wrong port?</b> Choose the KordBot's own for both directions.</li><li><b>The cable:</b> it must carry data, not only power.</li><li><b>Another program</b> may have the port, on Windows above all: close it.</li>
      <li><b>Was it catching or sending a file?</b> It answers when that is over. <button class="link" id="stop-job" onClick={() => m.cancel()}>Tell it to stop</button>.</li>
    </ul>);
  return (
    <Shell name="disk0rd" lamp={m.linked ? "on" : on ? "wait" : "off"} status={`${link.words}${version ? ` · ${version}` : ""}${m.mode === "demo" ? ", no sound" : ""}`} busy={link.elsewhere ? null : m.session?.status.busy ?? null}
      actions={on ? <><button id="release" disabled={!m.linked} onClick={() => m.keys?.releaseAll("Let go of every key.")}>Let go</button><button id="disconnect" onClick={() => void m.disconnect().then(() => go("start"))}>Disconnect</button></>
        : <><button id="hdr-demo" onClick={() => demo()}>Demo unit</button><button id="hdr-mine" disabled={writing} onClick={mine}>Connect…</button></>}
      tabs={TABS} tab={tab} go={go}
      notices={<>
        {m.message && <Notice id="message">{m.message}</Notice>}
        {f.job.elsewhere && <Notice alert id="other-tab"><b>Another tab of this page is writing to a KordBot.</b> Leave it plugged in, and go on in that tab.</Notice>}
        {f.busy && tab !== "firmware" && !f.job.elsewhere && <Notice id="busy-flash">{f.doing}. Leave the KordBot plugged in and this tab open.</Notice>}
        {!f.demo && f.job.broke && tab !== "firmware" && <Notice alert id="hurt">Writing to a KordBot broke off on this computer, and hasn't been finished since: it won't start until it is. <button class="small" id="mend" onClick={() => { f.finish(); firmware(); }}>Finish it</button> <button class="small" id="mended" onClick={() => void f.job.runs()}>It starts normally</button></Notice>}
        {on && !writing && tab !== "panel" && tab !== "start" && (link.elsewhere || link.silent) && <Notice id="trouble-away">{link.words}. <button class="small" onClick={() => go("panel")}>What to do</button></Notice>}
      </>}
      panel={tab === "start" ? null : tab === "panel" ? (on ? <>
          {writing && !m.linked ? <p id="wait-panel">A KordBot is being written to. This part comes back when that has ended.</p> : <Trouble link={link} causes={causes} />}
          <Live />
          <p class="caption" role="status">{note ? note.text : m.linked && !m.panels ? "This version of disk0rd has no screen for the page: put the new one on." : m.linked ? "Click a key, drag a knob. Shift+click holds SHIFT, ALT or X down." : "The panel wakes up when the unit answers."} <Untested of="panel" /></p>
        </> : null) : m.linked ? <Strip words={version} more={m.playing ? "playing" : m.mode === "demo" ? "demo unit" : "connected"} show={() => go("panel")}><Live /></Strip> : null}
      about={() => reportOf(m)} sources={SOURCES} small={<>{pageNow}. An independent project, not made or endorsed by ISLA Electronics.</>}>
      {tab === "start" ? <Start name="disk0rd" lead="Your KordBot's screen and keys in the browser, and its knobs as named controllers for any synth." text="A small free addition to the KordBot's own firmware, which also puts about 50 of its faults right, and this page to go with it. Unofficial."
          cant={noMidi()}
          demo={{ id: "demo", title: "Demo unit", text: "No hardware needed. A model of a KordBot, with a simpler screen.", children: m.mode === "demo" ? inUse : <button class={on ? "" : "main"} id="demo" onClick={() => demo()}>{on ? "Start the demo unit instead" : "Start the demo unit"}</button> }}
          cards={[{ id: "mine", title: "My KordBot has disk0rd", text: "On a USB cable, in Chrome or Edge.", children: m.mode === "unit" ? inUse : <button class="main" id="mine" disabled={!!noMidi() || writing} onClick={mine}>{on ? "Connect it instead of the demo" : "Connect my KordBot"}</button> },
            { id: "stock", title: "My unit still has its original firmware", text: "What it is, how to put it on, and how to take it off again.", children: <button id="stock" onClick={firmware}>Show me</button> }]} />
        : tab === "panel" ? (on ? null : <><p>The panel wakes up when a unit is connected.</p><div class="row"><button class="main" id="panel-demo" onClick={() => demo()}>Start the demo unit</button><button onClick={mine}>Connect my KordBot</button></div></>)
        : tab === "banks" ? <Banks m={m} layout={layout} toPanel={() => go("panel")} change={(l) => { setLayout(l); if (!fault(l)) keep(l); }} />
        : tab === "chords" ? <Chords />
        : tab === "sysex" ? <Sysex m={m} />
        : tab === "firmware" ? <Firmware m={m} f={flasher} demo={() => void m.startDemo(layout.banks)} connect={() => void m.connect()} />
        : tab === "log" ? <LogView log={m.log} what="the screen and the lights" about={() => `${pageNow}; ${firmwareNow(m)}`} report={() => reportOf(m)} />
        : <Help m={m} firmware={firmware} />}
    </Shell>
  );
}
render(<App />, document.getElementById("app")!);
