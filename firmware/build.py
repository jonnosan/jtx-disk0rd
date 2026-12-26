"""Builds mon.c with Apple's clang and puts it in a copy of the maker's KordBot+ file of 5 Oct 2026. Reads and writes files only.
Needs clang with its ARM target (Apple's command line tools have it). Usage: build.py kordbot-combo.bin OUT.bin"""
import hashlib, pathlib, struct, subprocess, sys, tempfile
STOCK = "9dff440bb087a93b13d405659b2564acf5e8f301f12eac634893b899cedc7600"
B, CODE = 0x08000000, 0x080F9F00
RX_POINTER, MAIN_CALL, DIN_VECTOR, MIDI_OUT, START, FLUSH, CARD_CHECK, KNOB_CALL, TICK_VECTOR, NOTE_JUMP, SESSION_CALL, NEW_CALL, PROJECT_CALL, TOOLS_KNOB, CARD_WAIT, DRIVE, DRIVE_SETTLE, DRIVE_SCSI, *SETTINGS_CALLS = 0x080F925C, 0x0800D81A, 0x080080DC, 0x0807A428, 0x08008692, 0x0800970C, 0x080054D6, 0x0800D7E0, 0x080080A4, 0x0801EE5E, 0x08074848, 0x080218EA, 0x08010A76, 0x08017A06, 0x080772BE, 0x080F3BD8, 0x080306D0, 0x0802CFA2, 0x08016034, 0x08016474, 0x0801BE32
if not __debug__: sys.exit("not with -O: the checks are asserts")
pathlib.Path(sys.argv[2]).unlink(missing_ok=True)                                   # a failed build leaves no old one behind
img = bytearray(open(sys.argv[1], "rb").read()); assert hashlib.sha256(img).hexdigest() == STOCK
here = pathlib.Path(__file__).parent
with tempfile.TemporaryDirectory() as t:
    o = pathlib.Path(t) / "mon.o"
    subprocess.run(["clang", "-target", "thumbv7em-none-eabi", "-mcpu=cortex-m4", "-mfloat-abi=soft", "-Os", "-ffreestanding", "-fno-builtin",
                    "-mno-movt", "-fno-jump-tables", "-Wall", "-Werror", "-c", str(here / "mon.c"), "-o", str(o)], check=True)
    e = o.read_bytes()
shoff, = struct.unpack_from("<I", e, 0x20); shnum, shstr = struct.unpack_from("<HH", e, 0x30)
sec = [struct.unpack_from("<10I", e, shoff + 40 * i) for i in range(shnum)]
name = lambda tab, at: e[sec[tab][4] + at:e.index(b"\0", sec[tab][4] + at)].decode()
names = [name(shstr, s[0]) for s in sec]
assert not any(s[2] & 1 and s[2] & 2 and s[5] for s in sec), "a writable variable: it would be in flash"
place, code = {}, b""
for i, s in enumerate(sec):
    if s[1] == 1 and s[2] & 2 and s[5] and not names[i].startswith(".ARM"):        # what is loaded: code and constants
        code += b"\0" * (-len(code) % 8); place[i] = len(code); code += e[s[4]:s[4] + s[5]]
code = bytearray(code)
sym = next(s for s in sec if s[1] == 2)
def symbol(n):
    nm, value, size, info, other, shndx = struct.unpack_from("<IIIBBH", e, sym[4] + 16 * n)
    return name(sym[6], nm), value, shndx
size = lambda was: int(was[17:]) if was[0] == "#" else len(was) // 2
def held(at, was):                                                                  # what the maker's file has there: the bytes, or for more than 8 "#", the start of their SHA-256, and how many
    if was[0] != "#": return bytes.fromhex(was)
    d = bytes(img[at - B:at - B + int(was[17:])]); assert hashlib.sha256(d).hexdigest()[:16] == was[1:17], hex(at); return d
def bl(at, to):
    d = to - at - 4; assert -(1 << 24) <= d < 1 << 24
    s = d >> 31 & 1; j1 = (d >> 23 & 1) ^ 1 ^ s; j2 = (d >> 22 & 1) ^ 1 ^ s
    return struct.pack("<HH", 0xF000 | s << 10 | d >> 12 & 0x3FF, 0xD000 | j1 << 13 | j2 << 11 | d >> 1 & 0x7FF)
