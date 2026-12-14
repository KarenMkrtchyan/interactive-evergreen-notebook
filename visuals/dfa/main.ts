import { C, choices, layer, place, stage, tex } from "../../lib/viz";

// Pick a language on the left; its DFA appears, and the pick runs a few strings through it once:
// the tape highlights the current symbol, a token rides each transition, and every result
// (w ∈ L / w ∉ L) joins the list on the right. Click the same language again to re-run.

type Sym = "0" | "1";
interface Lang {
  card: string;                                   // short LaTeX for the picker
  def: string;                                    // LaTeX for the set definition at the top
  states: { id: string; label: string; x: number; y: number; accept?: boolean; loopDeg?: number }[];
  start: string;
  delta: Record<string, Record<Sym, string>>;
  words: string[];
}

const LANGS: Lang[] = [
  {
    card: "\\text{even number of 0s}",
    def: "w \\text{ has an even number of } 0\\text{s}",
    states: [{ id: "a", label: "S_1", x: 450, y: 290, accept: true }, { id: "b", label: "S_2", x: 740, y: 290 }],
    start: "a",
    delta: { a: { 0: "b", 1: "a" }, b: { 0: "a", 1: "b" } },
    words: ["1001", "010", "000", ""],
  },
  {
    card: "\\text{ends in 1}",
    def: "w \\text{ ends in } 1",
    states: [{ id: "a", label: "q_0", x: 450, y: 290 }, { id: "b", label: "q_1", x: 740, y: 290, accept: true }],
    start: "a",
    delta: { a: { 0: "a", 1: "b" }, b: { 0: "a", 1: "b" } },
    words: ["1011", "0110", "1", ""],
  },
  {
    card: "\\text{contains 11}",
    def: "w \\text{ contains } 11",
    states: [
      { id: "a", label: "q_0", x: 420, y: 290 }, { id: "b", label: "q_1", x: 600, y: 290 },
      { id: "c", label: "q_2", x: 780, y: 290, accept: true },
    ],
    start: "a",
    delta: { a: { 0: "a", 1: "b" }, b: { 0: "a", 1: "c" }, c: { 0: "c", 1: "c" } },
    words: ["0110", "1010", "111", ""],
  },
  {
    card: "\\text{starts with 0}",
    def: "w \\text{ starts with } 0",
    states: [
      { id: "a", label: "q_0", x: 460, y: 290 },
      { id: "b", label: "q_1", x: 690, y: 180, accept: true, loopDeg: -35 },
      { id: "c", label: "q_2", x: 690, y: 385, loopDeg: 35 },
    ],
    start: "a",
    delta: { a: { 0: "b", 1: "c" }, b: { 0: "b", 1: "b" }, c: { 0: "c", 1: "c" } },
    words: ["011", "0", "10", ""],
  },
  {
    card: "\\text{length divisible by 3}",
    def: "\\text{the length of } w \\text{ is a multiple of } 3",
    states: [
      { id: "a", label: "q_0", x: 460, y: 290, accept: true },
      { id: "b", label: "q_1", x: 730, y: 180 }, { id: "c", label: "q_2", x: 730, y: 400 },
    ],
    start: "a",
    delta: { a: { 0: "b", 1: "b" }, b: { 0: "c", 1: "c" }, c: { 0: "a", 1: "a" } },
    words: ["101", "11", "0110", ""],
  },
];

const s = stage(document.getElementById("app")!, 1060, 600);
const R = 50;
const STEP = 620, GAP = 160, PAUSE = 1100;
const font = `font-family="KaTeX_Main, serif"`;
const ns = "http://www.w3.org/2000/svg";
const dir = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

const scene = layer(s);            // the DFA (redrawn per language)
let svg: SVGSVGElement;
let edgeOf: Record<string, string> = {};   // "from>sym" -> edge id

