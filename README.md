# disk0rd, for the ISLA KordBot

A small addition to the KordBot's own firmware, and a browser page that goes with it: **<https://jtx-disk0rd.jamtronix.com>**. The page has a demo unit, so it can be tried with no hardware.

An independent project, not made or endorsed by ISLA Electronics. Nothing of theirs is in this repository: you bring their firmware file, and the page changes it on your own computer.

## What it does

- **About 50 faults of ISLA's firmware put right.** Among them: notes that hang when you change track or page with a key held, wrong chords in many Diatonic scales, a tempo that runs a little fast and a MIDI clock that runs slow, and SD cards that make it stand still. Some music sounds different afterwards. [The whole list](firmware/README.md#disk0rd-v10-against-islas-build).
- **Knob banks.** Up to six banks of four named knobs, each with its CC number, on the KordBot's own screen. They are saved as a file for the SD card. This works with the maker's firmware too.
- **Chord banks.** Twelve chords for the pads, by name and shape or note by note, saved as a bank file for the card. This works with the maker's firmware too.
- **Live panel.** The KordBot's screen, lights, keys and knobs in the browser, over USB.
- **SysEx files.** The page lists the files in the `SYX` folder of the card and copies them to and from the computer. The KordBot sends one of them to another device, or catches a dump as a new one, on the MIDI sockets or USB.
- **SysEx without a computer.** In Setup, MIDI Tools, f2 opens the files on the KordBot's own screen: send one, or catch a dump.
- **The pattern page (f2)** shows the bank's name and its MIDI channel above the knobs' names.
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

The page was rebuilt on 27 December 2026 (version 2). What was tried on our KordBot through it is in the page's Help, from [`src/page/claims.ts`](src/page/claims.ts). The firmware, tried with the page before it:

| What | On our KordBot | On the demo unit, or simulated |
|---|---|---|
| The faults of the maker's firmware that disk0rd mends | [the list](firmware/README.md#disk0rd-v10-against-islas-build) says which | yes, in an emulator that runs the whole firmware: each fault shown on the maker's file and gone on ours, with the cases beside it that must not change |
| An hour without a pause: the sequencer started and stopped, the screen read, files copied both ways, dumps caught and sent out of the MIDI socket | yes, 26 Dec 2026: 60 rounds in 61 minutes, no restart, no late clock tick in 115,325, every copied byte right | 6 answers over USB arrived damaged and were asked for again |
| Notes and MIDI clock at the tempo that is set | yes, playing at 60, 97, 120, 122, 124 and 174: within 0.02%; also with a computer reading the screen | yes, in an emulator, at every tempo from 20 to 300 |
| Cards taken out and put back | yes: 16 times, 8 of them while it caught a dump; never stood still, every dump whole | yes, in an emulator with the maker's card driver: at many moments, also during a save and with another card |
| Screen, lights, keys and knobs from the page | yes | yes |
| The SysEx pages on the KordBot's own screen | yes: dumps of 47 and 81 KB caught from the MIDI socket and sent out of it again, every byte; stopped with X in both directions | yes, in an emulator: by keys, screens and every byte |
| SysEx from the page: listing the card's files and copying both ways, sending and catching over USB and the MIDI sockets | yes: up to 81 KB, messages up to 40,000 bytes, every byte | yes, in an emulator, with the card failing at every write |
| The bank's name and channel on the pattern page | yes | yes, in an emulator |
| Knob banks and chord banks as files on the card | yes: loaded from the menu, knobs and notes right | yes, by the maker's own loader in an emulator |
| The page putting the firmware on, and going back | yes, both, every byte checked after; back to the maker's firmware, found the same as their file, byte for byte; and on again | yes, with the cable pulled at 100 moments |

## For developers

| Folder | What it is |
|---|---|
| [`firmware/`](firmware/README.md) | **the source of the firmware**, its build script, and `patch.json`: our bytes and where they go in the maker's file |
| `src/device/` | the messages, knob banks as a KordBot sequence file, chord banks as a KordBot bank file, the patching |
| `src/install/` | the order of writing; the update mode itself is in the kit |
| `src/demo/` | the demo unit |
| `src/page/` | the page, on [jtx-panel-kit](https://github.com/jonnosan/jtx-panel-kit) |
| `vectors/` | messages and files recorded from the firmware in an emulator; the tests replay them |

`npm ci`, `npm test`, `npm run dev`; `npm run build && node tests/visit.mjs` goes through the page in Chrome. With `KORDBOT_COMBO=` and the path of ISLA's file the tests also check the finished image. `node tests/firmware.mjs` then goes through the real firmware steps on simulated units.

MIT licence. Made by Jonno Downes with Claude Code.
