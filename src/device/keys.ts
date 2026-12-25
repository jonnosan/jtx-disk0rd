/** What the panel's codes send: keys 0 to 77 as the firmware numbers them; 100 to 107 a knob's step up, 200 to 207 down, 300 to 307 its press. */
import type { KeySender } from "jtx-panel-kit/src/core/keys.js";
import type { Exchange } from "jtx-panel-kit/src/core/session.js";
import { decode, encode, type Request } from "./protocol.js";

export const done = (m: Uint8Array) => {
  const r = decode(m);
  return r?.op === "done" || r?.op === "refused" ? r : undefined;
};
const ask = async (x: Exchange, r: Request) => {
  const a = await x(encode(r), done);
  if (a.op === "refused") throw new Error("The unit refused it");
};
export const NAMES: Record<number, string> = { 56: "F1", 57: "F2", 58: "F3", 59: "F4", 60: "SHIFT", 61: "ALT", 62: "Tick", 63: "X", 64: "+ arrow", 65: "− arrow" };
export const nameOf = (c: number) =>
  c >= 300 ? `E${c - 299}` : c >= 200 ? `E${c - 199}` : c >= 100 ? `E${c - 99}` : c >= 66 ? `M${c - 65}` : NAMES[c] ?? (c >= 24 ? `mod key ${c - 23}` : `piano key ${c + 1}`);

export const sender = (atOnce: (m: Uint8Array) => boolean): KeySender => ({
  down: (x, c) => (c >= 300 ? ask(x, { op: "knob", knob: c - 300, what: "down" }) : ask(x, { op: "key", key: c, velocity: 100 })),
  // a knob let go: the press and its click are the unit's to tell apart, so a short one is sent as a click (page/model.ts)
  up: (x, c) => (c >= 300 ? ask(x, { op: "knob", knob: c - 300, what: "up" }) : ask(x, { op: "key", key: c, velocity: 0 })),
  step: (x, c) => ask(x, { op: "turn", knob: c % 100, steps: c < 200 ? 1 : -1 }),
  upAtOnce: (c) => atOnce(encode(c >= 300 ? { op: "knob", knob: c - 300, what: "up" } : { op: "key", key: c, velocity: 0 })),
  name: nameOf,
});
