import { C, col, layer, loop, mtext, numberLine, place, stage, tex } from "../../lib/viz";

// P vs EXP as nested loops, with the constant fixed at 2 (shown as a literal 2, not a variable).
//   n^2: 2 nested loops (fixed depth), each running n times. Growing n makes every loop longer.
//   2^n: n nested loops, each running 2 times. Growing n adds more loops (deeper nesting).
// Drag n.
const K = 2;
const N_MIN = 1, N_MAX = 6;

const s = stage(document.getElementById("app")!, 1060, 700);
const n_ = col("n", C.RED_C);
const PX = 290, EX = 770;          // column centres
const TOP = 225;                   // first loop centre

// static: column titles and the fixed-depth label
place(tex(s, `\\text{P}\\;\\;(${n_}^{${K}})`, 52), PX, 150);
place(tex(s, `\\text{EXP}\\;\\;(${K}^{${n_}})`, 52), EX, 150);
place(tex(s, `\\text{depth } ${K}`, 34), PX, TOP + 40 + 150 * (K - 1) + 88);

// everything that depends on n
const dyn = layer(s);
const nLabel = document.createElement("div");
nLabel.style.display = "flex";
nLabel.style.gap = "10px";
s.append(nLabel);
mtext(nLabel, "n", 40, { italic: true, color: C.RED_C });
mtext(nLabel, "=", 40);
const nVal = mtext(nLabel, "3", 40);

function draw(n: number) {
  dyn.clear();
  const L = dyn.el;

  // P: depth 2, each loop runs n times (red dots)
  for (let d = 0; d < K; d++) {
    loop(L, { x: PX, y: TOP + 40 + 150 * d, r: 54, iterations: n, label: "n", labelColor: C.RED_C, dotColor: C.RED_C });
  }

  // EXP: depth n, each loop runs 2 times
  const gap = 60;
  for (let d = 0; d < n; d++) loop(L, { x: EX, y: TOP + gap * d, r: 26, iterations: K, label: String(K), italic: false });
  place(tex(L, `\\text{depth } ${n_} = ${col(String(n), C.RED_C)}`, 34), EX, TOP + gap * (n - 1) + 62);

  // totals
  place(tex(L, `${n_}^{${K}} = ${col(String(n), C.RED_C)}^{${K}} = ${n ** K}`, 40), PX, 655);
  place(tex(L, `${K}^{${n_}} = ${K}^{${col(String(n), C.RED_C)}} = ${K ** n}`, 40), EX, 655);
}

numberLine(s, {
  x0: 400, x1: 660, y: 64, min: N_MIN, max: N_MAX, tick: 1, step: 1, labels: true, value: 3,
  onChange: (n, mx) => {
    nVal.textContent = String(n);
    place(nLabel, mx + 16, 22, "left");
    draw(n);
  },
});
