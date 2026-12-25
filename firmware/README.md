# The disk0rd firmware: source

What disk0rd adds to ISLA's KordBot+ firmware of 5 October 2026, and how it is built. ISLA's own code isn't here: the build starts from their file,
`kordbot-combo.bin`, which you get from them. To put disk0rd on a KordBot you need none of this: use [the page](https://jtx-disk0rd.jamtronix.com/#firmware).

How it differs from ISLA's own build is listed [below](#disk0rd-v012-against-islas-build).

| ID | File | What it is |
|---|---|---|
| S1 | [`mon.c`](mon.c) | all of our code, about 21 KB built. Its head lists the messages it answers |
| S2 | [`build.py`](build.py) | compiles S1, puts it behind ISLA's code in a copy of their file, and changes the few places of theirs that lead to ours. It checks what stood at each place first |
| S3 | [`patch.json`](patch.json) | the result as the page uses it: our bytes and where they go. Made from S1 and S2 |

    python3 firmware/build.py kordbot-combo.bin OUT.bin

It needs Python 3.11 and clang with its ARM target (the one in Apple's command line tools has it), and touches no device. With the source as it stands,
OUT.bin is byte for byte the file the page makes for v0.12, SHA-256 `2478d5615b534c5282fdc3268ef93bacc318978d4ae8fdeb212d486e8c95f5f7`. Another version of clang may build other bytes that
do the same. A build of your own that differs has never been on a KordBot, and nobody has tested it: keep the page's way back at hand.

How we found our way round the KordBot, with its messages and memory:
[technical notes](https://github.com/jonnosan/jtx-undocumented-midi-details/tree/main/kordbot).

Licence: MIT, for what is in this folder. The firmware file you build holds ISLA's work: keep it to yourself.

## disk0rd v0.12 against ISLA's build

Everything that is different from the official KordBot+ firmware of 5 October 2026. The rest is ISLA's, unchanged. "On a KordBot" says whether it was tried on a
real one, ours; all of it was run in an emulator.

### New features

| ID | Feature | ISLA's build | disk0rd | On a KordBot |
|---|---|---|---|---|
| A1 | SysEx files sent from the card | no | sends a `.SYX` file from the card's `SYX` folder to the MIDI socket, USB or both, without other messages in between. It refuses files that aren't SysEx, and the firmware updates it knows | yes |
| A2 | SysEx dumps caught onto the card | no | records a dump from the MIDI socket or USB under a new name each time. A damaged or stopped one is kept as `.BAD`. If the card can't take it, it stays in memory to be saved again | yes, also saved again after the card had been pulled out |
| A3 | SysEx pages on its own screen | no | A1 and A2 without a computer: f4, MIDI Tools, push E1, then f2 | yes |
| A4 | The card's SysEx files from a computer | only by lending the whole card as a USB drive | lists the `SYX` folder and copies files both ways over USB MIDI, with a checksum at both ends. A file that is there is never written over | yes |
| A5 | Bank name and MIDI channel on the f2 page | no | shown above the knob names | yes |
| A6 | The screen and lights on a computer, live | no | sent over USB MIDI, only what has changed | yes |
| A7 | Keys and knobs from a computer | no | pressed, held and turned over USB MIDI. What a computer holds down is let go after 3 seconds without a word from it | yes |
| A8 | Your last session is kept if the card goes in late | the new session is saved over it | the one on the card is first renamed to `state/kept01.kbs` (`kept02.kbs`, ...) | yes |
| A9 | Tools for developers | no | reads and writes memory, calls a function and gives checksums over SysEx (messages 50 to 56). The page uses none of it | yes |

### Bugs fixed

| ID | ISLA's build | disk0rd | On a KordBot |
|---|---|---|---|
| B1 | With some SD cards in, it doesn't start and the screen stays black: the start-up program looks for an update on the card and never comes back | starts: it no longer looks there | yes, with a card that did it |
| B2 | Started without a card, it doesn't take up the first card that is put in later: the error of having had none is never cleared | taken up, a second or two after it goes in | yes |
| B3 | Notes play a little fast at most tempos, as a step is rounded down to whole milliseconds: set to 122 they play at 122.96, set to 124 at 125 | the tempo that is set, within 0.02% | yes, measured at six tempos |
| B4 | The MIDI clock runs slow while the sequencer plays: 0.8% with a pattern of 16 steps at 120 BPM, more with longer ones | the tempo that is set, within 0.02%. Single clocks can still be about 0.35 ms early or late | yes, measured at six tempos |
| B5 | Opening a session sets the tempo of the notes but not of the MIDI clock | both, and the KordBot's own tempo setting | yes, stopped and while playing |
| B6 | Starting a new sequence sets the notes to 120, and the MIDI clock stays where it was | both | yes |
| B7 | Opening a project whose settings have another tempo than its session gives the MIDI clock the wrong one | the session's, for both | yes |
| B8 | The tempo knob in MIDI Tools changes the notes only | notes, MIDI clock and the tempo setting | yes |
| B9 | A card that answers but sends no data, from a bad contact for example, makes the KordBot stand still until it is unplugged: screen and keys are dead, only the MIDI clock is known to go on. The card's driver waits for it for 3 hours | it waits a quarter of a second, then tries the card again | yes: the freeze with disk0rd v0.11 on, which left that part as ISLA made it; then the card put back 16 times with v0.12, 12 of them with that very wait: taken up in under a second |
| B10 | A card that is pulled out while a session is saved, and put back at once, isn't noticed: the KordBot goes on as if all were well, and saves no session any more | noticed, and the card taken up afresh | no |

The faults in B2, B5 to B8 and B10, that B9 is in ISLA's build too, and that B4 is worse with longer patterns, were found by reading the code and running it in an emulator. B4 was measured with an earlier disk0rd on,
which left that part as ISLA made it.

### What to expect after changing over

| ID | What | Why |
|---|---|---|
| C1 | ISLA's `.upf` update files on the card no longer work. Update over USB instead | B1 |
| C2 | Music made at most tempos plays slightly slower than before, by up to 2%. At 60, 120 and 125 the notes stay as they were | B3 |
| C3 | Opening a session changes the KordBot's own tempo setting to the session's | B5 |
| C4 | Started without the card, and yours put in later: settings you change then last until you switch off, and aren't written over the ones on the card | A8, B2 |

Something else? [Report a bug](https://github.com/jonnosan/jtx-disk0rd/issues/new).
