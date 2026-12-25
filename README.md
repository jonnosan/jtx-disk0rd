# disk0rd, for the ISLA KordBot

A small addition to the KordBot's own firmware, and a browser page that goes with it: **<https://jtx-disk0rd.jamtronix.com>**. The page has a demo unit, so it can be tried with no hardware.

An independent project, not made or endorsed by ISLA Electronics. Nothing of theirs is in this repository: you bring their firmware file, and the page changes it on your own computer.

## What it does

- **Knob banks.** Up to six banks of four named knobs, each with its CC number, on the KordBot's own screen. They are saved as a file for the SD card. This works with the maker's firmware too.
- **Live panel.** The KordBot's screen, lights, keys and knobs in the browser, over USB.
- **SysEx files.** The KordBot sends a file from the `SYX` folder of its card, or catches a dump onto it, on the MIDI sockets or USB.
- **Cards.** Some SD cards stop the maker's start-up program for good (black screen). With disk0rd the KordBot starts with them.

One thing goes: the maker's `.upf` update files on the card no longer work. Update over USB instead.

## Putting it on, and taking it off

The page's Firmware tab goes through it step by step, and lets you practise on a pretend unit first. In short:

1. You need a KordBot, Chrome or Edge on a computer, a USB cable and a pin. disk0rd is made for ISLA's KordBot+ firmware of 5 October 2026 and no other.
2. Download that file from ISLA and choose it in the page. It is checked by its SHA-256, changed, and checked again. Nothing is uploaded.
3. Hold the small button under the unit while you plug it in. The page reads the whole memory twice, and you save that as your backup.
4. The page writes, and reads back what it wrote.

Going back is the same, with the other button; ISLA's own updater does it too. The update mode is in the chip's ROM and can't be overwritten. **It is at your own risk.**

## What has been tested, and how

| What | On our KordBot | On the demo unit, or simulated |
|---|---|---|
| The firmware: starts with and without a card, screen, lights, keys, knobs | yes (screen, lights, keys and knobs tried on v0.6) | yes |
| SysEx: sending over USB, 47 KB, every byte | yes | yes, in an emulator |
| SysEx: catching over USB | yes: 81 KB from a Mac, messages up to 40,000 bytes, every byte (v0.8; earlier versions lost bytes of messages over 750 bytes) | yes, in an emulator |
| SysEx: sending on the MIDI sockets; catching there | it sends; what arrives at the other end **not yet** checked; catching **no** | yes, in an emulator |
| Knob banks as a file on the card | yes | yes |
| The page connected to a unit: screen, lights, keys, knobs, SysEx files, leaving in the middle of a catch | yes, v0.7 | yes |
| The page putting the firmware on, and going back | putting it on: yes (v0.6 to v0.7 to v0.8, every byte checked after). Going back: **not yet** | yes, with the cable pulled at 100 moments |

## For developers

| Folder | What it is |
|---|---|
| `firmware/` | `patch.json`: our bytes and where they go in the maker's file |
| `src/device/` | the messages, the knob banks as a KordBot sequence file, the patching |
| `src/install/` | the chip's update mode over WebUSB, and the order of writing |
| `src/demo/` | the demo unit |
| `src/page/` | the page, on [jtx-panel-kit](https://github.com/jonnosan/jtx-panel-kit) |
| `vectors/` | messages and files recorded from the firmware in an emulator; the tests replay them |

`npm ci`, `npm test`, `npm run dev`; `npm run build && node tests/visit.mjs` goes through the page in Chrome. With `KORDBOT_COMBO=` and the path of ISLA's file the tests also check the finished image. `node tests/firmware.mjs` then goes through the real firmware steps on simulated units.

MIT licence. Made by Jonno with Claude Code.