for s in sec:
    if s[1] == 9 and s[7] in place:                                                 # relocations: our own functions and constants
        for at in range(s[4], s[4] + s[5], 8):
            off, info = struct.unpack_from("<II", e, at); n, value, shndx = symbol(info >> 8); where = place[s[7]] + off
            kind = info & 255
            if not shndx and n.startswith("fw_") and kind in (10, 30):              # a function of the maker's: its address is its name
                new = bytearray(bl(CODE + where, int(n[3:], 16)))
                if kind == 30: new[3] = new[3] & 0x2F | 0x90
                code[where:where + 4] = new; continue
            assert kind in (10, 30, 47, 48, 2) and shndx in place, (kind, symbol(info >> 8))
            if kind == 2:                                                           # a whole address in a table
                code[where:where + 4] = struct.pack("<I", CODE + place[shndx] + value + struct.unpack_from("<i", code, where)[0]); continue
            if kind in (47, 48):                                                    # movw, movt: the halves of a constant's address
                h1, h2 = struct.unpack_from("<HH", code, where)
                add = (h1 & 15) << 12 | (h1 >> 10 & 1) << 11 | (h2 >> 12 & 7) << 8 | h2 & 255
                full = CODE + place[shndx] + value + (add if add < 0x8000 else add - 0x10000)
                v = full >> 16 if kind == 48 else full & 0xFFFF
                struct.pack_into("<HH", code, where, h1 & 0xFBF0 | v >> 12 | (v >> 11 & 1) << 10, h2 & 0x8F00 | (v >> 8 & 7) << 12 | v & 255); continue
            new = bytearray(bl(CODE + where, CODE + place[shndx] + (value & ~1)))
            if kind == 30: new[3] = new[3] & 0x2F | 0x90                            # a jump, not a call
            code[where:where + 4] = new
