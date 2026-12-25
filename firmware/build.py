"""Builds mon.c with Apple's clang and puts it in a copy of the maker's KordBot+ file of 5 Oct 2026. Reads and writes files only.
Needs clang with its ARM target (Apple's command line tools have it). Usage: build.py kordbot-combo.bin OUT.bin"""
import hashlib, pathlib, struct, subprocess, sys, tempfile
STOCK = "9dff440bb087a93b13d405659b2564acf5e8f301f12eac634893b899cedc7600"
B, CODE = 0x08000000, 0x080F9F00
RX_POINTER, MAIN_CALL, DIN_VECTOR, MIDI_OUT, START, FLUSH, CARD_CHECK, KNOB_CALL, TICK_VECTOR, NOTE_JUMP, SESSION_CALL, NEW_CALL, PROJECT_CALL, TOOLS_KNOB, CARD_WAIT, *SETTINGS_CALLS = 0x080F925C, 0x0800D81A, 0x080080DC, 0x0807A428, 0x08008692, 0x0800970C, 0x080054D6, 0x0800D7E0, 0x080080A4, 0x0801EE5E, 0x08074848, 0x080218EA, 0x08010A76, 0x08017A06, 0x080772BE, 0x08016034, 0x08016474, 0x0801BE32
if not __debug__: sys.exit("not with -O: the checks are asserts")
pathlib.Path(sys.argv[2]).unlink(missing_ok=True)                                   # a failed build leaves no old one behind
img = bytearray(open(sys.argv[1], "rb").read()); assert hashlib.sha256(img).hexdigest() == STOCK
here = pathlib.Path(__file__).parent
with tempfile.TemporaryDirectory() as t:
    o = pathlib.Path(t) / "mon.o"
    subprocess.run(["clang", "-target", "thumbv7em-none-eabi", "-mcpu=cortex-m4", "-mfloat-abi=soft", "-Os", "-ffreestanding", "-fno-builtin",
                    "-fno-jump-tables", "-Wall", "-Werror", "-c", str(here / "mon.c"), "-o", str(o)], check=True)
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
def bl(at, to):
    d = to - at - 4; assert -(1 << 24) <= d < 1 << 24
    s = d >> 31 & 1; j1 = (d >> 23 & 1) ^ 1 ^ s; j2 = (d >> 22 & 1) ^ 1 ^ s
    return struct.pack("<HH", 0xF000 | s << 10 | d >> 12 & 0x3FF, 0xD000 | j1 << 13 | j2 << 11 | d >> 1 & 0x7FF)
for s in sec:
    if s[1] == 9 and s[7] in place:                                                 # relocations: our own functions and constants
        for at in range(s[4], s[4] + s[5], 8):
            off, info = struct.unpack_from("<II", e, at); _, value, shndx = symbol(info >> 8); where = place[s[7]] + off
            kind = info & 255; assert kind in (10, 30, 47, 48, 2) and shndx in place, (kind, symbol(info >> 8))
            if kind == 2:                                                           # a whole address in a table
                code[where:where + 4] = struct.pack("<I", CODE + place[shndx] + value + struct.unpack_from("<I", code, where)[0]); continue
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
stock = open(sys.argv[1], "rb").read(); changed = [i for i in range(len(stock)) if stock[i] != img[i]]
assert all(any(a <= i + B < a + n for a, n in ((RX_POINTER, 4), (MAIN_CALL, 4), (DIN_VECTOR, 4), (MIDI_OUT, 6), (START, 4), (FLUSH, 4), (CARD_CHECK, 4), (KNOB_CALL, 4), (TICK_VECTOR, 4), (NOTE_JUMP, 4), (SESSION_CALL, 4), (NEW_CALL, 4), (PROJECT_CALL, 4), (TOOLS_KNOB, 4), (CARD_WAIT, 4), *((at, 4) for at in SETTINGS_CALLS))) for i in changed)
open(sys.argv[2], "wb").write(img)
print(f"SHA-256 {hashlib.sha256(img).hexdigest()}")
print(f"code {len(code)} bytes at {CODE:#x}; image {len(img)}; free flash left {0x100000 - len(img)}; rx {entry['rx']:#x} main {entry['main_hook']:#x}")
