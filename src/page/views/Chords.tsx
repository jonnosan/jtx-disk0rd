/** Twelve chords to a bank, as a file for the card's /banks folder. Works with the maker's firmware too. */
import { saveFile as download } from "jtx-panel-kit/files/save";
import { useEffect, useRef, useState } from "preact/hooks";
import { BankError, NOTES, noteName, padFault, readBank, readNotes, SHAPES, writeBank, type Pad } from "../../device/kmb.js";

const KEY = "disk0rd-chords", ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const empty = (): Pad[] => Array.from({ length: 12 }, () => ({ kind: "empty" }) as Pad);
/** The KordBot plays its pads this many octaves above what a bank file says, unless its owner changed it (manual: Octaves; heard on a unit). The page shows what is heard. */
const MEMPADS_OCTAVE = 2;
/** A chord as a pad, `up` semitones lower in the file than it is heard; or why not. Never a chord with notes missing. */
export const chord = (root: number, shape: string, octave: number, up: number): Extract<Pad, { kind: "notes" }> | string => {
  const notes = SHAPES[shape]!.map((n) => 12 * (octave + 1) + root + n - up);
  return notes.some((n) => n < 0) ? "That is too low for the pads." : notes.some((n) => n > 127) ? "That is too high for the pads." : { kind: "notes", name: `${ROOTS[root]}${shape === "Maj" ? "" : shape}`.slice(0, 11), shift: 0, notes };
};
/** As the unit does with a note outside the MIDI range: by octaves until it fits. */
export const fold = (n: number) => { while (n > 127) n -= 12; while (n < 0) n += 12; return n; };
/** ours, in C: the seven of the scale, then five to lead on with */
const EXAMPLE = ([[0, "Maj7"], [2, "m7"], [4, "m7"], [5, "Maj7"], [7, "7"], [9, "m7"], [11, "m7b5"], [0, "6/9"], [2, "7"], [5, "m6"], [7, "7sus4"], [9, "7"]] as [number, string][]);
const example = (up: number) => EXAMPLE.map(([r, q]): Pad => { const c = chord(r, q, 4, up); return typeof c === "string" ? { kind: "empty" } : c; });
interface Kept { pads: Pad[]; name: string; octave: number }
/** Everything on this tab, unfinished pads included, stays in this browser. */
const load = (): Kept => {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
    if (k && Array.isArray(k.pads) && k.pads.length === 12 && k.pads.every((q) => q && (q.kind === "empty" || (typeof q.name === "string" && Number.isInteger(q.shift) && (q.kind === "notes" ? Array.isArray(q.notes) : q.kind === "other" && Array.isArray(q.data))))) && typeof k.name === "string" && Number.isInteger(k.octave) && Math.abs(k.octave) <= 4) return k;
  } catch { /* the example, then */ }
  return { pads: example(12 * MEMPADS_OCTAVE), name: "C SEVENTHS", octave: MEMPADS_OCTAVE };
};

/** A soft tone from the browser itself, to hear a chord by. */
class Ear {
  private ctx: AudioContext | null = null;
  private last: GainNode | null = null;
  play(notes: number[]) {
    const c = (this.ctx ??= new AudioContext()), t = c.currentTime, out = c.createGain();
    void c.resume(); this.stop(); this.last = out;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.5 / Math.max(3, notes.length), t + 0.02); out.gain.exponentialRampToValueAtTime(0.0005, t + 1.8); out.connect(c.destination);
    for (const n of notes) { const o = c.createOscillator(); o.type = "triangle"; o.frequency.value = 440 * 2 ** ((n - 69) / 12); o.connect(out); o.start(t); o.stop(t + 1.9); }
  }
  stop() { const c = this.ctx, g = this.last; if (c && g) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.02); } this.last = null; }
}

