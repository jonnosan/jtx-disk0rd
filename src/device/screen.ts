/** The unit's screen for the kit: its 13-bit colours as shades of a palette that grows as colours turn up. 0 is black. */
import { Pixels } from "jtx-panel-kit/src/core/pixels.js";
import { HEIGHT, rgb, WIDTH, type Piece } from "./protocol.js";

const css = (c: number) => `#${rgb(c).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
export class UnitScreen {
  readonly pixels = new Pixels(WIDTH, HEIGHT);
  palette: string[] = ["#000000"];
  /** more colours came than the palette holds: some are drawn as their nearest */
  over = false;
  private shade = new Map<number, number>([[0, 0]]);
  private colours = [0];

  /** Forgets every colour (a new theme): what follows must be the whole screen. */
  reset() {
    this.over = false;
    this.palette = ["#000000"];
    this.shade = new Map([[0, 0]]);
    this.colours = [0];
  }
  private of(c: number) {
    const known = this.shade.get(c);
    if (known !== undefined) return known;
    let n = this.colours.length;
    if (n < 256) {
      this.colours.push(c);
      this.palette = [...this.palette, css(c)];
    } else {
      this.over = true;
      const want = rgb(c);
      let best = Infinity;
      this.colours.forEach((k, i) => {
        const d = rgb(k).reduce((a, v, j) => a + (v - want[j]!) ** 2, 0);
        if (d < best) (best = d), (n = i);
      });
    }
    this.shade.set(c, n);
    return n;
  }
  /** Returns true if the palette grew: the panel's data has to be given anew. */
  put(p: Piece) {
    const before = this.palette;
    this.pixels.put({ x: p.x, y: p.y, w: p.w, h: p.h }, Uint8Array.from(p.pixels, (c) => this.of(c)));
    return before !== this.palette;
  }
}
