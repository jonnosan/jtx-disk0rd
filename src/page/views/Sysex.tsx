import { saveFile as download } from "jtx-panel-kit/files/save";
import { useEffect, useState } from "preact/hooks";
import { called, CAN, goodName, PORT } from "../../device/protocol.js";
import { useModel, type Model } from "../model.js";
type Ports = 1 | 2 | 3;
/** A computer's file name as one for the card. */
export const cardName = (n: string) => {
  const dot = n.lastIndexOf("."), end = dot > 0 ? n.slice(dot, dot + 5) : "", start = (dot > 0 ? n.slice(0, dot) : n).normalize("NFD").replace(/[^ !#-)+,\-0-9;=@-[\]-{}~]/g, "").replace(/^[ .]+|[ .]+$/g, "");
  return (start.slice(0, 40 - end.length).trimEnd() || "FILE") + end;
};
export function Sysex({ m }: { m: Model }) {
  useModel(m);
  const [name, setName] = useState(""), [ports, setPorts] = useState<Ports>(PORT.din), [said, say] = useState("");
  const busy = !!m.session?.status.busy, can = m.linked && !!m.firmware && (m.firmware.can & CAN.librarian) !== 0, files = m.hasFiles;
  useEffect(() => { if (files && !m.listed && !busy) void m.list(); }, [files]);
  const copy = async (n: string) => { const d = await m.fetch(n); if (d) { download(n, d); say(`Copied ${n} to your downloads, ${d.length.toLocaleString("en")} bytes.`); } };
  const add = async (list: FileList | null) => {
    const all = Array.from(list ?? []);
    for (const [i, f] of all.entries()) {
      const n = cardName(f.name);
      if (!(await m.store(n, new Uint8Array(await f.arrayBuffer())))) return say(all.length > 1 ? `${i} of ${all.length} files are on the card. It stopped at ${n}.` : "");
      if (m.stopped && i + 1 < all.length) return say(`Cancelled: ${i + 1} of ${all.length} files are on the card.`);
      say(all.length > 1 ? `${i + 1} of ${all.length} files are on the card.` : `${n} is on the card.`);
    }
  };
  return (
    <>
      <h2>SysEx files on its card</h2>
      <p>Sound banks and settings of your other devices, as SysEx files in the folder <code>SYX</code> of the KordBot's card. The KordBot can send them to a device, or catch a dump from one, without the computer in between.{files ? " It can do so without any computer too: f4, MIDI Tools, then f2." : ""}</p>
      <label class="pick">Send and catch through<select value={ports} onChange={(e) => setPorts(Number(e.currentTarget.value) as Ports)}><option value={PORT.din}>the MIDI sockets</option><option value={PORT.usb}>USB</option><option value={PORT.both}>both</option></select></label>
      <p class="muted"><b>Don't send firmware updates:</b> only those of the Alesis SR-18 and the KordBot's own are recognised and refused.</p>
      {files ? <>
        {m.files === null ? <p>{busy ? "Reading the card …" : "The card hasn't been read yet."}</p> : m.files.length === 0 ? <p>There are no files{m.partly ? " that could be read" : " yet"}. Catch a dump, or copy a file onto the card.</p> : (
          <div class="scroll"><table id="sx-files"><thead><tr><th>File</th><th>Bytes</th><th></th></tr></thead><tbody>{m.files.map((f) => (
            <tr key={f.name}><td>{f.name}</td><td>{f.size.toLocaleString("en")}</td><td>{goodName(f.name)
              ? <span class="row tight"><button class="small" disabled={busy} aria-label={`Send ${f.name}`} onClick={() => void m.library({ op: "send", name: f.name, ports })}>Send</button><button class="small" disabled={busy} aria-label={`Copy ${f.name} to the computer`} onClick={() => void copy(f.name)}>Copy to the computer</button></span>
              : <span class="muted">Rename it on a computer: at most 40 plain letters, digits and signs</span>}</td></tr>))}</tbody></table></div>)}
        {m.partly && m.files !== null && <p class="bad" id="sx-partly">This list isn't complete{busy ? " yet" : ": press \"Read the card again\""}.</p>}
        <div class="row">
          <button id="sx-catch" class="main" disabled={busy} onClick={() => void m.library({ op: "catch", ports, quiet: 20 })}>Catch a dump</button>
          <label class={`btn ${busy ? "off" : ""}`}>Copy a file onto the card<input class="hide" id="sx-add" type="file" accept=".syx,.SYX" multiple disabled={busy} onChange={(e) => { const t = e.currentTarget; void add(t.files).finally(() => (t.value = "")); }} /></label>
          <button id="sx-list" disabled={busy} onClick={() => void m.list()}>Read the card again</button>
          <button disabled={!busy || !m.linked} onClick={() => m.cancel()}>Cancel</button>
        </div>
        <p class="muted">To catch: press the button, then start the dump on the other device. It ends two seconds after the last message. Files on the card are never written over; the most for one file is 100 KB.</p>
      </> : <>
        {can && <p class="unknown" id="sx-old"><b>This KordBot has {called(m.firmware!.version)}. The newest version lists the files on the card and copies them to and from the computer:</b> see the Firmware tab.{m.firmware!.version < 8 ? " This one also loses bytes of long messages that a Mac sends over USB while it catches, and says nothing of it." : ""}</p>}
        <div class="row"><input id="sx-name" aria-label="File name" placeholder="BANK1.SYX" value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} /><button id="sx-send" class="main" disabled={!can || busy || !goodName(name)} onClick={() => void m.library({ op: "send", name, ports })}>Send it</button>
          <button id="sx-catch" disabled={!can || busy} onClick={() => void m.library({ op: "catch", ports, quiet: 20 })}>Catch a dump</button><button disabled={!busy || !m.linked} onClick={() => m.cancel()}>Cancel</button></div>
      </>}
      {m.progress && <p role="status">{Math.floor((100 * m.progress.done) / m.progress.of)}% <progress value={m.progress.done} max={m.progress.of} /></p>}
      <p role="status" id="sx-said">{said}</p>
      {m.unsaved && <div class="unknown"><p><b>The dump it caught isn't on the card yet.</b> It is still in the KordBot's memory. Save it from here, with another card in if need be, before you open MIDI Tools, a chord set or a file on the KordBot: they use the same memory, and switching it off loses it too. Until it is saved or forgotten, nothing else can be sent, caught or copied.</p>
        <div class="row"><button id="sx-save" class="main" disabled={!can || busy} onClick={() => void m.library({ op: "save" })}>Save it again</button><button id="sx-forget" disabled={!can || busy} onClick={() => void m.library({ op: "forget" })}>Forget it</button></div></div>}
      {!can && <p class="unknown">Connect a KordBot with disk0rd on it, or start the demo unit.</p>}
      {m.mode === "demo" && <p class="muted">The demo unit has a pretend card. What it sends goes nowhere, and what it catches is made up.</p>}
    </>
  );
}
