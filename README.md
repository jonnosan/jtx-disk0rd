# disk0rd, for the ISLA KordBot

A small addition to the KordBot's own firmware, and a browser page that goes with it: **<https://jtx-disk0rd.jamtronix.com>**. The page has a demo unit, so it can be tried with no hardware.

An independent project, not made or endorsed by ISLA Electronics. Nothing of theirs is in this repository: you bring their firmware file, and the page changes it on your own computer.

## What it does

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

| What | On our KordBot | On the demo unit, or simulated |
|---|---|---|
| An hour without a pause (v0.9; nine minutes each on v0.10 and v0.11): the sequencer started and stopped, the screen read, files copied both ways, dumps caught and sent out of the MIDI socket | yes, by a script on a Mac: every byte right, no restart, no memory lost | |
| **v0.11: the tempo that is set is the tempo that is played**, by the notes and by the MIDI clock. The maker's code rounds the notes' tempo to whole milliseconds a step (measured: set to 122, they play at 122.96), its search for notes holds up its own MIDI clock (measured: 0.8% slow at 120 BPM with 16 steps), and opening a session, starting a new one, opening a project and the tempo knob in MIDI Tools leave the clock at another tempo than the notes | yes, playing at 60, 97, 120, 122, 124 and 174: notes and clock within 0.02%. Opening a session, starting a new one, opening a project of two tempos and the MIDI Tools knob: notes and clock agree | yes, in an emulator: notes within 0.02% at every tempo from 20 to 300, the number of clocks right with up to a quarter of the timer's ticks lost |
| **v0.13: about 30 faults of the maker's firmware**, among them hanging notes, the chords of 38 Diatonic scales, pads and banks written over, settings not saved, and "USB Drive" without a card ([the list](firmware/README.md#disk0rd-v013-against-islas-build)) | **not yet**: only that some of the faults are there | yes, in an emulator that runs the whole firmware: each fault shown on the maker's file and gone on ours, with the cases beside it that must not change |
| The MIDI clock while a computer reads the screen (v0.10 reads it in shorter pieces) | yes: no slower than with nobody reading; up to v0.9 it lost time | |
| **v0.12: cards put in, pulled out, of bad contact.** A card put back in while the KordBot was on made it stand still for good (seen once, with v0.11): the maker's card driver waits 3 hours for a card that sends no data. Now a quarter of a second, and the card is tried again | yes: taken out and put back 16 times, 8 of them while it caught a dump; never stood still, every dump whole. **Not yet**: pulled out during a session save, another card | yes, in an emulator that runs the whole firmware with the maker's card driver: pulled and put back at many moments, also during a save and with another card |
| The firmware: starts with and without a card, screen, lights, keys, knobs | yes (screen, lights, keys and knobs tried on v0.6) | yes |
| The SysEx pages on the KordBot's own screen (v0.9) | yes: dumps of 47 and 81 KB caught from the MIDI socket and sent out of it again, every byte, with a computer asking for the screen all the time; stopped with X in both directions | yes, in an emulator: by keys, screens and every byte |
| The bank's name and channel on the pattern page (v0.9) | yes | yes, in an emulator |
| Listing the card's SysEx files and copying both ways from the page (v0.9) | yes, v0.11: every byte | yes, in an emulator, with the card failing at every write |
| SysEx: sending over USB, 47 KB, every byte | yes | yes, in an emulator |
| SysEx: catching over USB | yes: 81 KB from a Mac, messages up to 40,000 bytes, every byte (v0.8; earlier versions lost bytes of messages over 750 bytes) | yes, in an emulator |
| SysEx on the MIDI sockets, both ways | yes: every byte, against another MIDI interface | yes, in an emulator |
| Knob banks as a file on the card | yes | yes |
| Chord banks as a file on the card | yes: loaded from the menu, the notes of two pads right | yes, by the maker's own loader in an emulator |
| The page connected to a unit: screen, lights, keys, knobs, SysEx files, leaving in the middle of a catch | yes, v0.7 | yes |
| The page putting the firmware on, and going back | yes, both: v0.6 up to v0.9 one after another, every byte checked after; back to the maker's firmware, found the same as their file, byte for byte; and on again | yes, with the cable pulled at 100 moments |

## For developers

| Folder | What it is |
|---|---|
| [`firmware/`](firmware/README.md) | **the source of the firmware**, its build script, and `patch.json`: our bytes and where they go in the maker's file |
| `src/device/` | the messages, knob banks as a KordBot sequence file, chord banks as a KordBot bank file, the patching |
| `src/install/` | the chip's update mode over WebUSB, and the order of writing |
| `src/demo/` | the demo unit |
| `src/page/` | the page, on [jtx-panel-kit](https://github.com/jonnosan/jtx-panel-kit) |
| `vectors/` | messages and files recorded from the firmware in an emulator; the tests replay them |

`npm ci`, `npm test`, `npm run dev`; `npm run build && node tests/visit.mjs` goes through the page in Chrome. With `KORDBOT_COMBO=` and the path of ISLA's file the tests also check the finished image. `node tests/firmware.mjs` then goes through the real firmware steps on simulated units.

MIT licence. Made by Jonno Downes with Claude Code.
