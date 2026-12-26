/** On, and off again. The same steps on a real unit and on a pretend one. */
import { useRef, useState } from "preact/hooks";
import { KeepAwake } from "jtx-panel-kit/src/core/guards.js";
import patchFile from "../../../firmware/patch.json" with { type: "json" };
import type { Layout } from "../../device/kbs.js";
import { called } from "../../device/protocol.js";
import { apply, sha256, type Patch } from "../../device/patch.js";
import { FakeChip } from "../../install/fakechip.js";
import { APP, backup, install, whatIs, type Step } from "../../install/kordbot.js";
import { open, usbSupport, type Opened } from "../../install/webusb.js";
import { download, toPanel } from "../layout.js";
import { useModel, type Model } from "../model.js";
import { BugReport, FirmwareSource } from "./Links.js";

const patch = patchFile as unknown as Patch;
export const MAKER_FILE = "https://islaelectronics.com/firmware/kordbot/kordbot-combo.bin", UPDATER = "https://islaelectronics.com/support/kordbot-firmware-updater";
interface Files { maker: Uint8Array; ours: Uint8Array; edits: (readonly [number, number])[] }
/** Files of our own for the pretend unit: nothing of the maker's. */
const pretend = (): Files => {
  let s = 7; const maker = Uint8Array.from({ length: 200_000 }, () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 24);
  const ours = new Uint8Array(210_000).fill(0xff); ours.set(maker); ours.set([1, 32, 0, 191], 0x54d6); ours.fill(0x42, 205_000);
  return { maker, ours, edits: [[0x54d6, 4]] };
};
const WORDS: Record<Step, string> = { backup: "Reading your KordBot, twice", check: "Checking its start-up part", erase: "Clearing the old firmware", write: "Writing", verify: "Reading it back", loader: "The start-up part, last" };
const kind = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** its own function: the kit's guard for SysEx jobs adds and removes another */
const stay = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
type Picker = (o: { suggestedName: string }) => Promise<{ createWritable(): Promise<{ write(d: Uint8Array): Promise<void>; close(): Promise<void> }> }>;

