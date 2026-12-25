"""Writes src/panel.json: the KordBot's front panel as data for the kit. Our own drawing; the places are measured from photographs of a unit (1400 wide), the prints
are the unit's, the key codes the firmware's. The screen is drawn as large as its glass allows: the real one is a quarter smaller. The maker's logos are left out."""
import json, pathlib
key = lambda code, label, x, y, w, h, **o: {"kind": "key", "id": f"k{code}", "code": code, "label": label, "x": x, "y": y, "w": w, "h": h, **o}
c = [{"kind": "pixels", "id": "screen", "label": "Screen", "x": 24, "y": 33, "w": 320, "h": 240, "width": 320, "height": 240, "palette": ["#000"]}]
CHORDS = "Maj 6 7 Maj7 9 Maj9 Maj11 Maj13 m m6 m7 mMaj7 m7♭5 m9 m11 m13 dim dim7 7♭5 7♭9 sus2 sus4 7sus2 7sus4 aug aug7 7♯5 7♯9 3tone 3tone_+9 6/9 9sus4".split()
for n, t in enumerate(CHORDS):                                                  # round: the "key" look, made round in style.css
    longest = max(map(len, t.split("_"))); c.append(key(24 + n, t.replace("_", "\n"), 66 + n % 8 * 50, 322 + n // 8 * 47.5, 42, 42, name=f"Mod key {n + 1}, {t.replace('_', ' ')}", labelSize=11 if longest > 4 else 13 if longest > 2 else 15))
for n in range(8): c.append({"kind": "encoder", "id": f"e{n + 1}", "label": f"E{n + 1}", "x": 412 + n % 4 * 103, "y": 62 + n // 4 * 88, "r": 28, "inc": 100 + n, "dec": 200 + n, "click": 300 + n, "stepPx": 6, "stepDeg": 14, "name": f"Knob E{n + 1}"})
for i, (code, label, name) in enumerate([(56, "f1", "F1: play modes"), (57, "f2", "F2: sequencer"), (58, "f3", "F3: mixer"), (59, "f4", "F4: setup"), (60, "shift", "Shift"), (61, "alt", "Alt"), (62, "✓", "Tick: confirm, start and stop"), (63, "✖", "X: back")]):
    c.append(key(code, label, 412 + i * 55.5, 238, 42, 42, name=name, labelSize=13 if len(label) > 2 else 16))
c += [key(65, "−", 856, 238, 36, 40, name="Minus arrow: down, previous", labelSize=18), key(64, "+", 906, 238, 36, 40, name="Plus arrow: up, next", labelSize=18)]
for n in range(12): c.append(key(66 + n, f"M{n + 1}", 832 + n % 6 * 99, 64 + n // 6 * 80, 60, 60, name=f"Pad M{n + 1}", labelSize=16))
NAMES = ["C", "C♯\nD♭", "D", "D♯\nE♭", "E", "F", "F♯\nG♭", "G", "G♯\nA♭", "A", "A♯\nB♭", "B"]
whites = [n for n in range(24) if len(NAMES[n % 12]) == 1]
for n in range(24):
    t = NAMES[n % 12]; o = 1 + n // 12
    if n in whites: c.append(key(n, t, 502 + whites.index(n) * 61.7, 424, 42, 104, look="pad", labelSize=16, name=f"Piano {t} {o}"))
    else: c.append(key(n, t, 502 + whites.index(n - 1) * 61.7 + 31, 324, 36, 66, look="pad", labelSize=14, name=f"Piano {t.split(chr(10))[0][0]} sharp {o}"))
data = {"device": "KordBot", "view": [0, 0, 1400, 512],
        "shapes": [{"x": 3, "y": 3, "w": 1394, "h": 506, "r": 22, "look": "body"}, {"x": 14, "y": 22, "w": 340, "h": 262, "r": 4, "look": "well"}, {"x": 954, "y": 211, "w": 390, "h": 54, "r": 27, "look": "strip", "fill": "#23262c"}],
        "texts": [{"x": 984 + i * 27.5, "y": 243, "text": "•", "size": 14, "fill": "#d2342c"} for i in range(13)] + [{"x": 1149, "y": 281, "text": "touch strip: only on the unit", "size": 12}],
        "controls": c, "rules": {"latchable": [60, 61, 63], "wheels": {f"e{n + 1}": {"inc": 100 + n, "dec": 200 + n, "most": 40} for n in range(8)}, "holdMs": 20000}}
pathlib.Path(__file__).resolve().parents[1].joinpath("src/panel.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace('{"kind"', '\n{"kind"') + "\n")
print(len(c), "controls; codes", len({k["code"] for k in c if "code" in k}))
