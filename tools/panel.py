"""Writes src/panel.json: the KordBot's front panel as data for the kit. Our own drawing, places by eye from the unit. Key codes are the firmware's."""
import json, pathlib
key = lambda code, label, x, y, w, h, **o: {"kind": "key", "id": f"k{code}", "code": code, "label": label, "x": x, "y": y, "w": w, "h": h, **o}
c = [{"kind": "pixels", "id": "screen", "label": "Screen", "x": 30, "y": 26, "w": 304, "h": 228, "width": 320, "height": 240, "palette": ["#000"]}]
for n in range(32): c.append(key(24 + n, "", 50 + n % 8 * 38, 286 + n // 8 * 42, 28, 28, look="pad", name=f"Mod key {n + 1}"))
for n in range(8): c.append({"kind": "encoder", "id": f"e{n + 1}", "label": f"E{n + 1}", "x": 400 + n % 4 * 84, "y": 62 + n // 4 * 92, "r": 27, "inc": 100 + n, "dec": 200 + n, "click": 300 + n, "stepPx": 6, "stepDeg": 14, "name": f"Knob E{n + 1}"})
for i, (code, label, name) in enumerate([(56, "F1", "F1: play modes"), (57, "F2", "F2: sequencer"), (58, "F3", "F3: mixer"), (59, "F4", "F4: setup"), (60, "SHIFT", "Shift"), (61, "ALT", "Alt"), (62, "✓", "Tick: confirm, start and stop"), (63, "X", "X: back"), (65, "<", "Previous"), (64, ">", "Next")]):
    c.append(key(code, label, 374 + i * 35, 226, 32, 26, name=name, labelSize=9 if len(label) > 2 else 12))
for n in range(12): c.append(key(66 + n, f"M{n + 1}", 762 + n % 6 * 66, 56 + n // 6 * 62, 54, 48, look="pad", name=f"Pad M{n + 1}"))
whites = [i for i in range(24) if i % 12 not in (1, 3, 6, 8, 10)]
for i, n in enumerate(whites): c.append(key(n, "", 384 + i * 55, 386, 44, 108, name=f"Piano {'C D E F G A B'.split()[i % 7]}{1 + i // 7}"))
for n in range(24):
    if n % 12 in (1, 3, 6, 8, 10): c.append(key(n, "", 384 + [i for i, w in enumerate(whites) if w < n][-1] * 55 + 27.5, 294, 40, 60, name=f"Piano {['C', 'D', '', 'F', 'G', 'A'][[1, 3, 0, 6, 8, 10].index(n % 12)]} sharp {1 + n // 12}"))
data = {"device": "KordBot", "view": [0, 0, 1160, 460], "shapes": [{"x": 4, "y": 4, "w": 1152, "h": 452, "r": 16, "look": "body"}, {"x": 18, "y": 16, "w": 328, "h": 248, "r": 8, "look": "well"}, {"x": 735, "y": 172, "w": 390, "h": 22, "r": 11, "look": "strip", "fill": "#23272f"}],
        "texts": [{"x": 930, "y": 187, "text": "touch strip: only on the unit", "size": 11, "fill": "#9aa3b2"}], "controls": c,
        "rules": {"latchable": [60, 61, 63], "wheels": {f"e{n + 1}": {"inc": 100 + n, "dec": 200 + n, "most": 40} for n in range(8)}, "holdMs": 20000}}
data["texts"] = [t for t in data["texts"]]
pathlib.Path(__file__).resolve().parents[1].joinpath("src/panel.json").write_text(json.dumps(data, separators=(",", ":")).replace('{"kind"', '\n{"kind"') + "\n")
print(len(c), "controls; codes", len({k["code"] for k in c if "code" in k}))
