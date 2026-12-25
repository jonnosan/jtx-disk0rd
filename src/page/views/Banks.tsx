import { useState } from "preact/hooks";
import { write, type Layout } from "../../device/kbs.js";
import { download, EXAMPLES, fault } from "../layout.js";
import type { Model } from "../model.js";

export function Banks({ m, layout, change, install }: { m: Model; layout: Layout; change: (l: Layout) => void; install: () => void }) {
  const [said, say] = useState("");
  const edit = (fn: (l: Layout) => void) => { const l = structuredClone(layout); fn(l); l.favourites = l.favourites.filter(([b, k]) => l.banks[b]?.knobs[k]); change(l); say(""); };
  const bad = fault(layout);
  const open = async (f: File | undefined) => {
    if (!f) return;
    try { const l: unknown = JSON.parse(await f.text()), no = fault(l); if (no) return say(`${f.name}: ${no}`); change(l as Layout); say(`Opened ${f.name}.`); } catch { say(`${f.name} isn't a knob bank file.`); }
  };
  return (
    <>
      <h2>Knob banks</h2>
      <p>Four named knobs to a bank, up to six banks. The names stand on the KordBot's own screen above knobs E5 to E8; <b>&lt;</b> and <b>&gt;</b> flip the banks, or hold SHIFT and press M1 to M6.</p>
      <div class="scroll"><table class="banks">
        <thead><tr><th>Bank</th><th>Channel</th>{[5, 6, 7, 8].map((n) => <th key={n}>E{n}: name, CC</th>)}<th></th></tr></thead>
        <tbody>{layout.banks.map((b, i) => (
          <tr key={i}>
            <td><input aria-label={`Bank ${i + 1} name`} maxLength={11} value={b.name} onInput={(e) => { const v = e.currentTarget.value; edit((l) => { l.banks[i]!.name = v; }); }} /></td>
            <td><input class="n" type="number" min={1} max={16} aria-label={`Bank ${i + 1} channel`} value={b.channel} onInput={(e) => { const v = e.currentTarget.valueAsNumber; edit((l) => { l.banks[i]!.channel = v; }); }} /></td>
            {[0, 1, 2, 3].map((k) => { const q = b.knobs[k]; return (
              <td key={k}>{q ? <>
                <input aria-label={`Bank ${i + 1}, E${k + 5} name`} maxLength={11} value={q.label} onInput={(e) => { const v = e.currentTarget.value; edit((l) => { l.banks[i]!.knobs[k]!.label = v; }); }} />
                <input class="n" type="number" min={0} max={119} aria-label={`Bank ${i + 1}, E${k + 5} CC`} value={q.cc} onInput={(e) => { const v = e.currentTarget.valueAsNumber; edit((l) => { l.banks[i]!.knobs[k]!.cc = v; }); }} />
              </> : k === b.knobs.length ? <button class="small" onClick={() => edit((l) => { l.banks[i]!.knobs.push({ label: `KNOB ${k + 5}`, cc: 20 + k }); })}>Add knob E{k + 5}</button> : <span class="muted">not used</span>}</td>); })}
            <td><button class="small" disabled={layout.banks.length < 2} aria-label={`Remove bank ${i + 1}`} onClick={() => edit((l) => { l.banks.splice(i, 1); l.favourites = l.favourites.filter(([x]) => x !== i).map(([x, k]) => [x > i ? x - 1 : x, k]); })}>Remove</button></td>
          </tr>))}</tbody>
      </table></div>
      {bad && <p class="bad" role="alert">{bad}</p>}
      <div class="row">
        <button disabled={layout.banks.length > 5} onClick={() => edit((l) => { l.banks.push({ name: `BANK ${l.banks.length + 1}`, channel: 1, knobs: [{ label: "KNOB 5", cc: 20 }, { label: "KNOB 6", cc: 21 }, { label: "KNOB 7", cc: 22 }, { label: "KNOB 8", cc: 23 }] }); })}>Add a bank</button>
        {EXAMPLES.map((x) => <button key={x.name} onClick={() => { change(structuredClone(x.layout)); say(`${x.name}: loaded into the table.`); }}>Example: {x.name}</button>)}
      </div>
      <h2>The mixer page (F3)</h2>
      <p>Seven more knobs, E2 to E8, for the ones you want whatever the bank.</p>
      <div class="row">{[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <label class="pick" key={i}>E{i + 2}
          <select value={layout.favourites[i] ? layout.favourites[i]!.join() : ""} disabled={i > layout.favourites.length} onChange={(e) => { const v = e.currentTarget.value; edit((l) => { if (v) l.favourites[i] = v.split(",").map(Number) as [number, number]; else l.favourites.splice(i, 1); }); }}>
            <option value="">(none)</option>
            {layout.banks.flatMap((b, x) => b.knobs.map((q, k) => <option key={`${x},${k}`} value={`${x},${k}`}>{x + 1}: {q.label}</option>))}
          </select></label>))}</div>
      <h2>Onto the KordBot</h2>
      <div class="ways">
        <div class="way"><h3>As a file on its card</h3>
          <p>Works with the maker's firmware too. Put the file in the card's <code>sequences</code> folder, then on the KordBot: F2, Load/Save Seq, Load Sequence. Your present sequence is replaced, so save it first.</p>
          <button class="main" id="kbs" disabled={!!bad} onClick={() => { download("KNOBS.kbs", write(layout)); say("Saved KNOBS.kbs to your downloads."); }}>Save the KordBot file</button></div>
        <div class="way"><h3>Built into the firmware <span class="tag">untested on a unit through this page</span></h3>
          <p>The KordBot then starts with these banks by itself, with no card in it.</p>
          <button disabled={!!bad} onClick={install}>Go to Firmware</button></div>
        <div class="way"><h3>On the demo unit</h3><button id="demo-banks" disabled={!!bad} onClick={() => m.startDemo(layout.banks)}>{m.mode === "unit" ? "Disconnect, and try them on the demo unit" : "Try them on the demo unit"}</button></div>
      </div>
      <h2>Keep them</h2>
      <p class="muted">The table stays in this browser. A file can go anywhere.</p>
      <div class="row"><button disabled={!!bad} onClick={() => { download("knob-banks.json", JSON.stringify(layout, null, 1)); say("Saved knob-banks.json to your downloads."); }}>Save the table</button>
        <label class="filepick">Open a table<input type="file" accept=".json" onChange={(e) => { const t = e.currentTarget; void open(t.files?.[0]).then(() => (t.value = "")); }} /></label></div>
      <p role="status">{said}</p>
    </>
  );
}
