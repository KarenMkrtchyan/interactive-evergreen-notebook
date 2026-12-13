import { C, place, stage, tex } from "../../lib/viz";

// Deterministic vs non-deterministic machines, animated over time t = 0 .. f(n).
//   Deterministic: one computation path, one step per tick, ends in accept or reject at t = f(n).
//   Non-deterministic: every choice branches; all branches advance together each tick. Some
//   branches reject; the machine accepts as soon as ANY branch accepts (that path turns green).
// Loops forever with a freshly drawn tree each time. No controls: time is the parameter.

const s = stage(document.getElementById("app")!, 1060, 700);
const L = 8;                                  // f(n): number of steps
const TOP = 150, BOT = 620, dy = (BOT - TOP) / L;
const yAt = (t: number) => TOP + t * dy;
const DX = 300;                               // deterministic column
const ND = { l: 600, r: 990 };                // non-deterministic tree span
const R = 6;                                  // dot radius
const TICK = 650, HOLD = 2600;                // ms per step, pause at the end

place(tex(s, "\\text{Deterministic}", 40), DX, 70);
place(tex(s, "\\text{Non-deterministic}", 40), (ND.l + ND.r) / 2, 70);
place(tex(s, "f(n)", 34), 112, (TOP + BOT) / 2);
place(tex(s, "f(n)", 34), 520, (TOP + BOT) / 2);

const ns = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(ns, "svg");
svg.setAttribute("width", "1060"); svg.setAttribute("height", "700");
svg.style.left = "0"; svg.style.top = "0";
s.append(svg);

const font = `font-family="KaTeX_Main, serif"`;
/** Arrow from (x1,y1) to (x2,y2), stopping short of both dots. */
function arrowSvg(x1: number, y1: number, x2: number, y2: number, cls: string, t: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), sn = Math.sin(a);
  const sx = x1 + c * (R + 4), sy = y1 + sn * (R + 4), ex = x2 - c * (R + 5), ey = y2 - sn * (R + 5);
  const h = 9, bx = ex - c * h, by = ey - sn * h;
  return `<g class="reveal ${cls}" data-t="${t}" stroke="${C.GREY_A}" fill="${C.GREY_A}">` +
    `<line x1="${sx}" y1="${sy}" x2="${bx}" y2="${by}" stroke-width="2.5"/>` +
    `<polygon points="${ex},${ey} ${bx + sn * h * 0.45},${by - c * h * 0.45} ${bx - sn * h * 0.45},${by + c * h * 0.45}" stroke="none"/></g>`;
}
const dotSvg = (x: number, y: number, t: number, cls = "", fill: string = C.WHITE) =>
  `<circle class="reveal ${cls}" data-t="${t}" cx="${x}" cy="${y}" r="${R}" fill="${fill}"/>`;
const labelSvg = (x: number, y: number, t: number, text: string, color: string) =>
  `<text class="reveal" data-t="${t}" x="${x}" y="${y + 7}" fill="${color}" font-size="24" ${font}>${text}</text>`;

/** Static frame: f(n) brackets, the divider, and the deterministic chain (revealed over time). */
function staticParts() {
  let g = "";
  for (const bx of [150, 555]) {           // double-headed f(n) brackets
    g += `<line x1="${bx}" y1="${TOP}" x2="${bx}" y2="${BOT}" stroke="${C.GREY_B}" stroke-width="2"/>`;
    g += `<line x1="${bx - 12}" y1="${TOP}" x2="${bx + 12}" y2="${TOP}" stroke="${C.GREY_B}" stroke-width="2"/>`;
    g += `<line x1="${bx - 12}" y1="${BOT}" x2="${bx + 12}" y2="${BOT}" stroke="${C.GREY_B}" stroke-width="2"/>`;
  }
  g += `<line x1="470" y1="40" x2="470" y2="640" stroke="${C.GREY_C}" stroke-width="1.5"/>`;
  for (let t = 0; t <= L; t++) {
    g += dotSvg(DX, yAt(t), t);
    if (t > 0) g += arrowSvg(DX, yAt(t - 1), DX, yAt(t), "", t);
  }
  g += labelSvg(DX + 22, yAt(L), L, "accept or reject", C.WHITE);
  return g;
}

// ---- non-deterministic tree (seeded, regenerated every loop) ----
type Node = { x: number; l: number; r: number; t: number; parent: Node | null; kind: "run" | "accept" | "reject"; kids: Node[] };
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
}
function buildTree(seed: number) {
  const rand = rng(seed);
  const root: Node = { x: (ND.l + ND.r) / 2, l: ND.l, r: ND.r, t: 0, parent: null, kind: "run", kids: [] };
  let level = [root];
  for (let t = 1; t <= L; t++) {
    const next: Node[] = [];
    for (const p of level) {
      if (p.kind !== "run") continue;
      if (t >= 4 && rand() < 0.16) { p.kind = "reject"; continue; }        // this branch dies
      const w = p.r - p.l;
      const b = w < 48 ? 1 : t <= 2 ? 2 + (rand() < 0.5 ? 1 : 0) : rand() < 0.35 ? 1 : rand() < 0.7 ? 2 : 3;
      for (let i = 0; i < b; i++) {
        const l = p.l + (w * i) / b, r = p.l + (w * (i + 1)) / b;
        const kid: Node = { x: (l + r) / 2, l, r, t, parent: p, kind: "run", kids: [] };
        p.kids.push(kid); next.push(kid);
      }
    }
    level = next;
  }
  // one branch accepts early: pick a live node at t = 5 or 6 and cut its subtree
  const all: Node[] = [];
  const walk = (n: Node) => { all.push(n); n.kids.forEach(walk); };
  walk(root);
  const accT = 5 + Math.floor(rand() * 2);
  const candidates = all.filter((n) => n.t === accT && n.kind === "run");
  const acc = candidates[Math.floor(rand() * candidates.length)] ?? all.filter((n) => n.t === L)[0];
  acc.kind = "accept"; acc.kids = [];
  return { root, acc };
}