function render(L: Lang) {
  scene.clear();
  edgeOf = {};
  svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "1060"); svg.setAttribute("height", "600");
  svg.style.left = "0"; svg.style.top = "0";
  scene.el.append(svg);
  place(tex(scene.el, `L = \\{\\, w \\in \\{0,1\\}^* : ${L.def} \\,\\}`, 32), 530, 55);

  const at = Object.fromEntries(L.states.map((q) => [q.id, q]));
  // group transitions by (from, to) so one arrow can carry "0, 1"
  const groups = new Map<string, Sym[]>();
  for (const q of L.states) for (const sym of ["0", "1"] as Sym[]) {
    const key = `${q.id}>${L.delta[q.id][sym]}`;
    groups.set(key, [...(groups.get(key) ?? []), sym]);
  }
  let g = `<defs>
    <marker id="hd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.GREY_A}"/></marker>
    <marker id="hdOn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.YELLOW_C}"/></marker></defs>`;
  const st = at[L.start];
  g += `<line x1="${st.x - R - 75}" y1="${st.y}" x2="${st.x - R - 3}" y2="${st.y}" stroke="${C.GREY_A}" stroke-width="3" marker-end="url(#hd)"/>`;
  g += `<text x="${st.x - R - 38}" y="${st.y - 14}" fill="${C.GREY_B}" font-size="20" text-anchor="middle" ${font}>start</text>`;

  let n = 0;
  for (const [key, syms] of groups) {
    const [f, t] = key.split(">"), a = at[f], b = at[t], id = `e${n++}`;
    let d: string, lx: number, ly: number;
    if (f === t) {
      const deg = a.loopDeg ?? -90;
      const [s1x, s1y] = dir(deg - 28), [s2x, s2y] = dir(deg + 28), [c1x, c1y] = dir(deg - 24), [c2x, c2y] = dir(deg + 24);
      d = `M ${a.x + s1x * R} ${a.y + s1y * R} C ${a.x + c1x * 175} ${a.y + c1y * 175}, ${a.x + c2x * 175} ${a.y + c2y * 175}, ${a.x + s2x * R} ${a.y + s2y * R}`;
      const [ux, uy] = dir(deg);
      lx = a.x + ux * 162; ly = a.y + uy * 162;
    } else {
      const bend = groups.has(`${t}>${f}`) ? 42 : 0;          // two-way pairs curve apart
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = dy / len, ny = -dx / len;
      const cx = (a.x + b.x) / 2 + nx * bend * 2, cy = (a.y + b.y) / 2 + ny * bend * 2;
      const toward = (p: { x: number; y: number }, qx: number, qy: number, r: number) => {
        const vx = qx - p.x, vy = qy - p.y, l = Math.hypot(vx, vy); return [p.x + (vx / l) * r, p.y + (vy / l) * r];
      };
      const [sx, sy] = toward(a, cx, cy, R), [ex, ey] = toward(b, cx, cy, R + 2);
      d = `M ${sx} ${sy} Q ${cx} ${cy}, ${ex} ${ey}`;
      lx = (a.x + b.x) / 2 + nx * (bend + 26); ly = (a.y + b.y) / 2 + ny * (bend + 26);
    }
    g += `<path id="${id}" d="${d}" fill="none" stroke="${C.GREY_A}" stroke-width="3" marker-end="url(#hd)"/>`;
    g += `<text id="${id}-l" x="${lx}" y="${ly}" fill="${C.WHITE}" font-size="28" text-anchor="middle" dominant-baseline="central" ${font}>${syms.join(", ")}</text>`;
    for (const sym of syms) edgeOf[`${f}>${sym}`] = id;
  }
  for (const q of L.states) {
    g += `<circle id="s-${q.id}" cx="${q.x}" cy="${q.y}" r="${R}" fill="transparent" stroke="${C.WHITE}" stroke-width="3"/>`;
    if (q.accept) g += `<circle cx="${q.x}" cy="${q.y}" r="${R - 8}" fill="none" stroke="${C.WHITE}" stroke-width="2.5"/>`;
  }
  g += `<circle id="token" r="10" fill="${C.YELLOW_C}" opacity="0"/>`;
  svg.innerHTML = g;
  for (const q of L.states) place(tex(scene.el, q.label, 36), q.x, q.y);
}

const $ = <T extends SVGElement>(id: string) => svg.querySelector<T>(`#${id}`)!;
function setState(L: Lang, cur: string | null) {
  for (const q of L.states) {
    $(`s-${q.id}`).setAttribute("stroke", q.id === cur ? C.YELLOW_C : C.WHITE);
    $(`s-${q.id}`).setAttribute("fill", q.id === cur ? "rgba(255,255,0,0.14)" : "transparent");
  }
}
function lightEdge(id: string | null) {
  svg.querySelectorAll<SVGPathElement>("path[id^=e]").forEach((p) => {
    const on = p.id === id;
    p.setAttribute("stroke", on ? C.YELLOW_C : C.GREY_A);
    p.setAttribute("marker-end", on ? "url(#hdOn)" : "url(#hd)");
    $(`${p.id}-l`).setAttribute("fill", on ? C.YELLOW_C : C.WHITE);
  });
}

// ---- tape, result, language list ----
const TAPE_X = 600, TAPE_Y = 492, CELL = 54;
const tape = document.createElement("div"); tape.style.display = "flex"; s.append(tape);
const resultEl = document.createElement("div"); s.append(resultEl);
const listEl = document.createElement("div");
Object.assign(listEl.style, { display: "flex", flexDirection: "column", gap: "12px" });
s.append(listEl);
place(listEl, 868, 175); listEl.style.transform = "none";
// header so the list reads as "strings we fed in and what the machine said", not "members of L"
place(tex(s, "\\text{input} \\to \\text{result}", 24, C.GREY_B), 868, 140, "left");