/** One pad's notes as text: it stays as typed, also when it can't be read, and then the bank can't be saved. */
function Notes({ pad, i, up, change, wrong }: { pad: Extract<Pad, { kind: "notes" }>; i: number; up: number; change: (notes: number[]) => void; wrong: (why: string) => void }) {
  const shown = pad.notes.map((n) => noteName(fold(n + up + pad.shift))).join(" "), [text, setText] = useState(shown), [bad, setBad] = useState(""), typed = useRef(shown);
  const say = (w: string) => { setBad(w); wrong(w); };
  useEffect(() => { if (shown !== typed.current) { typed.current = shown; setText(shown); say(""); } }, [shown]);
  return (
    <>
      <input class="wide" aria-label={`Pad M${i + 1} notes`} aria-invalid={!!bad} value={text} onBlur={() => !bad && setText(shown)} onInput={(e) => {
        const t = e.currentTarget.value; setText(t);
        try {
          const n = readNotes(t).map((x) => x - up - pad.shift);
          if (n.length > NOTES) throw new BankError(`At most ${NOTES} notes.`);
          if (n.some((x) => x < 0)) throw new BankError(`Nothing below ${noteName(Math.max(0, up + pad.shift))} on the pads.`);
          if (n.some((x) => x > 127)) throw new BankError("Too high for the pads.");
          typed.current = n.map((x) => noteName(fold(x + up + pad.shift))).join(" "); say(""); change(n);
        } catch (x) { say((x as Error).message); }
      }} />
      {bad && <span class="bad small-note" role="alert">{bad}</span>}
    </>);
}

