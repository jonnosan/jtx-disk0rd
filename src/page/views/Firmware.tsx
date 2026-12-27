/** On, and off again, step by step. The same steps on a real unit and on a pretend one. What is done and allowed is flasher.ts; the order of writing, install/kordbot.ts. */
import { BugReport } from "jtx-panel-kit/view/Links";
import { Sending } from "jtx-panel-kit/app/Sending";
import { Steps } from "jtx-panel-kit/app/Steps";
import { called } from "../../device/protocol.js";
import { type Flasher, patch, usbHere, type Way } from "../flasher.js";
import { useModel, type Model } from "../model.js";
import { Out, reportOf, SOURCES, Untested } from "./bits.js";

export const MAKER_FILE = "https://islaelectronics.com/firmware/kordbot/kordbot-combo.bin", UPDATER = "https://islaelectronics.com/support/kordbot-firmware-updater";
const NAMES: Record<string, string> = { choose: "Is this for me?", risk: "What can go wrong", own: "Your own things", file: "The maker's file", find: "Update mode, and a backup", send: "Write", check: "Did it take?" };
const HOLDS = { maker: "the maker's firmware of 5 October 2026", ours: called(patch.version), near: "another version of disk0rd", other: "something else" };

export function Firmware({ m, f, demo, connect }: { m: Model; f: Flasher; demo: () => void; connect: () => void }) {
  useModel(m);
  const w = f.walk, at = w.at, job = f.job;
  // the notice above says why; nothing here may lead to a unit being unplugged meanwhile
  if (!f.demo && job.elsewhere) return <><h1>Firmware</h1><p id="wait">The steps come back when that tab has finished.</p></>;
  const tick = (id: string, text: string) => <label class="check"><input id={id} type="checkbox" checked={w.ticked(id)} disabled={f.busy} onChange={(e) => w.tick(id, e.currentTarget.checked)} /> {text}</label>;
  const way = (id: Way, title: string, text: string) => <label class="opt"><input type="radio" name="way" id={`way-${id}`} checked={f.way === id} disabled={f.busy} onChange={() => f.begin(id)} /> <b>{title}</b> <Untested of={id === "on" ? "install" : "back"} /><span>{text}</span></label>;
  // a real one is let go of before it is looked for in update mode, and so that what answers at the end is the one that was written; a job on it isn't cut off
  const find = async () => {
    if (!f.demo && m.link.holds) return m.say(`Not now: ${m.link.holds}. Wait until that has ended, or stop it first.`);
    if (!f.demo && m.mode !== "none") await m.disconnect();
    await f.find();
  };
  const step = {
    choose: () => <>
      {way("on", "Put disk0rd on", "Over the maker's firmware, or over an earlier disk0rd.")}
      {way("off", "Go back to the maker's firmware", "The same steps, with the maker's own file. Their own updater does it too, from the same update mode.")}
      <p>disk0rd is a small addition to the KordBot's own firmware. It keeps what the KordBot does, but for one thing: the maker's update files (<code>.upf</code>) on the SD card no longer work, updates go over USB instead. So a card can't rescue a KordBot whose firmware broke off either: that takes the button underneath and USB. It adds this page's live screen and keys, starting with SD cards that used to stop it, and sending and catching SysEx files.</p>
      <p><b>It also puts about 50 faults of the maker's firmware right</b>, among them notes that hang, wrong chords in many Diatonic scales, and a tempo and MIDI clock that are a little off. So some music sounds different afterwards; the Help tab says what. <Out to="https://github.com/jonnosan/jtx-disk0rd/blob/main/firmware/README.md#disk0rd-v10-against-islas-build">The whole list</Out>.</p>
      <ul><li>For a KordBot with the maker's KordBot+ firmware of <b>5 October 2026</b>. Any other version: first put that one on with <Out to={UPDATER}>the maker's own updater</Out>.</li>
        <li>You need: Chrome or Edge on a computer, the USB cable, a pin or paper clip. About ten minutes.</li>
        <li>On Windows, the update mode needs the WinUSB driver once; the maker's updater page explains it.</li></ul></>,
    risk: () => <>
      <p>If it is unplugged half way, the KordBot won't start until the job is done again. The update mode is built into its chip and stays reachable with the button underneath, whatever has gone wrong. This page never writes to the part of the memory it starts from first. <b>It is at your own risk.</b></p>
      {tick("risk", "I have read that.")}</>,
    own: () => <><p>Your sequences, chords and settings are on the SD card. Take it out, copy it to the computer, and leave it out for now.</p>{tick("own", "The card is out, and copied if there is anything on it that I want to keep.")}</>,
    file: () => <>
      {f.demo ? <><p>The pretend unit uses files of our own.</p><button class="main" id="fw-file" disabled={f.busy} onClick={() => void f.choose(null)}>Make the pretend files</button></>
        : <><p>We don't pass on the maker's work. <Out to={MAKER_FILE}>Download it from ISLA</Out> (<code>kordbot-combo.bin</code>, 1 MB), then choose it here. It is checked and changed on this computer; nothing is uploaded.</p>
          <label class={`btn ${f.files ? "" : "main"}`}>Choose kordbot-combo.bin<input id="maker" class="hide" type="file" accept=".bin" disabled={f.busy} onChange={(e) => { const t = e.currentTarget, x = t.files?.[0]; if (x) void f.choose(x); t.value = ""; }} /></label></>}
      {f.files && <p class="good">✓ The files are ready.</p>}</>,
    find: () => <>
      <ol><li>Unplug the KordBot.</li><li>Hold the small button in the hole underneath, plug it in, and let go. The screen stays dark: that is right.</li><li>{f.demo ? "Press the button here." : "Press the button here and choose \"STM32 BOOTLOADER\" in the browser's list. The page reads the whole memory twice. Then save it as a file, and keep that file."}</li></ol>
      <button id="fw-find" class={f.found ? "" : "main"} disabled={f.busy || !f.files || (!f.demo && !usbHere())} onClick={() => void find()}>{f.demo ? "Read the pretend KordBot" : "Find my KordBot and back it up"}</button>
      {f.reading !== null && <p role="status" id="fw-reading">{f.doing}: {Math.floor(f.reading * 100)}% <progress value={f.reading} max={1} /></p>}
      {f.found && <p id="fw-found">It holds: <b>{HOLDS[f.found]}</b>.{f.found === "near" ? " Or a job that broke off near its end. Either way, go on." : f.found === "other" ? " Either another version of the maker's, or a job that broke off. If it broke off, go on. If not, put the maker's version of 5 October on first, with their updater." : ""} {f.kept && !f.demo ? "The backup is saved." : ""}</p>}
      {f.found && !f.demo && <div class="row"><button id="fw-save" class={f.kept ? "" : "main"} disabled={f.busy} onClick={() => void f.save(`kordbot-backup-${new Date().toISOString().slice(0, 10)}.bin`)}>{f.kept ? "Save the backup again" : "Save the backup"}</button>
        {f.asked && <label class="check"><input id="fw-have" type="checkbox" checked={f.kept} onChange={(e) => f.have(e.currentTarget.checked)} /> I have the file; its size is 1,048,576 bytes</label>}</div>}</>,
    send: () => <>
      <p>Leave it plugged in until the page says so. It takes a few minutes.</p>
      {f.demo && job.state.is === "none" && <label class="check"><input id="fw-accident" type="checkbox" checked={f.accident} onChange={(e) => { f.accident = e.currentTarget.checked; f.tell(); }} /> Pull the pretend cable half way</label>}
      <Sending job={job} of={1000} ready={!f.busy && !!f.found && f.kept} label={f.way === "on" ? "Put disk0rd on" : "Write the maker's firmware"} send={() => void f.send()}
        none="First the old firmware is cleared, then the new one is written and read back. The start-up part comes last."
        running={(n) => `${f.doing ?? ""}: ${Math.floor(n / 10)}%. Leave it plugged in, this tab open and the computer awake.`}
        done="Written, read back, and right."
        stuck={<p>If its cable is in and it stays like this, unplug the KordBot, load this page again, and do the steps once more: that finishes it.</p>}
        failed={(x) => <div id="fw-failed"><p class="bad">{x.why}</p>{!x.written && !job.unhurt && <p><b>The writing that broke off before still has to be finished:</b> the KordBot won't start until it is.</p>}{x.written && <p>Its update mode is in the chip and can't be hurt by this. <Untested of="recover" /></p>}<button class="main" id="fw-again" onClick={() => f.again()}>Back to update mode</button></div>} /></>,
    check: () => f.way === "off"
      ? <p id="fw-back">Unplug the KordBot and plug it in again, without the button. It starts with the maker's firmware alone, and this page can't see it any more. Your card stays as it is.</p>
      : <><p>Unplug the KordBot and plug it in again, without the button. As it starts, the KordBot itself shows "{called(patch.version)}" in red under the maker's date: that is the sign that it took. Later you find it in Setup, About too. Put the card back, start it once more, and connect this page to it. A KordBot without disk0rd never answers.</p>
          <div class="row"><button id="fw-connect" class="main" onClick={() => (f.demo ? demo() : connect())}>{f.demo ? "Start the demo unit with disk0rd on it" : "Connect my KordBot"}</button></div>
          {m.mode === (f.demo ? "demo" : "unit") && m.linked && m.firmware && <p id="fw-answer" class="good" role="status">✓ Connected: {called(m.firmware.version)} is on it. Its screen is on the Panel tab.</p>}</>,
  }[at] ?? (() => null);
  return (
    <>
      <h1>Firmware</h1>
      <div class="row" role="group" aria-label="Which unit">
        <button aria-pressed={!f.demo} disabled={f.busy || !usbHere()} onClick={() => f.begin(f.way, false)}>My KordBot</button>
        <button id="fw-demo" aria-pressed={f.demo} disabled={f.busy} onClick={() => f.begin(f.way, true)}>Practise on a pretend one</button>
      </div>
      {!usbHere() && <p class="unknown" id="no-usb"><b>This browser can't write to a KordBot.</b> It takes Chrome or Edge on a computer. You can practise here.</p>}
      {!f.demo && job.broke && job.state.is === "none" && <p class="unknown" id="hurt-here"><b>Writing to a KordBot broke off on this computer, and hasn't been finished since.</b> Do these steps again: that finishes it, whichever of the two you choose.</p>}
      <Steps steps={w.steps.map((s) => ({ id: s.id, name: NAMES[s.id]!, note: s.id === "choose" ? (f.way === "on" ? "put disk0rd on" : "go back") : s.id === "file" ? "checked" : s.id === "find" ? "saved" : "done" }))} at={at} busy={f.busy} missing={w.missing(at)[0] ?? ""} go={(id) => f.go(id)} next={() => f.next()}>
        {step()}
        {f.said && <p id="fw-said" class={f.said.bad ? "bad" : "good"} role={f.said.bad ? "alert" : "status"}>{f.said.text}</p>}
      </Steps>
      <h2>Nothing happens?</h2>
      <table id="troubles"><thead><tr><th>What you see</th><th>Try</th></tr></thead><tbody>
        <tr><td>The browser's list is empty</td><td>The button wasn't down when the plug went in: unplug it and do it again. A cable that carries data, not only power. Another USB socket, better straight in the computer than on a hub. Nothing in its power socket, or it never goes off. Its MIDI leads out. On Windows, the WinUSB driver</td></tr>
        <tr><td>The KordBot stays dark after writing</td><td>Unplug it and plug it in without the button: it doesn't leave update mode by itself</td></tr>
        <tr><td>Still dark</td><td>The steps again from update mode, or the maker's updater: the update mode is always there</td></tr>
        <tr><td>Dark only with a card in, on the maker's firmware</td><td>Some cards stop the maker's start-up program. Take the card out. disk0rd cures that</td></tr>
        <tr><td>"This isn't the KordBot+ firmware …"</td><td>The maker may have a newer one out. disk0rd is made for the one of 5 October 2026 and must be renewed first</td></tr>
      </tbody></table>
      <p>Something else, or none of it helps? <BugReport about={() => reportOf(m)} />, with what the page said and what the KordBot shows. What disk0rd adds is all in <Out to={SOURCES.firmware}>the firmware's source</Out>.</p>
    </>
  );
}