const label = (w: string) => (w.length ? w : "\\varepsilon");
function drawTape(w: string, head: number) {
  tape.replaceChildren();
  (w.length ? [...w] : ["ε"]).forEach((ch, i) => {
    const c = document.createElement("div");
    c.className = "m";
    Object.assign(c.style, {
      width: `${CELL}px`, height: `${CELL}px`, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: "32px", border: `2px solid ${i === head ? C.YELLOW_C : C.GREY_C}`, marginLeft: i ? "-2px" : "0",
      color: !w.length ? C.GREY_B : i < head ? C.GREY_C : C.WHITE, position: "relative", zIndex: i === head ? "1" : "0",
      background: i === head ? "rgba(255,255,0,0.12)" : "transparent",
    });
    c.textContent = ch;
    tape.append(c);
  });
  place(tape, TAPE_X, TAPE_Y);
}
function showResult(w: string, ok: boolean | null) {
  resultEl.replaceChildren();
  if (ok === null) return;
  tex(resultEl, verdict(w, ok), 34, ok ? C.GREEN_C : C.RED_C).style.position = "static";
  place(resultEl, TAPE_X, TAPE_Y + 60);
}
// "1001 → accept" reads plainly; "accept" means the run ended in an accepting state, so w ∈ L
const verdict = (w: string, ok: boolean) => `${label(w)} \\;\\to\\; \\text{${ok ? "accept" : "reject"}}`;
function addToList(w: string, ok: boolean) {
  const row = tex(listEl, verdict(w, ok), 25, ok ? C.GREEN_C : C.RED_C);
  row.style.position = "static";
  listEl.prepend(row);
}

// ---- running ----
const accepts = (L: Lang, w: string) => {
  let q = L.start; for (const ch of w) q = L.delta[q][ch as Sym];
  return !!L.states.find((x) => x.id === q)!.accept;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let runId = 0;

function ride(id: string, ms: number, my: number) {
  const path = $<SVGPathElement>(id), len = path.getTotalLength(), token = $<SVGCircleElement>("token");
  token.setAttribute("opacity", "1");
  return new Promise<void>((done) => {
    const t0 = performance.now();
    const frame = (now: number) => {
      if (my !== runId) return done();
      const k = Math.min(1, (now - t0) / ms), p = path.getPointAtLength(len * (1 - (1 - k) ** 2));
      token.setAttribute("cx", String(p.x)); token.setAttribute("cy", String(p.y));
      k < 1 ? requestAnimationFrame(frame) : done();
    };
    requestAnimationFrame(frame);
  });
}

function show(i: number) {
  runId++;
  render(LANGS[i]);
  setState(LANGS[i], LANGS[i].start);
  listEl.replaceChildren();
  showResult("", null);
  drawTape(LANGS[i].words[0], -1);
}

async function run(i: number) {
  show(i);
  const my = runId, L = LANGS[i];
  for (const w of L.words) {
    let q = L.start;
    setState(L, q); lightEdge(null); showResult(w, null); drawTape(w, w.length ? 0 : -1);
    await wait(450); if (my !== runId) return;
    for (let k = 0; k < w.length; k++) {
      drawTape(w, k);
      const id = edgeOf[`${q}>${w[k]}`];
      lightEdge(id);
      await ride(id, STEP, my); if (my !== runId) return;
      q = L.delta[q][w[k] as Sym];
      setState(L, q);
      await wait(GAP); if (my !== runId) return;
    }
    $("token").setAttribute("opacity", "0");
    lightEdge(null); drawTape(w, -1);
    const ok = !!L.states.find((x) => x.id === q)!.accept;
    showResult(w, ok); addToList(w, ok);
    await wait(PAUSE); if (my !== runId) return;
  }
}

const picker = choices(s, {
  x: 30, y: 150, width: 250, items: LANGS.map((l) => l.card), size: 24, selected: 0,
  onPick: (i) => (matchMedia("(prefers-reduced-motion: reduce)").matches ? finished(i) : run(i)),
});

/** The finished state without animation: every word's verdict listed. */
function finished(i: number) {
  show(i);
  const L = LANGS[i];
  [...L.words].reverse().forEach((w) => addToList(w, accepts(L, w)));
  const last = L.words[L.words.length - 1];
  drawTape(last, -1); showResult(last, accepts(L, last));
}

// ?lang=N&static previews a language's finished frame (for checking layouts)
const qs = new URLSearchParams(location.search);
const start = Math.min(LANGS.length - 1, +(qs.get("lang") ?? 0) || 0);
picker.select(start);
qs.has("static") ? finished(start) : show(start);