function treeSvg(seed: number) {
  const { root, acc } = buildTree(seed);
  const onPath = new Set<Node>();
  for (let n: Node | null = acc; n; n = n.parent) onPath.add(n);
  const all: Node[] = [];
  const collect = (n: Node) => { all.push(n); n.kids.forEach(collect); };
  collect(root);
  // a leaf gets a text label only if nothing on its row (or the rows it would cross) is in the way
  const clear = (n: Node, from: number, to: number) =>
    !all.some((m) => m !== n && Math.abs(m.t - n.t) <= 0 && m.x >= Math.min(from, to) && m.x <= Math.max(from, to)) &&
    Math.max(from, to) < 1010;
  const label = (n: Node, text: string, color: string, w: number) => {
    if (clear(n, n.x + 8, n.x + 14 + w)) return labelSvg(n.x + 14, yAt(n.t), n.t, text, color);
    if (clear(n, n.x - 14 - w, n.x - 8) && n.x - 14 - w > 570)   // keep clear of the f(n) bracket
      return labelSvg(n.x - 14 - w, yAt(n.t), n.t, text, color);
    return "";
  };
  // accept is the point of the picture, so it always gets a label: beside the dot if there's room,
  // otherwise just below it (accept is a leaf, so the space underneath is free of its own branch)
  const acceptLabel = (n: Node) =>
    label(n, "accept", C.GREEN_C, 70) || labelSvg(Math.min(n.x - 35, 1010 - 72), yAt(n.t) + 30, n.t, "accept", C.GREEN_C);

  let g = "";
  let rejectLabels = 0;
  const walk = (n: Node) => {
    const path = onPath.has(n) ? "path" : "";
    if (n.parent) g += arrowSvg(n.parent.x, yAt(n.parent.t), n.x, yAt(n.t), path, n.t);
    const fill = n.kind === "accept" ? C.GREEN_C : n.kind === "reject" ? C.RED_C : C.WHITE;
    g += dotSvg(n.x, yAt(n.t), n.t, path, fill);
    if (n.kind === "accept") g += acceptLabel(n);
    if (n.kind === "reject" && rejectLabels < 2) {
      const l = label(n, "reject", C.RED_C, 62);
      if (l) { g += l; rejectLabels++; }
    }
    n.kids.forEach(walk);
  };
  walk(root);
  return { g, accT: acc.t };
}

// ---- animation ----
const frame = document.createElementNS(ns, "g");
const tree = document.createElementNS(ns, "g");
const time = document.createElementNS(ns, "g");
svg.append(frame, tree, time);
frame.innerHTML = staticParts();

let seed = 7, t = 0, accT = L;
function newRun() {
  const built = treeSvg(seed++);
  tree.innerHTML = built.g;
  accT = built.accT;
  t = 0;
  svg.querySelectorAll(".reveal").forEach((e) => e.classList.remove("on"));
}
function show(step: number) {
  svg.querySelectorAll<SVGElement>(".reveal").forEach((e) => {
    if (+(e.dataset.t ?? 0) <= step) e.classList.add("on");
  });
  // once a branch accepts, its whole path turns green: the machine accepts
  const win = step >= accT;
  tree.querySelectorAll<SVGElement>(".path").forEach((e) => {
    e.setAttribute("stroke", win ? C.GREEN_C : C.GREY_A);
    if (e.tagName === "g") e.setAttribute("fill", win ? C.GREEN_C : C.GREY_A);
    if (e.tagName === "circle" && win) e.setAttribute("fill", C.GREEN_C);
  });
  const y = yAt(step);
  time.innerHTML =
    `<line x1="170" y1="${y}" x2="1010" y2="${y}" stroke="${C.YELLOW_C}" stroke-width="1.5" stroke-dasharray="6 8" opacity="0.6"/>` +
    `<text x="470" y="678" fill="${C.YELLOW_C}" font-size="28" text-anchor="middle" ${font}><tspan font-family="KaTeX_Math, serif" font-style="italic">t</tspan> = ${step}</text>`;
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
newRun();
if (reduced) {
  show(L);                                   // static final frame, no motion
} else {
  show(0);
  const tick = () => {
    if (t < L) { t++; show(t); setTimeout(tick, TICK); }
    else setTimeout(() => { newRun(); show(0); setTimeout(tick, TICK); }, HOLD);
  };
  setTimeout(tick, TICK);
}
