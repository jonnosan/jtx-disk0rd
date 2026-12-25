/** The knob banks being edited: kept in this browser, saved and opened as a small text file. */
import start from "../../vectors/banks.json" with { type: "json" };
import { nameFault, type Layout } from "../device/kbs.js";
const KEY = "disk0rd-banks";
export const EXAMPLES = start.map((b) => ({ name: b.name === "vp303" ? "VP303" : "VP303 drums", layout: b.layout as Layout }));

/** What is wrong with a layout, or null. Takes anything: it also judges opened files. */
export function fault(x: unknown): string | null {
  const l = x as Layout;
  if (!l || !Array.isArray(l.banks) || l.banks.length < 1 || l.banks.length > 6) return "It needs 1 to 6 banks.";
  const whole = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  for (const [i, b] of l.banks.entries()) {
    const no = typeof b?.name === "string" ? nameFault(b.name) : "No name.";
    if (no) return `Bank ${i + 1}, name: ${no}`;
    if (!whole(b.channel, 1, 16)) return `Bank ${i + 1}: the channel is 1 to 16.`;
    if (!Array.isArray(b.knobs) || b.knobs.length < 1 || b.knobs.length > 4) return `Bank ${i + 1}: one to four knobs.`;
    for (const [k, q] of b.knobs.entries()) {
      const bad = typeof q?.label === "string" ? nameFault(q.label) : "No name.";
      if (bad) return `Bank ${i + 1}, knob E${k + 5}: ${bad}`;
      if (!whole(q.cc, 0, 119)) return `Bank ${i + 1}, knob E${k + 5}: the CC is 0 to 119.`;
    }
  }
  if (!Array.isArray(l.favourites) || l.favourites.length > 7 || !l.favourites.every((f) => Array.isArray(f) && whole(f[0], 0, l.banks.length - 1) && whole(f[1], 0, (l.banks[f[0]]?.knobs.length ?? 0) - 1))) return "A mixer knob points at a knob that isn't there.";
  return null;
}
export function load(): Layout {
  try { const l: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (l && !fault(l)) return l as Layout; } catch { /* the example, then */ }
  return structuredClone(EXAMPLES[0]!.layout);
}
export function keep(l: Layout) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* not kept */ } }
export function download(name: string, data: Uint8Array | string) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([data as BlobPart]));
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
/** The panel and all that is said about the connection are at the top: what starts one from further down goes there. */
export const toPanel = () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