export function Firmware({ m, layout }: { m: Model; layout: Layout }) {
  const [demo, setDemo] = useState(!usbSupport()), [files, setFiles] = useState<Files | null>(null);
  const [found, setFound] = useState<string | null>(null), [kept, setKept] = useState(false), [risk, setRisk] = useState(false);
  const [at, setAt] = useState<{ words: string; part: number } | null>(null), [said, say] = useState<{ text: string; bad: boolean } | null>(null), [did, setDid] = useState<"on" | "off" | null>(null);
  useModel(m);
  const [tried, setTried] = useState(false), [accident, setAccident] = useState(false);
  const unit = useRef<Opened | null>(null), fake = useRef<FakeChip | null>(null);
  const running = useRef(false), saved = useRef<Uint8Array | null>(null), [asked, ask] = useState(false);
  const forget = () => { void unit.current?.close(); unit.current = null; setFound(null); setKept(false); ask(false); saved.current = null; };
  const mode = (d: boolean) => { if (running.current) return; forget(); fake.current = null; setDemo(d); setFiles(null); setDid(null); say(null); };
  /** A long job: the screen awake, a warning before the tab closes. */
  const job = async (fn: () => Promise<void>) => {
    if (running.current) return; // from the click on, not from the first progress
    running.current = true; setAt({ words: "Starting", part: 0 }); setDid(null); setTried(false); say(null);
    const awake = new KeepAwake(), title = document.title; addEventListener("beforeunload", stay); void awake.start(); document.title = "Busy: leave the KordBot plugged in";
    try { await fn(); } catch (e) { say({ text: kind(e), bad: true }); forget(); } finally { removeEventListener("beforeunload", stay); awake.stop(); document.title = title; setAt(null); running.current = false; }
  };
  const tell = (s: Step, d: number, of: number) => setAt({ words: WORDS[s], part: d / of });
  const choose = async (f: File | undefined) => {
    if (!f) return;
    setAt({ words: "Checking the file", part: 0 });
    try { const maker = new Uint8Array(await f.arrayBuffer()), ours = await apply(patch, maker); setFiles({ maker, ours, edits: patch.edits.map(([at, h]) => [at as number, (h as string).length / 2] as const) }); say({ text: "That is the right file. Our version was made from it and checked, on this computer.", bad: false }); }
    catch (e) { setFiles(null); say({ text: `${kind(e)} The page needs the file of 5 October 2026 exactly.`, bad: true }); }
    setAt(null);
  };
  const find = () => job(async () => {
    forget(); // another unit may be there now: the last one's backup says nothing about it
    if (demo) {
      fake.current ??= new FakeChip(files!.maker);
      fake.current.left = Infinity;
      unit.current = { chip: fake.current.dfu(() => new Promise((r) => setTimeout(r, 1))), sectors: fake.current.sectors, close: async () => undefined };
    } else unit.current = await open();
    const all = await backup(unit.current.chip, tell);
    const what = whatIs(all, files!.maker, files!.ours, files!.edits);
    setFound(what);
    if (demo) setKept(true); else saved.current = all;
  });
  /** Writing is allowed once the backup is really in a file: the browser says so, or else the owner does. */
  const save = async () => {
    const d = saved.current, name = `kordbot-backup-${new Date().toISOString().slice(0, 10)}.bin`, pick = (window as unknown as { showSaveFilePicker?: Picker }).showSaveFilePicker;
    if (!d) return;
    if (!pick) { download(name, d); return ask(true); }
    let file;
    try { file = await pick.call(window, { suggestedName: name }); } catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; }
    try { const w = await file!.createWritable(); await w.write(d); await w.close(); if (saved.current === d) setKept(true); }
    catch { if (saved.current !== d) return; download(name, d); say({ text: "The browser couldn't save it that way, so it was sent to your downloads instead. Look there, then tick the box.", bad: true }); ask(true); }
  };
  const put = (on: boolean) => job(async () => {
    const f = files!, image = !on ? f.maker : f.ours;
    if (demo && accident) { fake.current!.left = 120; setAccident(false); }
    await install(unit.current!.chip, unit.current!.sectors, image, await sha256(image), [f.maker.slice(0, APP), f.ours.slice(0, APP)], tell);
    setDid(on ? "on" : "off"); forget();
    say({ text: "Written, read back, and right.", bad: false });
  });
  const busy = !!at;
  return (
    <>
      <h2>Firmware</h2>
      <p>disk0rd is a small addition to the KordBot's own firmware. It keeps what the KordBot does, but for one thing: the maker's update files (<code>.upf</code>) on the SD card no longer work, updates go over USB instead. It adds this page's live screen and keys, starting with SD cards that used to stop it, and sending and catching SysEx files.</p>
      <p><b>It also puts about 50 faults of the maker's firmware right</b>, among them notes that hang, wrong chords in many Diatonic scales, and a tempo and MIDI clock that are a little off. So some music sounds different afterwards; the Help tab says what. <a href="https://github.com/jonnosan/jtx-disk0rd/blob/main/firmware/README.md#disk0rd-v10-against-islas-build" target="_blank" rel="noreferrer">The whole list</a>.</p>
      <div class="row" role="group" aria-label="Which unit">
        <button aria-pressed={!demo} disabled={busy || !usbSupport()} onClick={() => mode(false)}>My KordBot</button>
        <button id="fw-demo" aria-pressed={demo} disabled={busy} onClick={() => mode(true)}>Practise on a pretend one</button>
      </div>
      {!usbSupport() && <p class="unknown"><b>This browser can't write to a KordBot.</b> It takes Chrome or Edge on a computer. You can practise here.</p>}
      <h3>1. Is this for me?</h3>
      <ul><li>A KordBot with the maker's KordBot+ firmware of <b>5 October 2026</b>. Any other version: first put that one on with <a href={UPDATER} rel="noopener">the maker's own updater</a>.</li>
        <li>You need: Chrome or Edge on a computer, the USB cable, a pin or paper clip. About ten minutes.</li>
        <li>On Windows, the update mode needs the WinUSB driver once; the maker's updater page explains it.</li></ul>
      <h3>2. What can go wrong</h3>
      <p>If it is unplugged half way, the KordBot won't start until the job is done again. The update mode is built into its chip and stays reachable with the button underneath, whatever has gone wrong. This page never writes to the part of the memory it starts from first. <b>This page has put disk0rd on one real KordBot, ours, and taken it off again. It is at your own risk.</b> What disk0rd adds can be read and built by yourself: <FirmwareSource>the source</FirmwareSource>.</p>
      <label class="check"><input id="risk" type="checkbox" checked={risk} onChange={(e) => setRisk(e.currentTarget.checked)} /> I have read that.</label>
      <h3>3. Your own things</h3>
      <p>Your sequences, chords and settings are on the SD card. Take it out, copy it to the computer, and leave it out for now.</p>
      <h3>4. The maker's file</h3>
      {demo ? <><p>The pretend unit uses files of our own.</p><button id="fw-file" disabled={busy} onClick={() => { setFiles(pretend()); say({ text: "Pretend files made.", bad: false }); }}>Make the pretend files</button></>
        : <><p>We don't pass on the maker's work. <a href={MAKER_FILE} rel="noopener">Download it from ISLA</a> (<code>kordbot-combo.bin</code>, 1 MB), then choose it here. It is checked and changed on this computer; nothing is uploaded.</p>
          <label class="filepick">Choose kordbot-combo.bin<input id="maker" type="file" accept=".bin" disabled={busy} onChange={(e) => { const t = e.currentTarget; void choose(t.files?.[0]).then(() => (t.value = "")); }} /></label></>}
      {files && <p class="ok">The files are ready.</p>}
      <h3>5. Update mode, and a backup</h3>
      <ol><li>Unplug the KordBot.</li><li>Hold the small button in the hole underneath, plug it in, and let go. The screen stays dark: that is right.</li><li>{demo ? "Press the button here." : "Press the button here and choose \"STM32 BOOTLOADER\" in the browser's list. The page reads the whole memory twice. Then save it as a file, and keep that file."}</li></ol>
      <button id="fw-find" class="main" disabled={busy || !files || !risk} onClick={() => { if (!demo && m.mode === "unit") void m.disconnect(); void find(); }}>{demo ? "Read the pretend KordBot" : "Find my KordBot and back it up"}</button>
      {found && <p id="fw-found">It holds: <b>{{ maker: "the maker's firmware of 5 October 2026", ours: called(patch.version), near: "another version of disk0rd", other: "something else" }[found]}</b>.{found === "near" ? " Or a job that broke off near its end. Either way, go on: save the backup, then step 6." : found === "other" ? " Either another version of the maker's, or a job that broke off. If it broke off, go on. If not, put the maker's version of 5 October on first, with their updater." : ""} {kept && !demo ? "The backup is saved." : ""}</p>}
      {found && !demo && <div class="row"><button id="fw-save" class={kept ? "" : "main"} disabled={busy} onClick={() => void save()}>{kept ? "Save the backup again" : "Save the backup"}</button>{asked && <label class="check"><input id="fw-have" type="checkbox" checked={kept} onChange={(e) => setKept(e.currentTarget.checked)} /> I have the file; its size is 1,048,576 bytes</label>}</div>}
      <h3>6. Write</h3>
      <p>Leave it plugged in until the page says so. It takes a few minutes. If it breaks off, do step 5 again and then this one: that finishes the job.</p>
      {demo && <label class="check"><input id="fw-accident" type="checkbox" checked={accident} onChange={(e) => setAccident(e.currentTarget.checked)} /> Pull the pretend cable half way</label>}
      <div class="row"><button id="fw-on" class="main" disabled={busy || !files || !kept} onClick={() => void put(true)}>Put disk0rd on</button><button id="fw-off" disabled={busy || !files || !kept} onClick={() => void put(false)}>Go back to the maker's firmware</button></div>
      {at && <p role="status" id="fw-progress">{at.words}: {Math.floor(at.part * 100)}% <progress value={at.part} max={1} /> <b>Leave it plugged in, this tab in front and the computer awake.</b></p>}
      {said && <p id="fw-said" class={said.bad ? "bad" : "ok"} role={said.bad ? "alert" : "status"}>{said.text}</p>}
      <h3>7. Did it take?</h3>
      <p>Unplug the KordBot and plug it in again, without the button. {did === "off" ? "It starts with the maker's firmware alone, and this page can't see it any more." : did === null ? "What it should do then appears here once step 6 has gone well." : `As it starts, the KordBot itself shows "${called(patch.version)}" in red under the maker's date: that is the sign that it took. Later you find it in Setup, About too. Put the card back, start it once more, and connect this page to it: the page then shows its screen, and "${called(patch.version)}" at the top. A KordBot without disk0rd never answers.`}</p>
      {did === "on" && <button id="fw-connect" onClick={() => { setTried(true); toPanel(); if (demo) m.startDemo(layout.banks); else void m.connect(); }}>{demo ? "Start the demo unit with disk0rd on it" : "Connect my KordBot"}</button>}
      {did === "on" && tried && <p id="fw-answer" class={m.linked ? "ok" : ""} role="status">{m.linked && m.firmware ? `Connected: ${called(m.firmware.version)} is on it.` : m.message || (m.ports && m.ports.link !== "open" ? "Choose the KordBot's ports at the top of the page." : m.session?.status.phase === "silent" ? "It does not answer yet. The top of the page says what to try." : "Asking …")} <button class="link" onClick={toPanel}>Show the panel at the top</button></p>}
      <p class="muted">Going back: your card stays as it is. The maker's own updater also takes it back, from the same update mode.</p>
      <h2>Nothing happens?</h2>
      <div class="scroll"><table><thead><tr><th>What you see</th><th>Try</th></tr></thead><tbody>
        <tr><td>The browser's list is empty</td><td>The button wasn't down when the plug went in: step 5 again. A cable that carries data, not only power. Straight into the computer, not a hub. On Windows, the WinUSB driver</td></tr>
        <tr><td>The KordBot stays dark after step 6</td><td>Unplug it and plug it in without the button: it doesn't leave update mode by itself</td></tr>
        <tr><td>Still dark</td><td>Steps 5 and 6 again, or the maker's updater: the update mode is always there</td></tr>
        <tr><td>Dark only with a card in, on the maker's firmware</td><td>Some cards stop the maker's start-up program. Take the card out. disk0rd cures that</td></tr>
        <tr><td>"It isn't the right file"</td><td>The maker may have a newer one out. disk0rd is made for the one of 5 October 2026 and must be renewed first</td></tr>
      </tbody></table></div>
      <p>Something else, or none of it helps? <BugReport m={m}>Report a bug</BugReport>, with what the page said and what the KordBot shows.</p>
    </>
  );
}
