import { C, axes, col, layer, mtext, numberLine, place, stage, tex } from "../../lib/viz";

// Polynomial n^k vs exponential k^n. Drag k. The y-range is 1.5 * 12^k so the polynomial always
// fits and the exponential always escapes off the top: the same picture at every k.
const X_MAX = 12;
const s = stage(document.getElementById("app")!, 1060, 700);
const k_ = col("k", C.RED_C);

const ax = axes(s, { x0: 150, x1: 950, y0: 590, y1: 140, xMax: X_MAX, yMax: 216, xTick: 2, xLabel: "n", yLabel: "steps" });
const poly = ax.curve(C.BLUE_C);
const expo = ax.curve(C.YELLOW_C);
const cross = ax.mark(C.WHITE);
const labels = layer(s);

// "k = 2" follows the marker
const kLabel = document.createElement("div");
kLabel.style.display = "flex";
kLabel.style.gap = "10px";
s.append(kLabel);
mtext(kLabel, "k", 40, { italic: true, color: C.RED_C });
mtext(kLabel, "=", 40);
const kVal = mtext(kLabel, "2", 40);

/** Largest n where k^n = n^k: beyond it the exponential wins forever. */
function crossover(k: number) {
  const g = (x: number) => x * Math.log(k) - k * Math.log(x); // sign of k^x - x^k
  for (let x = X_MAX; x > 1; x -= 0.01) {
    if (g(x) > 0 && g(x - 0.01) <= 0) {
      let lo = x - 0.01, hi = x;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (g(m) > 0 ? (hi = m) : (lo = m)); }
      return hi;
    }
  }
  return NaN;
}

function draw(k: number) {
  const yMax = 1.5 * X_MAX ** k;
  ax.setYMax(yMax);
  poly.set((n) => n ** k);
  expo.set((n) => k ** n);

  const c = crossover(k);
  cross.set(c, c ** k, `<tspan font-family="KaTeX_Math, serif" font-style="italic">n</tspan> = ${+c.toFixed(2)}`);

  // curve labels: polynomial at the right edge, exponential where it leaves the top
  labels.clear();
  place(tex(labels.el, `n^{${k_}}`, 40, C.BLUE_C), ax.px(X_MAX) + 34, ax.py(X_MAX ** k) - 6);
  const exit = Math.log(yMax) / Math.log(k);
  place(tex(labels.el, `${k_}^{n}`, 40, C.YELLOW_C), ax.px(exit) + 40, ax.py(yMax) + 12);
}

numberLine(s, {
  x0: 430, x1: 640, y: 62, min: 2, max: 5, tick: 1, step: 1, labels: true, value: 2,
  onChange: (k, mx) => {
    kVal.textContent = String(k);
    place(kLabel, mx + 16, 20, "left");
    draw(k);
  },
});