entry = {symbol(n)[0]: CODE + place[symbol(n)[2]] + symbol(n)[1] for n in range(sym[5] // 16) if symbol(n)[2] in place}
img += b"\xFF" * (CODE - B - len(img)) + code
assert len(img) <= 0x100000
assert struct.unpack_from("<I", img, RX_POINTER - B)[0] == 0x0802C6D1 and img[MAIN_CALL - B:MAIN_CALL - B + 4] == bl(MAIN_CALL, 0x08021AD4)
struct.pack_into("<I", img, RX_POINTER - B, entry["rx"] | 1)
img[MAIN_CALL - B:MAIN_CALL - B + 4] = bl(MAIN_CALL, entry["main_hook"] & ~1)
assert struct.unpack_from("<I", img, DIN_VECTOR - B)[0] == 0x0802DDF1 and img[MIDI_OUT - B:MIDI_OUT - B + 6] == bytes.fromhex("02282de9f74f"), img[MIDI_OUT - B:MIDI_OUT - B + 6].hex()
struct.pack_into("<I", img, DIN_VECTOR - B, entry["din_isr"] | 1)
assert struct.unpack_from("<I", img, TICK_VECTOR - B)[0] == 0x0800AEA5
struct.pack_into("<I", img, TICK_VECTOR - B, entry["tick_isr"] | 1)
assert img[START - B:START - B + 4] == bl(START, 0x0800B81C)
img[START - B:START - B + 4] = bl(START, entry["start"] & ~1)
assert struct.unpack_from("<I", img, FLUSH - B)[0] == 0x08009015
struct.pack_into("<I", img, FLUSH - B, entry["flushed"] | 1)
for at, was, now in ((SESSION_CALL, 0x0801EE00, entry["session_tempo"]), (NEW_CALL, 0x0801EE00, entry["session_tempo"]), (PROJECT_CALL, 0x08079FA8, entry["project_tempo"]),
                     *((at, 0x0801E914, entry["save_settings"]) for at in SETTINGS_CALLS), (TOOLS_KNOB, 0x080214DC, 0x0802150C)):                         # the tempo knob in MIDI Tools: the stock function for notes, clock and settings
    assert img[at - B:at - B + 4] == bl(at, was), hex(at)
    img[at - B:at - B + 4] = bl(at, now & ~1)
jump = bytearray(bl(NOTE_JUMP, 0x0800AE7C)); jump[3] = jump[3] & 0x2F | 0x90; assert img[NOTE_JUMP - B:NOTE_JUMP - B + 4] == jump
jump = bytearray(bl(NOTE_JUMP, entry["note_timer"] & ~1)); jump[3] = jump[3] & 0x2F | 0x90; img[NOTE_JUMP - B:NOTE_JUMP - B + 4] = jump
jump = bytearray(bl(MIDI_OUT, entry["gate"] & ~1)); jump[3] = jump[3] & 0x2F | 0x90
img[MIDI_OUT - B:MIDI_OUT - B + 6] = jump + b"\x00\xBF"
# The maker's boot loader looks for an update on the card, and with some cards never comes back. It now goes on as if there were
# no card: "movs r0, #1; nop" for the call of check_for_update. The one change before 0x08008000.
assert img[CARD_CHECK - B:CARD_CHECK - B + 4] == bl(CARD_CHECK, 0x080048A4)
img[CARD_CHECK - B:CARD_CHECK - B + 4] = b"\x01\x20\x00\xBF"
assert img[KNOB_CALL - B:KNOB_CALL - B + 4] == bl(KNOB_CALL, 0x080170EC)
img[KNOB_CALL - B:KNOB_CALL - B + 4] = bl(KNOB_CALL, entry["knob_hook"] & ~1)
# The maker's card driver waits for 8 bytes of a card's description without an end (in practice 3 hours): a card or a contact that sends none stops the main loop.
# "adds r2, #1; bne" becomes "cmp r2, #250; blo": a quarter of a second, then its own way out for an error, and the card is tried again.
assert img[CARD_WAIT - B:CARD_WAIT - B + 4] == bytes.fromhex("0132ecd1")
img[CARD_WAIT - B:CARD_WAIT - B + 4] = bytes.fromhex("fa2aecd3")
# "USB Drive": our reading and writing in the maker's table of what the computer may ask of the card, ours for the wait around a transfer, and 1 second in the card interface's own
# timer in place of 6 minutes ("mov.w r2, #-1" becomes "#0xC00000", at 12 MHz)
for at, was, now in ((16, 0x08030FCD, "drive_read"), (20, 0x080310B9, "drive_write")):
    assert struct.unpack_from("<I", img, DRIVE + at - B)[0] == was; struct.pack_into("<I", img, DRIVE + at - B, entry[now] | 1)
assert img[DRIVE_SETTLE - B:DRIVE_SETTLE - B + 4] == bytes.fromhex("38b5054c")
jump = bytearray(bl(DRIVE_SETTLE, entry["drive_settle"] & ~1)); jump[3] = jump[3] & 0x2F | 0x90; img[DRIVE_SETTLE - B:DRIVE_SETTLE - B + 4] = jump
DRIVE_OPEN = (0x08018B04, 0x08029F78)
for at, was, now in ((DRIVE_SCSI, 0x0802CB10, "drive_scsi"), *((at, 0x080290C8, "drive_open") for at in DRIVE_OPEN)):
    assert img[at - B:at - B + 4] == bl(at, was); img[at - B:at - B + 4] = bl(at, entry[now] & ~1)
# after noting why a command failed, the maker's code returns 0, "done": it now goes where it returns -1
DRIVE_FAILED = ((0x0802CCD4, "8be7"), (0x0802CBCC, "10e0"))
for at, was in DRIVE_FAILED: assert img[at - B:at - B + 2] == bytes.fromhex(was); struct.pack_into("<H", img, at - B, 0xE000 | (0x0802CB3E - at - 4 >> 1) & 0x7FF)
DATA_TIMES = (0x08030BF4, 0x08030D8C)
for at in DATA_TIMES: assert img[at - B:at - B + 4] == bytes.fromhex("4ff0ff32"); img[at - B:at - B + 4] = bytes.fromhex("4ff44002")
# Held notes: a key's or an outside note's going out and coming in, the key itself before the stock code looks at it, the pedal, and the two places that stop a chord
NOTE_CALLS = ((0x08021EF8, 0x0801C3C8, "own_on"), (0x080222F8, 0x0801C3C8, "held_on"), (0x080223F4, 0x0801C3C8, "held_on"), (0x0801DDCC, 0x0801C3C8, "outside_on"), (0x0801DF5A, 0x0801C3C8, "held_off"),
              (0x0802355A, 0x0801C3C8, "pedal"), (0x0802316E, 0x0801C964, "chord_stop"), (0x0801DBB2, 0x0801C964, "pads_empty"))
for at, was, now in NOTE_CALLS: assert img[at - B:at - B + 4] == bl(at, was), hex(at); img[at - B:at - B + 4] = bl(at, entry[now] & ~1)
NOTE_BYTES = ((0x08021E34, "94f800b0", bl(0x08021E34, entry["key_event"] & ~1).hex()),               # ldrb.w fp, [r4]
    *((at, bl(at, 0x0801C3C8).hex(), "00bf00bf") for at in (0x08022442, 0x0802258C, 0x08022602)),         # a key's note-off, worked out again: key_first() has sent the right one
    # A single key on the Diatonic page counted as a held chord: Arp off then struck the last chord and nobody ended it, Latch off didn't stop the arpeggio. "strb r3, [r2, #4]" and "strb r6, [r3, #4]" go
    (0x0802231A, "1371", "00bf"), (0x080225B2, "1e71", "00bf"),
    # The arpeggio's note ended on the channel chosen by then. Its channel is now kept beside it, in a byte nobody uses (0x200010C9); the code around it says the same in fewer bytes
    (0x0802F064, "#22c8a38218533e1340", "9df8273084f82d3000bf63f06f038df82a008df828309df825308df829300323adf82b3005460aa8"),
    (0x0802F59E, "#f96bd1e0c503aca538", "94f82d3000bf63f07f038df828309df825308df82930002503230aa88df82a50adf82b3000bf"))
for at, was, now in NOTE_BYTES: was, now = held(at, was), bytes.fromhex(now); assert img[at - B:at - B + len(was)] == was and len(was) == len(now), hex(at); img[at - B:at - B + len(was)] = now
# The sequencer. Each line: where, the maker's bytes, ours; a name is a call of our function
def jump_to(at, to): j = bytearray(bl(at, to)); j[3] = j[3] & 0x2F | 0x90; return bytes(j)
def call(at, n): return bl(at, entry[n] & ~1)
SEQUENCER = (
    (0x080204AC, "94f8cc80b8f1000f", lambda at: call(at, "recording") + bytes.fromhex("80460028")),       # recorded only when recording() says so: keys on a polyphonic track,
    (0x080204F6, "94f8cc30002b", lambda at: call(at, "recording") + bytes.fromhex("0028")),               # keys on others,
    (0x080201A8, "95f8cc30002b", lambda at: call(at, "recording") + bytes.fromhex("0028")),               # drum pads,
    (0x080202AC, "95f8cc60002e", lambda at: call(at, "recording") + bytes.fromhex("0600")),               # chord pads,
    (0x08021F22, "97f8cc302bb1", lambda at: call(at, "recording") + bytes.fromhex("28b1")),               # drums from MIDI in
    (0x08020BF6, "#e24dbe2c1bef8f1a16", lambda at: bytes.fromhex("48464146") + call(at + 4, "write_lane") + bytes.fromhex("012300bf89f89534")),        # a knob's automation
    (0x080216DC, None, lambda at: call(at, "fresh")),                                                     # a new or another session
    (0x0801C130, None, lambda at: call(at, "song_start")),
    (0x08022702, "9e71de711e725e73", lambda at: bytes.fromhex("de801e729e729e81")),                       # X + step: velocity and ratchet too
    (0x0801E242, "d8b252b20a7038bd", lambda at: bytes.fromhex("1846") + call(at + 2, "live_step") + bytes.fromhex("38bd")),       # the step a note is recorded on: noted
    (0x0801E25A, "f3e7", lambda at: bytes.fromhex("f2e7")),
    (0x0801EC34, "#d18cbcfd7133eec712", lambda at: bytes.fromhex("42f2196214442370667000bf")),       # the same store, with the entry's address left in r4 for:
    (0x0801EC4E, None, lambda at: call(at, "live_note")),
    (0x08021040, "05eb4513", lambda at: call(at, "event_due")),
    (0x08021190, "bcf1010f", lambda at: call(at, "step_due")),
    (0x0800FE44, "#aaa31c092bea3c4d18", lambda at: bytes.fromhex("484621465246") + call(at + 6, "type_channel") + bytes.fromhex("00bf") * 4),
    (0x0802044E, "b371", lambda at: bytes.fromhex("00bf")), (0x08020454, "f371", lambda at: bytes.fromhex("00bf")),               # the step says "notes" only when the list had room:
    (0x080202CE, "9a71", lambda at: bytes.fromhex("00bf")), (0x080202D4, "da71", lambda at: bytes.fromhex("00bf")),               # the function that adds one sets it
    (0x0801ED2E, "#73c3e5b7ae0c7ac712", lambda at: bytes.fromhex("184639464246") + call(at + 6, "strip_lane") + bytes.fromhex("0de0")),           # the touch strip's automation
    # Metronome, count-in and blinking lights by the pattern's Step Size
    (0x0802F126, "#5932713973b8442214", lambda at: call(at, "beat_at") + bytes.fromhex("00283ff44eaf01380be0")),           # a click of the count-in: "cmp r0, #0; beq (none); subs r0, #1; b (click)"
    (0x0802F316, "6022", lambda at: bytes.fromhex("07e0")),                                               # metronome() looks itself whether it is a beat
    (0x0801F1D0, "074bb3f8", lambda at: jump_to(at, entry["metronome"] & ~1)),
    (0x08020D96, "03eb4303", lambda at: call(at, "count_in")), (0x08020DA4, "a4f8dc30", lambda at: bytes.fromhex("aff30080")),
    (0x0801AA0C, "b4f8d630", lambda at: call(at, "blink")), (0x0801F43A, "b5f8d630", lambda at: call(at, "blink")),                             # Tick; the pads of the patterns
    # The page of a long pattern followed what plays at every tick, so another couldn't be chosen. Now when playing comes to a page, in its first two ticks (a start passes over tick 0)
    (0x0802F1FE, "#2653ea8b818d02d624", lambda at: bytes.fromhex("b4f8d6004ff44073b0fbf3f203fb1203012b98bf84f8d420")),
    (0x08020646, "02b010bd", lambda at: jump_to(at, entry["stopped"] & ~1)),
    # Track Octave +4: the top four keys sent notes 0 to 3, and recorded them. Now 127, as on the play pages: "usat r5, #7, r5" for "and r5, r5, #127"; "mov r0, r5", not r8
    (0x08021EEC, "05f07f05", lambda at: bytes.fromhex("85f30705")), (0x08021F08, "4046", lambda at: bytes.fromhex("2846")),
    # F1 Play Channel, set while the sequencer is on, was at once the selected track's live channel, and the arpeggiator's. Now it is only kept for F1, and saved
    (0x0801020A, "#5605cd65de674f2b26", lambda at: bytes.fromhex("4c1e0f2c0fd8744b93f8cd3013b1734b1c70f2e72046") + bl(at + 22, 0x0801E558)),
)
for at, was, now in SEQUENCER:
    was = held(at, was) if was else bl(at, {0x080216DC: 0x0801F040, 0x0801C130: 0x0801EE00, 0x0801EC4E: 0x0801EBB0}[at]); now = now(at)
    assert img[at - B:at - B + len(was)] == was and len(now) == len(was), (hex(at), img[at - B:at - B + len(was)].hex(), now.hex())
    img[at - B:at - B + len(was)] = now
# ---- pads, banks and files ----
# calls that now go to a function of ours; True: a jump, not a call. (address, the maker's target, ours)
FILE_CALLS = (
    (0x0802BC78, 0x080270AC, "pads_lay"), (0x080179AC, 0x080270AC, "pads_lay"), (0x08025B2A, 0x0807A27C, "pads_back"),                # files-1
    (0x08010D4E, 0x0801F734, "library_kept", True), (0x08074E0E, 0x0801F750, "song_pads"), (0x0800FCFE, 0x08079FA8, "project_names"),   # files-2
    (0x08016B9E, 0x080743F8, 0x0807BDD8),                                       # files-3: "Save Bank (name)" uses the name as it is: the maker's string copy, not the cleaner that stops at a dot
    (0x0800FAD8, 0x08016B8C, "save_bank"), (0x08010E68, 0x08016B8C, "save_bank"), (0x0800FC88, 0x08018250, "save_project"), (0x08010FF2, 0x08018250, "save_project"),
    (0x0800F812, 0x0800F7AC, "save_sequence"), (0x080145EC, 0x0800F7AC, "save_sequence"),                                              # files-7
    (0x0801F748, 0x0807A27C, "pads_save", True), (0x0801EA92, 0x0807A27C, "pads_save", True),                                          # files-1
    (0x0801FC94, 0x0801FB4C, "editor_opens", True),                             # owners-1, owners-6: the voicing editor doesn't write the pad as it opens
    (0x0802ADD6, 0x0807BCA0, "free_name"),                                       # files-8
    (0x0801B6A8, 0x0802A784, "play_tried"),                                      # files-15
)
# bytes in place: (address, the maker's, ours, or the name of a function of ours that is called)
FILE_BYTES = (
    # files-2: a bank from a folder clears the name (r5: a folder is open; r4 + 63: the 0 that ends its place in the list): "mov r1, r4; cbz r5; adds r1, #63" before the same copy
    (0x0800FBE6, "#3e61432f6292e86c20", "2d78214605b13f3114483f226cf00df900bf00bf"),
    (0x0801FC3C, "9a78042a", "edit_diatonic"), (0x0801FBA8, "92f82020", "edit_inversion"),
    # files-7: without a card too: "cbz, to the end" on "is there a card" becomes nop; the maker's savers look themselves
    (0x0800FAD4, "13b1", "00bf"), (0x0800FC84, "13b1", "00bf"), (0x08010E64, "5bb1", "00bf"), (0x08010FEE, "5bb1", "00bf"),
    # owners-4: the last chord's record has a place for a pad's transposition. A chord played live now sets it to 0 with its kind (strb becomes strh, 5 places), a pad of roots or of notes
    # sets its own, as the other kinds do already, and ALT + pad doesn't clear it
    (0x080223B6, "3377", "b383"), (0x08022880, "2377", "a383"), (0x0801D70A, "2377", "a383"), (0x0801DC58, "1377", "9383"), (0x0801DEF6, "84f81c90", "a4f81c90"),
    (0x0801D7B2, "0122", "2288"), (0x0801D7B6, "1a77", "9a83"),
    (0x0801D9FA, "#292f11f1d28a91b836", "002334f8032caa8385f801a0ab7185f81e9005f11f02013314f8011b02f8011b9945f8d1"),
    (0x0802308A, "6277", "00bf"),
    # files-4: 60000000 / microseconds is rounded, not cut: "add.w r0, r0, r4, lsr #1" before the division. The room: 0x2001528E is r5 + 1, and the limit of 300 comes right after
    (0x0801BAA2, "#9ef188c95772693118", "6b70002c00f0f3802b4800eb5400b0fbf4f0"),
    # midi-13: transposing a MIDI file asks for 2, not 1, and then the reset leaves out volume and pan. A stop still sets them: a file may end in a fade-out
    (0x08017A98, "0122", "0222"),
    (0x0802EDC8, "#1b854d146485dffb64",
                 "b0242046002278214bf024fa204600227b214bf01ffa2046002279214bf01afa2b78012b09d12046642207214bf012fa204640220a214bf00dfa0134c02ce0d1"),
    # files-8: OK in the name editor
    (0x0801B41A, "3570002b", "name_done"),
)
for at, was, now, *is_jump in FILE_CALLS:
    make = jump_to if is_jump else bl; assert img[at - B:at - B + 4] == make(at, was), hex(at)
    img[at - B:at - B + 4] = make(at, (entry[now] if isinstance(now, str) else now) & ~1)
for at, was, now in FILE_BYTES:
    was = held(at, was); now = bl(at, entry[now] & ~1) if now in entry else bytes.fromhex(now); assert len(was) == len(now) and img[at - B:at - B + len(was)] == was, (hex(at), img[at - B:at - B + len(was)].hex())
    img[at - B:at - B + len(was)] = now
# MIDI, clock and settings: the maker's code changed in place, with no code of ours behind it
IN_PLACE = (
    # A USB packet was put together in a buffer that interrupts use too, so a note-off could be lost: now on the function's own stack ("add r0, sp, #4")
    (0x0807A462, "9748", "01a8"), (0x0807A498, "8948", "01a8"),
    # The smoothed period of another's clock: its low two bits are free for tempo_jump() ("bics r2, r3, #3; str r2, [r1]"), which is asked about each period that is far off
    (0x0802FC5E, "0b600a68002a", "33f003020a60"),
    (0x0802FD44, "#200835c0ae32487530", "1a1ad51782ea050cbceb500f03d9" + bl(0x0802FD52, entry["tempo_jump"] & ~1).hex() + "82d01ce700ebe2037ee700bf"),
    # "Saved by itself" was not true of these. The session: a track's channel; its name; Quantize, Swing and Automation; Swing on an assigned knob. The settings: Transpose
    (0x0800FEE0, "#b325275f317fc89914", "4d443544013c2c710ef062fe7fe7"),
    (0x08011264, "#f735c376d593094956", "0e4a10b5002313700d4a146878b171b10c4a04eb441002440932c85c18b1d05401330b2bf9d10020d0540df08ffce0b2bde81040fff738bf"),
    (0x0801EF06, "294b01221a70", "fff753fe00bf"), (0x0801EF16, "f9e7", "f6e7"), (0x0801EF50, "dce7", "d9e7"),
    (0x08009C0C, "#36596fc23f7f682518", "08b5c0b212f01cfc14f0ccff1df05efc08bd"), (0x080ABEE0, "1d9c0008", "0d9c0008"),
    (0x0801E768, "#cc724bb22ff6871720", "114b93f97120824203d083f8710008f0afbe7047"),
    # Ext. MIDI Control: after the choice of Split the page shows the channels as they are; and it changes its rows at once, not only with the sequencer on ("beq.w" now leads to
    # the check that was left out, just before where it went)
    (0x0801975E, "00f0fc83", "00f07f83"),
    (0x080102A2, "#35393af8049e866242", "95f84c2095f84930012c07d1934205d10e2b94bf0133013b85f84930013301324c490a61c1e9052300bf"),
    # Brightness from 3 %: below, the screen was dark, also after the next start
    (0x080ABA0C, "00", "03"),
    # Bluetooth In depended on DIN In's switch
    (0x0802D41E, "5a07", "da06"),
    # System Reset is one byte on DIN, not three
    (0x0807A4D5, "d0", "d2"),
    # The touch strip's right end is full bend, 16383
    (0x0801CF36, "#8e352a60be9ed3bb10", "b0f57e5fa8bf43f6ff70"))
for at, was, now in IN_PLACE:
    was, now = held(at, was), bytes.fromhex(now); assert len(was) == len(now) and img[at - B:at - B + len(was)] == was, hex(at); img[at - B:at - B + len(was)] = now
CLOCK_IN = (0x0802FAD4, 0x0802FDF8, 0x0802FE54, 0x0802FEB2)                         # F8, FA, FC, FB
for at in CLOCK_IN: assert img[at - B:at - B + 4] == bl(at, 0x0802741C), hex(at); img[at - B:at - B + 4] = bl(at, entry["clock_in"] & ~1)
OWN_START = 0x0801EE80
assert img[OWN_START - B:OWN_START - B + 4] == bytes.fromhex("704700bf")
jump = bytearray(bl(OWN_START, entry["own_start"] & ~1)); jump[3] = jump[3] & 0x2F | 0x90; img[OWN_START - B:OWN_START - B + 4] = jump
# The name: the call that draws the date at the start; in About the text (a literal), how much of the date, and the title's colour for the line
NAME = ((0x0800CF1E, bl(0x0800CF1E, 0x0801AD56), bl(0x0800CF1E, entry["name_line"] & ~1)), (0x080166DC, struct.pack("<I", 0x080AAC41), struct.pack("<I", entry["ABOUT"])),
        (0x08016568, bytes.fromhex("1123"), bytes.fromhex("0b23")), (0x08016570, bl(0x08016570, 0x0800DBEC), bl(0x08016570, 0x0800DC28)))
for at, was, now in NAME: assert img[at - B:at - B + len(was)] == was and len(was) == len(now), hex(at); img[at - B:at - B + len(was)] = now
# The start of the MIDI connection over USB: a pointer in the maker's table
USB_START = 0x080F9264; assert struct.unpack_from("<I", img, USB_START - B)[0] == 0x0802C841; struct.pack_into("<I", img, USB_START - B, entry["usb_start"] | 1)
# Diatonic: which chord belongs to a key. Two whole functions of the maker's now jump to ours
CHORDS = ((0x08025E04, "062908d8", "chord_type"), (0x08025E24, "062a10b5", "chord_root"))
for at, was, now in CHORDS:
    assert img[at - B:at - B + 4] == bytes.fromhex(was), hex(at); jump = bytearray(bl(at, entry[now] & ~1)); jump[3] = jump[3] & 0x2F | 0x90; img[at - B:at - B + 4] = jump
# ---- settings, MIDI and the card: the last round ---- (address, the maker's bytes, or the function called there; ours: bytes, or a function's name and what follows the call)
LAST = (
    (0x08027480, 0x08077F78, "settings_out", ""), (0x08027C02, 0x08027638, "settings_in", ""), (0x0801EF5C, "83f8e020", "metronome_kept", ""),                 # interface-3
    (0x0803111C, "4ff47a69", "", "4ff4c069"),                                   # a card that doesn't answer: "mov.w sb, #4000" becomes 1536 ms for each of the three tries of a read
    (0x0802FB98, "08bf8af80030", "clock_after_stop", "00bf"),                   # midi-5
    (0x08015E26, "03f03f039342", "room", "00bf"),                               # midi-14, notes-17
    (0x08016B48, 0x0807A350, "saved_well", ""), (0x080182DE, 0x0807A350, "saved_well", ""),            # files-11
    (0x08010B2C, 0x08010AC4, "load_sequence", ""), (0x08010A6C, 0x08010990, "project_loaded", ""), (0x0801D288, 0x08010AC4, "session_spoilt", ""),        # files-5
    # interface-8: a list holds 32 sequences, 32 projects or 64 banks. Its counter now has the number on the card, "32/40", and not that of the list: "ldr r0, [r7]" becomes "[r7, #4]"
    (0x08014726, "3868", "", "7868"), (0x08011C60, "3868", "", "7868"), (0x08011978, "dbf80000", "", "dbf80400"),
)
for at, was, n, now in LAST:
    was = bl(at, was) if isinstance(was, int) else bytes.fromhex(was); now = (call(at, n) if n else b"") + bytes.fromhex(now); assert len(was) == len(now) and img[at - B:at - B + len(was)] == was, (hex(at), img[at - B:at - B + len(was)].hex())
    img[at - B:at - B + len(was)] = now
stock = open(sys.argv[1], "rb").read(); changed = [i for i in range(len(stock)) if stock[i] != img[i]]
assert all(any(a <= i + B < a + n for a, n in ((RX_POINTER, 4), (MAIN_CALL, 4), (DIN_VECTOR, 4), (MIDI_OUT, 6), (START, 4), (FLUSH, 4), (CARD_CHECK, 4), (KNOB_CALL, 4), (TICK_VECTOR, 4), (NOTE_JUMP, 4), (SESSION_CALL, 4), (NEW_CALL, 4), (PROJECT_CALL, 4), (TOOLS_KNOB, 4), (CARD_WAIT, 4), *((at, 4) for at in SETTINGS_CALLS), (DRIVE, 24), (DRIVE_SETTLE, 4), (DRIVE_SCSI, 4), *((at, 4) for at in DRIVE_OPEN), *((at, 2) for at, _ in DRIVE_FAILED), *((at, 4) for at in DATA_TIMES), *((at, 4) for at, _, _ in NOTE_CALLS), *((at, size(was)) for at, was, _ in NOTE_BYTES),
    *((at, len(now(at))) for at, _, now in SEQUENCER),
    *((at, 4) for at, *_ in FILE_CALLS), *((at, size(was)) for at, was, _ in FILE_BYTES),
    *((at, size(was)) for at, was, _ in IN_PLACE), *((at, 4) for at in CLOCK_IN), *((at, 4 if isinstance(was, int) else len(was) // 2) for at, was, *_ in LAST), (OWN_START, 4), (USB_START, 4), *((at, 4) for at, _, _ in CHORDS), *((at, len(was)) for at, was, _ in NAME))) for i in changed), [hex(i + B) for i in changed][:4]
open(sys.argv[2], "wb").write(img)
print(f"SHA-256 {hashlib.sha256(img).hexdigest()}")
print(f"code {len(code)} bytes at {CODE:#x}; image {len(img)}; free flash left {0x100000 - len(img)}; rx {entry['rx']:#x} main {entry['main_hook']:#x}")
