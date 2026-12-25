/** What a message means, for the MIDI log. */
import type { Meaning } from "jtx-panel-kit/src/core/log.js";
import type { Direction } from "jtx-panel-kit/src/core/port.js";
import { nameOf } from "./keys.js";
import { called, decode, HEADER } from "./protocol.js";

const NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const RESULT_WORDS: Record<string, string> = {
  ok: "done", cancelled: "cancelled", busy: "it is playing, or its MIDI Tools, SysEx files or file list are open; stop it, leave that page, wait two seconds and try again", "no-card": "there is no card in it", "no-file": "there is no such file on the card", "too-big": "too big", "not-sysex": "that file isn't SysEx",
  firmware: "that file is a firmware update, so it isn't sent", card: "the card gave an error", line: "the cable or the other device gave out", nothing: "nothing came", damaged: "it came in damaged and was kept as .BAD", full: "the card is full, or holds too many dumps; make room on it with a computer", unsaved: "a caught dump isn't saved yet", there: "there is a file of that name on the card already",
};
/** For a copy onto the card; a damaged CATCH is kept as .BAD, this isn't. */
export const STORE_DAMAGED = "it arrived damaged and nothing was saved: try again";
export function describe(dir: Direction, m: Uint8Array): Meaning {
  const s = m[0]!;
  if (s < 0xf0) {
    const ch = (s & 15) + 1, kind = s >> 4;
    if (kind === 9 || kind === 8) return { text: `${kind === 9 && m[2] ? "note on" : "note off"} ${NOTE[m[1]! % 12]}${Math.floor(m[1]! / 12) - 1}, channel ${ch}` };
    if (kind === 11) return { text: `CC ${m[1]} = ${m[2]}, channel ${ch}` };
    return { text: `channel message, channel ${ch}` };
  }
  if (s !== 0xf0 || !HEADER.every((b, i) => m[i] === b)) return { text: s === 0xf0 ? "SysEx of another device" : "unknown" };
  if (dir === "in") {
    const r = decode(m);
    if (!r) return { text: "unknown" };
    switch (r.op) {
      case "ping": return { text: called(r.version) };
      case "screen": return { text: r.piece ? `screen: ${r.piece.w} x ${r.piece.h} dots at ${r.piece.x}, ${r.piece.y}` : "screen: nothing changed", poll: true, hidden: 13 };
      case "state": return { text: "lights", poll: true };
      case "done": return { text: "done" };
      case "listening": return { text: "listening: start the dump now" };
      case "sent": case "caught": return { text: `${r.op}: ${RESULT_WORDS[r.result]}, ${r.messages} messages, ${r.bytes} bytes${r.name ? `, ${r.name}` : ""}` };
      case "entry": return { text: r.result !== "ok" ? RESULT_WORDS[r.result]! : r.name ? `on the card: ${r.name}, ${r.size} bytes` : "that is all on the card" };
      case "fetched": return { text: r.result === "ok" ? `ready to copy, ${r.size} bytes` : RESULT_WORDS[r.result]! };
      case "stored": return { text: r.result === "ok" ? "ready, or saved" : r.result === "damaged" ? STORE_DAMAGED : RESULT_WORDS[r.result]! };
      case "data": return { text: "a piece of a file", group: "copying from the card", hidden: 5 };
      case "wrote": return { text: "a piece arrived", group: "copying onto the card", hidden: 5 };
      case "refused": return { text: "refused" };
    }
  }
  const [a, b, c] = [m[5]!, m[6]!, m[7]!];
  switch (m[4]) {
    case 0x00: return { text: "are you there?" };
    case 0x70: return { text: "what has changed on the screen?", poll: true };
    case 0x78: return { text: "which lights are on?", poll: true };
    case 0x72: return { text: `${nameOf(a)} ${b ? "down" : "up"}` };
    case 0x74: return { text: `press ${nameOf(a)}` };
    case 0x76: return { text: b ? `knob E${a + 1} ${["", "clicked", "held down", "let go"][b]}` : `turn knob E${a + 1} by ${c - 64}` };
    case 0x60: return { text: `send ${String.fromCharCode(...m.subarray(6, -1))} from the card` };
    case 0x62: return { text: "catch a dump onto the card" };
    case 0x64: return { text: "cancel" };
    case 0x66: return { text: "save the caught dump again" };
    case 0x67: return { text: "forget the caught dump" };
    case 0x68: return { text: "which file is next on the card?" };
    case 0x6a: return { text: `get ${String.fromCharCode(...m.subarray(5, -1))} from the card` };
    case 0x6c: return { text: "the next piece", group: "copying from the card", hidden: 5 };
    case 0x58: return { text: `make room for ${String.fromCharCode(...m.subarray(10, -1))}` };
    case 0x5a: return { text: "a piece of a file", group: "copying onto the card", hidden: 5 };
    case 0x5c: return { text: "save it on the card" };
  }
  return { text: "unknown" };
}
