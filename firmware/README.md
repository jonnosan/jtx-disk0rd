# The disk0rd firmware: source

What disk0rd adds to ISLA's KordBot+ firmware of 5 October 2026, and how it is built. ISLA's own code isn't here: the build starts from their file,
`kordbot-combo.bin`, which you get from them. To put disk0rd on a KordBot you need none of this: use [the page](https://jtx-disk0rd.jamtronix.com/#firmware).

Everything it adds and mends is listed [below](#what-it-adds).

| ID | File | What it is |
|---|---|---|
| S1 | [`mon.c`](mon.c) | all of our code, about 21 KB built. Its head lists the messages it answers |
| S2 | [`build.py`](build.py) | compiles S1, puts it behind ISLA's code in a copy of their file, and changes the few places of theirs that lead to ours. It checks what stood at each place first |
| S3 | [`patch.json`](patch.json) | the result as the page uses it: our bytes and where they go. Made from S1 and S2 |

    python3 firmware/build.py kordbot-combo.bin OUT.bin

It needs Python 3.11 and clang with its ARM target (the one in Apple's command line tools has it), and touches no device. With the source as it stands,
OUT.bin is byte for byte the file the page makes for v0.11, SHA-256 `a8625f974975a55198bdaec70aaf526af24e659809b0b2bd720ed0a7e2cfd729`. Another version of clang may build other bytes that
do the same. A build of your own that differs has never been on a KordBot, and nobody has tested it: keep the page's way back at hand.

How we found our way round the KordBot, with its messages and memory:
[technical notes](https://github.com/jonnosan/jtx-undocumented-midi-details/tree/main/kordbot).

Licence: MIT, for what is in this folder. The firmware file you build holds ISLA's work: keep it to yourself.

## What it adds

"Since" is the first version that had it; the first public one was v0.6. "On a KordBot" says whether it was tried on a real one, ours; everything was also run
in an emulator.

| ID | Feature | What it does | Since | On a KordBot |
|---|---|---|---|---|
| A1 | The live screen | sends the screen over USB MIDI, only what has changed | v0.6 | yes |
| A2 | Lights and state | tells a computer which lights are on and whether the sequencer plays | v0.6 | yes |
| A3 | Keys and knobs from a computer | presses, holds and turns them. What a computer holds down is let go after 3 seconds without a word from it | v0.6 | yes |
| A4 | Sending SysEx files | sends a `.SYX` file from the card's `SYX` folder to the MIDI socket, USB or both, without other messages in between. It refuses two things: files that aren't SysEx, and the firmware updates and update commands it knows | v0.6 | yes |
| A5 | Catching SysEx dumps | records a dump from the MIDI socket or USB onto the card, under a new name each time. A damaged or stopped one is kept as `.BAD`. If the card can't take it, it stays in memory to be saved again | v0.6 | yes; saving again after a card error: no |
| A6 | SysEx pages on the KordBot | A4 and A5 without a computer: f4, MIDI Tools, push E1, then f2 | v0.9 | yes |
| A7 | The card's SysEx files from a computer | lists the `SYX` folder and copies files both ways, with a checksum at both ends. A file that is there is never written over | v0.9 | yes, by a script; from the page: no |
| A8 | Bank name and MIDI channel | shown above the knob names on the f2 page | v0.9 | yes |
| A9 | Your last session is kept | started without a card, the KordBot has an empty session. If a card is put in then, the session on it is renamed to `state/kept01.kbs` (`kept02.kbs`, ...) before a new one is saved | v0.7 | no |
| A10 | Tools for developers | reads and writes memory, calls a function, gives checksums, over SysEx (messages 50 to 56). The page uses none of it | v0.6 | yes |

## What it mends in the maker's firmware

As found in KordBot+ of 5 October 2026.

| ID | The fault | With disk0rd | Since | On a KordBot |
|---|---|---|---|---|
| B1 | With some SD cards in, the KordBot doesn't start and the screen stays black: its start-up program looks for an update on the card and never comes back | it no longer looks there. The price: the maker's `.upf` update files on the card don't work any more; update over USB | v0.6 | yes, with a card that did it |
| B2 | A card put in while it is on is tried once only; if that fails, it isn't there until the next start | tried up to three times more | v0.6 | a card put in later was taken up; which try did it isn't known |
| B3 | Notes play a little fast at most tempos, because a step is rounded down to whole milliseconds: set to 122 they play at 122.96, set to 124 at 125 | the tempo that is set, within 0.02% | v0.11 | yes, measured at six tempos |
| B4 | The MIDI clock runs slow while the sequencer plays: 0.8% with a pattern of 16 steps at 120 BPM, and more with longer ones (that part seen in an emulator only). The search for notes holds the clock's timer up | the lost time is made up. Single clocks can still be about 0.35 ms early or late | v0.11 | yes, measured at six tempos. The fault itself was measured with disk0rd v0.9 and v0.10 on, which left that code as it was |
| B5 | Opening a session sets the tempo of the notes but not of the MIDI clock | both, and the KordBot's own tempo setting | v0.11 | no |
| B6 | Starting a new sequence: the notes go to 120, the MIDI clock stays where it was | both | v0.11 | no |
| B7 | Opening a project whose settings have another tempo than its session: the MIDI clock takes the wrong one | the session's, for both | v0.11 | no |
| B8 | The tempo knob in MIDI Tools changes the notes only | notes, MIDI clock and setting | v0.11 | no |

B5 to B8 and D1 to D3 were found by reading the code and running it in an emulator, not on a KordBot.

B3 means that music made at such a tempo now plays slightly slower than before, by up to 2%.

## Faults of our own, mended since

| ID | The fault | In | Mended in |
|---|---|---|---|
| C1 | A dump sent by a Mac lost bytes of messages longer than 750 bytes | up to v0.7 | v0.8 |
| C2 | A dump that began late could, rarely, be cut short; it was then kept as `.BAD` | up to v0.8 | v0.9 |
| C3 | A card that failed at the wrong moment while a dump was saved could lead to a later dump being written over another file | up to v0.8 | v0.9 |
| C4 | The MIDI clock ran slower still while a computer read the screen | up to v0.9 | v0.10 |

## Known, and left as it is

| ID | What | Whose |
|---|---|---|
| D1 | While a MIDI file plays, its tempo goes to the notes but not to the MIDI clock | the maker's |
| D2 | A session or project file that is cut short can leave its tempo on the screen without the notes and the clock following | the maker's |
| D3 | With an external clock chosen but none coming in, leaving the USB drive page or putting a card back can set the MIDI clock to another tempo than the notes | the maker's |

Something else? [Report a bug](https://github.com/jonnosan/jtx-disk0rd/issues/new).
