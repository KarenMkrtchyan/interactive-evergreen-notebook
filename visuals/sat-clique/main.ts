import { C, place, stage, tex } from "../../lib/viz";

// SAT -> Clique reduction for
//   (x1 ∨ ¬x2 ∨ x3) ∧ (¬x1 ∨ x4) ∧ (x2 ∨ ¬x3 ∨ ¬x4)
// One node per literal, grouped by clause. Edge between two literals iff they are in different
// clauses and are not the same variable with opposite signs. The formula is satisfiable iff the
// graph has a k-clique (k = number of clauses). Everything below is computed from CLAUSES; the
// highlighted clique is the first one found, and its literals give the satisfying assignment.

type Lit = { v: number; neg: boolean };
const CLAUSES: Lit[][] = [
  [{ v: 1, neg: false }, { v: 2, neg: true }, { v: 3, neg: false }],
  [{ v: 1, neg: true }, { v: 4, neg: false }],
  [{ v: 2, neg: false }, { v: 3, neg: true }, { v: 4, neg: true }],
];

// layout: C1 along the top, C2 down the left, C3 down the right (stage px)
const POS: [number, number][][] = [
  [[390, 190], [530, 190], [670, 190]],
  [[230, 380], [300, 520]],
  [[830, 330], [800, 445], [760, 560]],
];
const BOX = [ // clause group outlines: x, y, w, h
  [335, 145, 390, 90], [178, 330, 175, 240], [705, 280, 180, 330],
];
const LABEL_AT: [number, number][] = [[530, 128], [160, 340], [905, 290]];

const nodes = CLAUSES.flatMap((cl, ci) => cl.map((lit, li) => ({ ...lit, ci, x: POS[ci][li][0], y: POS[ci][li][1] })));
type N = (typeof nodes)[number];
const compatible = (a: N, b: N) => a.ci !== b.ci && !(a.v === b.v && a.neg !== b.neg);
const edges: [N, N][] = [];
nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => compatible(a, b) && edges.push([a, b])));

// first k-clique with one literal per clause
function findClique(ci = 0, chosen: N[] = []): N[] | null {
  if (ci === CLAUSES.length) return chosen;
  for (const n of nodes.filter((m) => m.ci === ci)) {
    if (chosen.every((c) => compatible(c, n))) {
      const r = findClique(ci + 1, [...chosen, n]);
      if (r) return r;
    }
  }
  return null;
}
const clique = findClique() ?? [];
const inClique = new Set(clique);

// ---- draw ----
const s = stage(document.getElementById("app")!, 1060, 700);
const litTex = (n: Lit) => `${n.neg ? "\\neg " : ""}x_${n.v}`;
place(tex(s, CLAUSES.map((cl) => `(${cl.map(litTex).join(" \\lor ")})`).join(" \\land "), 32), 530, 55);

const ns = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(ns, "svg");
svg.setAttribute("width", "1060"); svg.setAttribute("height", "700");
svg.style.left = "0"; svg.style.top = "0";
s.append(svg);
const R = 30;
let g = "";
for (const [x, y, w, h] of BOX) {
  g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${C.GREY_C}" stroke-width="1.5" stroke-dasharray="6 6"/>`;
}
// plain edges first, clique edges on top
for (const [a, b] of edges) {
  if (inClique.has(a) && inClique.has(b)) continue;
  g += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${C.GREY_C}" stroke-width="1.6" opacity="0.75"/>`;
}
for (const [a, b] of edges) {
  if (!(inClique.has(a) && inClique.has(b))) continue;
  g += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${C.YELLOW_C}" stroke-width="4"/>`;
}
for (const n of nodes) {
  const on = inClique.has(n);
  g += `<circle cx="${n.x}" cy="${n.y}" r="${R}" fill="${on ? "#2a2a00" : "#000"}" stroke="${on ? C.YELLOW_C : C.WHITE}" stroke-width="${on ? 3.5 : 2.5}"/>`;
}
svg.innerHTML = g;
for (const n of nodes) place(tex(s, litTex(n), 26, inClique.has(n) ? C.YELLOW_C : C.WHITE), n.x, n.y);
CLAUSES.forEach((_, i) => place(tex(s, `C_${i + 1}`, 28, C.GREY_B), ...LABEL_AT[i]));

// the clique's literals, read as an assignment (variables not in the clique can be anything)
const assign = [...clique].sort((a, b) => a.v - b.v).map((n) => `x_${n.v} = \\text{${n.neg ? "F" : "T"}}`).join(",\\; ");
place(
  tex(s, `${CLAUSES.length}\\text{-clique} \\;\\Rightarrow\\; ${assign} \\;\\text{ satisfies every clause}`, 28, C.YELLOW_C),
  530, 650,
);
