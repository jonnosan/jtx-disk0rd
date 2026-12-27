/** What was tried on a real KordBot through this page: the labels, Help's table and the README come from here. */
import type { Claims } from "jtx-panel-kit/core/claims";

export const CLAIMS = {
  panel: { part: "Screen, lights, keys and knobs from the page", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: F1 to F4, the arrows, SHIFT held and let go, E5 both ways; the screen followed within 21 to 218 ms" },
  tabs: { part: "A second tab, and taking the unit over", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026" },
  files: { part: "SysEx files: listing the card and copying both ways", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: 2,712 bytes, every byte. The page before it: up to 81 KB" },
  usb: { part: "SysEx files: sending and catching over USB", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: 3 messages, every byte both ways" },
  dumps: { part: "SysEx files: sending and catching over the MIDI sockets", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: 2,712 and 40,000 bytes sent and caught, every byte both ways" },
  banks: { part: "Knob banks and chord banks as files on the card", unit: true, how: "Loaded from the KordBot's menu, knobs and notes right, 26 Dec 2026; the files are the same" },
  install: { part: "Putting disk0rd on", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: in 2 min 11 s, read back right, and it started with disk0rd v1.0" },
  back: { part: "Going back to the maker's firmware", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: in 2 min 8 s; read out again afterwards, the memory was the maker's file byte for byte" },
  recover: { part: "Finishing a job that broke off", unit: true, how: "On our KordBot through this page from its public address, 27 Dec 2026: the cable pulled at 38% of the job; it no longer started, and doing it again from update mode put it right. On a simulated chip at 100 other moments" },
  firefox: { part: "Firefox", unit: false, how: "Not tried" },
} as const satisfies Claims;