export function Chords() {
  const [now, setNow] = useState<Kept>(load), [said, say] = useState(""), [wrong, setWrong] = useState<Record<number, string>>({}), [before, setBefore] = useState<Kept | null>(null), [fresh, setFresh] = useState(0), [padFresh, setPadFresh] = useState<Record<number, number>>({}), ear = useRef(new Ear());
  const { pads, name, octave } = now, up = 12 * octave, hear = (p: Pad) => p.kind === "notes" && ear.current.play(p.notes.map((n) => fold(n + up + p.shift)));
  useEffect(() => () => ear.current.stop(), []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* not kept */ } }, [now]);
  const keep = (k: Partial<Kept>) => setNow((o) => ({ ...o, ...k }));
  const set = (i: number, p: Pad) => { setNow((o) => ({ ...o, pads: o.pads.map((q, k) => (k === i ? p : q)) })); say(""); };
  /** all twelve at once: what was there can be had back */
  const all = (p: Pad[], n: string, words: string) => { setBefore(now); setWrong({}); setFresh((f) => f + 1); keep({ pads: p, name: n }); say(words); };
  const faults = pads.map(padFault), first = faults.findIndex(Boolean), typo = Object.entries(wrong).find(([, w]) => w), file = name.trim(), nameBad = !/^[A-Za-z0-9 _+#()-]{1,16}$/.test(file);
  const open = async (f: File | undefined) => {
    if (!f) return;
    try { all(readBank(new Uint8Array(await f.arrayBuffer())), f.name.replace(/\.kmb$/i, "").replace(/[^A-Za-z0-9 _+#()-]/g, "").slice(0, 16) || "MY CHORDS", `Opened ${f.name}.`); } catch (e) { say(`${f.name}: ${(e as Error).message}`); }
  };
  return (
    <>
      <h2>Chord banks</h2>
      <p>Twelve chords for the pads M1 to M12, as a bank file for the KordBot. This works with the maker's firmware too.</p>
      <div class="scroll"><table class="chords">
        <thead><tr><th>Pad</th><th>Name</th><th>Notes</th><th>Make it a chord</th><th></th></tr></thead>
        <tbody>{pads.map((p, i) => (
          <tr key={i}>
            <td>M{i + 1}</td>
            {p.kind === "other" ? <><td>{p.name}</td><td colSpan={2} class="muted">Made on the KordBot from its own shapes: kept as it is</td></>
              : <><td>{p.kind === "notes" && <input aria-label={`Pad M${i + 1} name`} maxLength={11} value={p.name} onInput={(e) => { const v = e.currentTarget.value; set(i, { ...p, name: v }); }} />}</td>
                <td>{p.kind === "notes" ? <Notes key={`${i}.${fresh}.${padFresh[i] ?? 0}`} pad={p} i={i} up={up} wrong={(w) => setWrong((o) => ({ ...o, [i]: w }))} change={(notes) => set(i, { ...p, notes })} /> : <span class="muted">empty</span>}</td>
                <td><Pick i={i} up={up} put={(q) => { if (typeof q === "string") return say(`Pad M${i + 1}: ${q} Nothing was changed.`); setWrong((o) => ({ ...o, [i]: "" })); setPadFresh((o) => ({ ...o, [i]: (o[i] ?? 0) + 1 })); set(i, q); hear(q); }} /></td></>}
            <td><span class="row tight"><button class="small" disabled={p.kind !== "notes" || !p.notes.length} aria-label={`Hear M${i + 1}`} onClick={() => hear(p)}>Hear it</button>
              <button class="small" disabled={p.kind === "empty"} aria-label={`Clear M${i + 1}`} onClick={() => { setWrong((o) => ({ ...o, [i]: "" })); set(i, { kind: "empty" }); }}>Clear</button></span></td>
          </tr>))}</tbody></table></div>
      <p>The notes here are the ones you hear. The KordBot plays its pads two octaves above what is in the file, unless you changed that: <label class="inline">Mempads Octave on its Octave page (alt and an arrow key) <select aria-label="Mempads Octave" value={octave} onChange={(e) => { setFresh((f) => f + 1); setWrong({}); keep({ octave: Number(e.currentTarget.value) }); }}>{[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((o) => <option key={o} value={o}>{o > 0 ? `+${o}` : o}</option>)}</select></label></p>
      <p class="muted">Notes: letters with an octave (C4 is middle C, note 60), sharps or flats, or MIDI numbers; at most {NOTES}. "Hear it" is a plain tone from the browser, not the KordBot.</p>
      {typo ? <p class="bad" role="alert">Pad M{Number(typo[0]) + 1}, its notes: {typo[1]}</p> : first >= 0 && <p class="bad" role="alert">Pad M{first + 1}: {faults[first]}</p>}
      <div class="row"><button onClick={() => all(example(up), "C SEVENTHS", "The example is in the table.")}>Example: sevenths in C</button><button onClick={() => all(empty(), "MY CHORDS", "All twelve pads are empty.")}>Clear all</button>{before && <button id="kmb-undo" onClick={() => { setWrong({}); setFresh((f) => f + 1); keep({ pads: before.pads, name: before.name }); setBefore(null); say("The twelve from before are back."); }}>Undo: the twelve from before</button>}
        <label class="btn">Open a bank<input class="hide" id="kmb-open" type="file" accept=".kmb,.KMB" onChange={(e) => { const t = e.currentTarget; void open(t.files?.[0]).finally(() => (t.value = "")); }} /></label></div>
      <h3>Onto the KordBot</h3>
      <div class="row"><label class="pick">Name of the bank<input aria-label="Bank name" maxLength={16} value={name} onInput={(e) => keep({ name: e.currentTarget.value })} /></label>
        <button id="kmb-save" class="main" disabled={!!typo || first >= 0 || nameBad || pads.every((p) => p.kind === "empty")} onClick={() => { download(`${file}.kmb`, writeBank(pads)); say(`Saved ${file}.kmb to your downloads.`); }}>Save the bank file</button></div>
      {nameBad && <p class="bad">The name: 1 to 16 letters, digits, spaces and + # ( ) _ -</p>}
      <p>Put the file in the card's <code>banks</code> folder. Then on the KordBot: f1, Load/Save Bank, Load Bank, User (SD /banks). The bank takes the place of the twelve pads you have now, so save those first with Save Bank As.</p>
      <p role="status">{said}</p>
    </>);
}
/** A root, a shape and an octave, as a pad. */
function Pick({ i, up, put }: { i: number; up: number; put: (p: Pad | string) => void }) {
  const [root, setRoot] = useState(0), [shape, setShape] = useState("Maj"), [octave, setOctave] = useState(4);
  return (
    <span class="row tight">
      <select aria-label={`Pad M${i + 1} root`} value={root} onChange={(e) => setRoot(Number(e.currentTarget.value))}>{ROOTS.map((r, k) => <option key={r} value={k}>{r}</option>)}</select>
      <select aria-label={`Pad M${i + 1} shape`} value={shape} onChange={(e) => setShape(e.currentTarget.value)}>{Object.keys(SHAPES).map((s) => <option key={s} value={s}>{s}</option>)}</select>
      <select aria-label={`Pad M${i + 1} octave`} value={octave} onChange={(e) => setOctave(Number(e.currentTarget.value))}>{[1, 2, 3, 4, 5, 6].map((o) => <option key={o} value={o}>{o}</option>)}</select>
      <button class="small" aria-label={`Set M${i + 1}`} onClick={() => put(chord(root, shape, octave, up))}>Set</button>
    </span>);
}
