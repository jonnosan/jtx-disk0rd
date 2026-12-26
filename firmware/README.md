# The disk0rd firmware: source

What disk0rd adds to ISLA's KordBot+ firmware of 5 October 2026, and how it is built. ISLA's own code isn't here: the build starts from their file,
`kordbot-combo.bin`, which you get from them. To put disk0rd on a KordBot you need none of this: use [the page](https://jtx-disk0rd.jamtronix.com/#firmware).

How it differs from ISLA's own build is listed [below](#disk0rd-v10-against-islas-build).

| ID | File | What it is |
|---|---|---|
| S1 | [`mon.c`](mon.c) | all of our code, about 24 KB built. Its head lists the messages it answers |
| S2 | [`build.py`](build.py) | compiles S1, puts it behind ISLA's code in a copy of their file, and changes theirs where it leads to ours, or where a few bytes mend a bug. It checks what stood at each place first |
| S3 | [`patch.json`](patch.json) | the result as the page uses it: our bytes and where they go. Made from S1 and S2 |

    python3 firmware/build.py kordbot-combo.bin OUT.bin

It needs Python 3.11 and clang with its ARM target (the one in Apple's command line tools has it), and touches no device. With the source as it stands,
OUT.bin is byte for byte the file the page makes for v1.0, SHA-256 `c405b9881606378c9ea518dbd350e54ae7c941e7d8f33f2099662b514bf53ce6`. Another version of clang may build other bytes that
do the same. A build of your own that differs has never been on a KordBot, and nobody has tested it: keep the page's way back at hand.

How we found our way round the KordBot, with its messages and memory:
[technical notes](https://github.com/jonnosan/jtx-undocumented-midi-details/tree/main/kordbot).

Licence: MIT, for what is in this folder. The letters of the start-up line are drawn from [Montserrat](https://github.com/JulietaUla/Montserrat) (Copyright 2024 The Montserrat.Git Project Authors), under the [SIL Open Font License 1.1](https://openfontlicense.org). The firmware file you build holds ISLA's work: keep it to yourself.

## disk0rd v1.0 against ISLA's build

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
| A10 | Says what is on it | "KordBot Plus" and a date | "disk0rd v1.0" as well, in red: at the start under ISLA's date, and in Setup, About | yes |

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
| B9 | A card that answers but sends no data, from a bad contact for example, makes the KordBot stand still until it is unplugged: screen and keys are dead, only the MIDI clock is known to go on. The card's driver waits for it for 3 hours | it waits a quarter of a second, then tries the card again | yes: the freeze was seen, with that part as ISLA made it; now the card was put back 16 times, 12 of them with that very wait: taken up in under a second |
| B10 | A card that is pulled out while a session is saved, and put back at once, isn't noticed: the KordBot goes on as if all were well, and saves no session any more | noticed, and the card taken up afresh | no |
| B11 | A piano key held while you change track, page, octave or play channel, or switch the arpeggiator on, leaves its note on for good. So does a latched arpeggio that moves to another track | every note ends on the channel it began on | yes: over a change of track and of page |
| B12 | Opening a session while the sequencer is on the screen: the keys go on playing on the old session's channel, until you change track | on the channel the page shows | yes |
| B13 | The length of a note you record goes to another track or pattern, if you change to that while you hold the key | the other track or pattern stays as it was | yes, with a change of track |
| B14 | Letting go of a chord key stops the pad you still hold, and the other way round; storing a chord, or touching an empty pad, stops the chord | what is still held sounds on, or sounds again | yes: a chord key and a pad, in all four orders |
| B15 | In 39 of the 49 Diatonic scales the keys play the chord kinds of C major, or others with notes that aren't in the scale | 38 of them have their own, from the KordBot's own chords; in 11 of these one chord keeps one note outside, as none fits. Past the end of a five or six note scale the keys go on an octave higher. Blues, which ISLA gave chords of its own, stays | yes: three of the 38 scales, every key |
| B16 | Mute and Solo let long notes, drums and pad chords sound to their end | they stop at once | yes: Mute |
| B17 | Notes played during the count-in are all recorded on step 1 | not recorded, but for the last half step, which counts as an early step 1 | yes |
| B18 | Automation: a knob turned, or the touch strip touched, for a moment in Write leaves the rest of the lane at 0 | the value is held; for the strip, with Return on Last | yes: a knob, and the strip |
| B19 | With Quantize or Swing, a note played a little early sounds twice while you record | once | yes |
| B20 | X with a step leaves its ratchet and velocity there for the next note | cleared too | yes |
| B21 | In a pattern whose 512 notes are used up, new steps light but are silent | they don't light | yes |
| B22 | The drum mixer's mutes, solos and levels go over into the next song you open | a song opens with everything on and at full level | yes |
| B23 | Starting a song doesn't send its tracks' Program Change, Bank and Volume | sent | yes |
| B24 | Track Type: Drum takes channel 10 without showing it, and the track keeps that when you go on to another type | shown, and the track gets its own number back as its channel | yes |
| B25 | A track's channel and name, the sequencer's Swing, Quantize and Automation, and Transpose are not saved, unless something else is changed too | saved | yes: a track's channel |
| B26 | MIDI Tools: opening a file with chords writes them over your own pads, on the card too | your pads come back when you leave with X, and the card keeps them until then. Only what you laid on an empty pad stays | yes |
| B27 | "Save Bank (name)" and "Save Sequence (name)" can write over a file that isn't the one you have open. A bank whose name has a dot, a bracket or an accent is saved under another name | the row goes when the name isn't right any more; names are kept whole | yes |
| B28 | A save that fails says nothing. "Save As", and the bank made from a MIDI file, write over a file of the same name without a word | "Save failed"; Save As asks first; the bank from a MIDI file gets a free name | yes: a song that could not be saved; Save As; the MIDI file's bank |
| B29 | Opening the voicing editor on a pad stored in Diatonic empties it, and an inversion is lost | nothing is written until you change something, and the editor shows such a pad as it is | yes |
| B30 | A pad shifted with < or > and copied with ALT + pad loses the shift | copied as it sounds | yes |
| B31 | Holding E2 to E8 in the name editor, then turning E1, makes the KordBot stand still until it is unplugged | a held knob does nothing there | yes |
| B32 | "USB Drive" with no card in, or a card pulled out or failing while the computer uses it, can make the KordBot stand still, and the computer may never hear that a write failed | it doesn't open without a card, closes by itself when the card goes, and the computer gets an error. Nothing meant for one card is written to another | yes: chosen with no card in, and the card pulled out twice, once while the computer read from it: it closed by itself and answered within 3 seconds, the files as before. A failed write, not yet |
| B33 | With an outside clock, a jump to a much slower or faster tempo is ignored; and after a Stop from a master that then sends no clock, the arpeggiator stays silent | followed; plays | yes: from 120 to 60 to 97 |
| B34 | Start, Stop and Continue of an outside clock aren't passed on, so the next machine gets a clock and never starts. MIDI Thru leaves out the clock | passed on wherever the clock goes, and with MIDI Thru. From DIN In to DIN Out only with MIDI Thru on | yes: Start and Stop, from USB to DIN Out |
| B35 | A note-off to USB is lost now and then, when an interrupt sends at the same moment | sent | no: too rare to show |
| B36 | MIDI files: many play 1 BPM slow; transposing one resets volume and pan; one that can't be played says nothing | the file's tempo; left alone; "Can't play" | yes |
| B37 | Bluetooth In works only with DIN In on; Ext. MIDI Control shows old channels after Split; Brightness goes down to a black screen; the touch strip never reaches full bend; System Reset is three bytes on DIN | each put right; Brightness ends at 3% | yes, but for Bluetooth |
| B38 | If the KordBot sends MIDI over USB while it is a USB drive, or while nothing is connected, it sends none over USB afterwards until it is switched off and on | it goes on when the connection is back | yes |
| B39 | The metronome's settings, and whether it is on, are not saved | saved | yes, over a restart |
| B40 | At a Step Size other than 1/16 the metronome, the count-in and the beat lights run at the wrong speed | with the tempo | yes: a click each 500 ms at 120 BPM, at four step sizes |
| B41 | While a long pattern plays, the page you choose is changed back at once | it stays until playing comes to the next page | yes |
| B42 | Changing F1 Play Channel in the sequencer moves the selected track's keys and pads to that channel | only the play pages change | yes |
| B43 | The pitch stays bent when you stop in the middle of a bend | it goes back to the middle | yes |
| B44 | With MIDI Thru on, a note from an outside keyboard is begun twice on the next machine | once | yes |
| B45 | Stop from outside doesn't stop a latched arpeggio if the master's clock goes on | it is silent until Start, Continue or a new chord | yes |
| B46 | While the KordBot is busy, notes from an outside keyboard with aftertouch can be lost, or hang | aftertouch, bend and controllers give way first | yes: 236 messages at once from USB, five times |
| B47 | A damaged song or project file opens as an empty one without a word, and saving then writes over the file you had open before | "Load failed", and saving asks for a name. What was in memory is still lost | yes |
| B48 | A save whose very last write fails counts as saved, and the good copy is deleted | "Save failed", and the good copy stays | no: needs a dying card |
| B49 | A Load list shows 32 songs or projects and doesn't say that there are more | the counter says 1/40 | yes |
| B50 | Track Octave +4: the four highest keys play the lowest notes | the highest note there is | yes |

The faults in B2, B5 to B8, B10 and B13 to B50, that B9 is in ISLA's build too, and that B4 is worse with longer patterns, were found by reading the code and running it in an emulator. B4 was measured with
that part as ISLA made it.

### What to expect after changing over

| ID | What | Why |
|---|---|---|
| C1 | ISLA's `.upf` update files on the card no longer work. Update over USB instead | B1 |
| C2 | Music made at most tempos plays slightly slower than before, by up to 2%. At 60, 120 and 125 the notes stay as they were | B3 |
| C3 | Opening a session changes the KordBot's own tempo setting to the session's | B5 |
| C4 | Started without the card, and yours put in later: settings you change then last until you switch off, and aren't written over the ones on the card | A8, B2 |
| C5 | Pads and ChordMem tracks stored from the Diatonic page in one of the 38 scales play the new chords: the KordBot stores which key it was, not the notes. With ISLA's firmware they are as they were | B15 |
| C6 | A song always opens with a full drum mix, also one whose drums you had just muted: the KordBot has no place for the mix in its files | B22 |
| C7 | With an outside clock, machines behind the KordBot that ran on its clock alone now also start and stop with it. Clock Out has a switch for each socket | B34 |

### Known, and left as ISLA made it

| ID | What | Why it is left |
|---|---|---|
| D1 | Ducking pumps on every beat, whether the track plays or not, and on a lane that isn't volume it goes back to 127, not to the lane's own value | songs that use it would sound different |
| D2 | A MIDI Start from outside plays the pattern, not the song | some play patterns under a computer and count on it |
| D3 | The internal clock's Start and Stop go out even with Clock Out off | somebody may start a machine that way |
| D4 | 32 songs, 32 projects and 64 banks are listed at most | no room for longer lists |
| D5 | Tempo changes inside a MIDI file are ignored | |
| D6 | Ratchets of 5 and 7 aren't quite even | a step has 24 ticks |
| D7 | Poly Keyboard: Latch switched off silences an arpeggio whose keys are still held | play the keys again |
| D8 | Changing a pad's note in the Drum Kit leaves hits already recorded on the old note | |
| D9 | With a Step Size of 1/32 or 1/64 and a pattern that isn't a whole number of beats, the click starts again with the pattern | |
| D10 | A card put in while the SD Card page is open can be called "Unreadable" there | the card is fine: leave the page with X and it is taken up |

Something else? [Report a bug](https://github.com/jonnosan/jtx-disk0rd/issues/new).
