# The disk0rd firmware: source

What disk0rd adds to ISLA's KordBot+ firmware of 5 October 2026, and how it is built. ISLA's own code isn't here: the build starts from their file,
`kordbot-combo.bin`, which you get from them. To put disk0rd on a KordBot you need none of this: use [the page](https://jtx-disk0rd.jamtronix.com/#firmware).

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
