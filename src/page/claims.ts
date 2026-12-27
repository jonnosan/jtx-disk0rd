/** What was tried on a real KordBot through this page: the labels, Help's table and the README come from here. */
import type { Claims } from "jtx-panel-kit/core/claims";

const NEW = "The page was rebuilt on 27 Dec 2026.";
export const CLAIMS = {
  panel: { part: "Screen, lights, keys and knobs from the page", unit: false, how: `${NEW} The page before it: yes, 26 Dec 2026` },
  files: { part: "SysEx files: listing the card and copying both ways", unit: false, how: `${NEW} The page before it: up to 81 KB, every byte, 26 Dec 2026` },
  dumps: { part: "SysEx files: sending and catching, over USB and the MIDI sockets", unit: false, how: `${NEW} The page before it: messages up to 40,000 bytes, every byte, 26 Dec 2026` },
  banks: { part: "Knob banks and chord banks as files on the card", unit: true, how: "Loaded from the KordBot's menu, knobs and notes right, 26 Dec 2026; the files are the same" },
  install: { part: "Putting disk0rd on", unit: false, how: `${NEW} The page before it, 26 Dec 2026: every byte checked after. The new one writes the same, on a simulated chip` },
  back: { part: "Going back to the maker's firmware", unit: false, how: `${NEW} The page before it, 26 Dec 2026: the same as the maker's file, byte for byte` },
  recover: { part: "Finishing a job that broke off", unit: false, how: "On a simulated chip, with the cable pulled at 100 moments" },
  firefox: { part: "Firefox", unit: false, how: "Not tried" },
} as const satisfies Claims;
