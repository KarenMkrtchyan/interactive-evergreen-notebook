import { C, col, place, stage, tex } from "../../lib/viz";

// DFA from Wikipedia's example: alphabet {0, 1}, accepts strings with an even number of 0s.
//   S1 (start, accepting) --0--> S2,  S2 --0--> S1,  each state loops to itself on 1.
// Animation: strings are fed one symbol at a time; a token rides each transition; when the string
// ends the result (w ∈ L / w ∉ L) joins the list on the right, building up the language.

const s = stage(document.getElementById("app")!, 1060, 700);
const ns = "http://www.w3.org/2000/svg";
const svg = document.createElementNS(ns, "svg");
svg.setAttribute("width", "1060"); svg.setAttribute("height", "700");
svg.style.left = "0"; svg.style.top = "0";
s.append(svg);
const font = `font-family="KaTeX_Main, serif"`;

place(tex(s, `L = \\{\\, w \\in \\{0,1\\}^* : w \\text{ has an even number of } 0\\text{s} \\,\\}`, 34), 530, 55);

// ---- geometry ----
const S = { S1: { x: 300, y: 330 }, S2: { x: 620, y: 330 } } as const;
type St = keyof typeof S;
const R = 56;
const pt = (c: { x: number; y: number }, deg: number, r = R) =>
  [c.x + r * Math.cos((deg * Math.PI) / 180), c.y + r * Math.sin((deg * Math.PI) / 180)];
const [a1x, a1y] = pt(S.S1, -35), [a2x, a2y] = pt(S.S2, 215);
const [b1x, b1y] = pt(S.S2, 145), [b2x, b2y] = pt(S.S1, 35);
const loop = (c: { x: number; y: number }) => {
  const [sx, sy] = pt(c, -115), [ex, ey] = pt(c, -65);
  return `M ${sx} ${sy} C ${c.x - 70} ${c.y - 175}, ${c.x + 70} ${c.y - 175}, ${ex} ${ey}`;
};
// transition table: [from][symbol] -> { to, path id }
const delta: Record<St, Record<"0" | "1", { to: St; id: string }>> = {
  S1: { "0": { to: "S2", id: "e12" }, "1": { to: "S1", id: "l1" } },
  S2: { "0": { to: "S1", id: "e21" }, "1": { to: "S2", id: "l2" } },
};
const edges: Record<string, { d: string; lx: number; ly: number; label: string }> = {
  e12: { d: `M ${a1x} ${a1y} Q 460 215, ${a2x} ${a2y}`, lx: 460, ly: 238, label: "0" },
  e21: { d: `M ${b1x} ${b1y} Q 460 445, ${b2x} ${b2y}`, lx: 460, ly: 440, label: "0" },
  l1: { d: loop(S.S1), lx: S.S1.x, ly: S.S1.y - 150, label: "1" },
  l2: { d: loop(S.S2), lx: S.S2.x, ly: S.S2.y - 150, label: "1" },
};

// ---- static diagram ----
let g = `<defs>
  <marker id="hd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.GREY_A}"/></marker>
  <marker id="hdOn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.YELLOW_C}"/></marker>
</defs>`;
g += `<line x1="175" y1="330" x2="${S.S1.x - R - 3}" y2="330" stroke="${C.GREY_A}" stroke-width="3" marker-end="url(#hd)"/>`;
g += `<text x="172" y="322" fill="${C.GREY_B}" font-size="22" text-anchor="end" ${font}>start</text>`;
for (const [id, e] of Object.entries(edges)) {
  g += `<path id="${id}" d="${e.d}" fill="none" stroke="${C.GREY_A}" stroke-width="3" marker-end="url(#hd)"/>`;
  g += `<text id="${id}-l" x="${e.lx}" y="${e.ly}" fill="${C.WHITE}" font-size="32" text-anchor="middle" ${font}>${e.label}</text>`;
}
for (const [id, c] of Object.entries(S)) {
  g += `<circle id="${id}" cx="${c.x}" cy="${c.y}" r="${R}" fill="transparent" stroke="${C.WHITE}" stroke-width="3"/>`;
}
g += `<circle cx="${S.S1.x}" cy="${S.S1.y}" r="${R - 9}" fill="none" stroke="${C.WHITE}" stroke-width="2.5"/>`; // accepting
g += `<circle id="token" r="10" fill="${C.YELLOW_C}" opacity="0"/>`;
svg.innerHTML = g;
place(tex(s, "S_1", 40), S.S1.x, S.S1.y);
place(tex(s, "S_2", 40), S.S2.x, S.S2.y);

const $ = <T extends SVGElement>(id: string) => svg.querySelector<T>(`#${id}`)!;
const token = $<SVGCircleElement>("token");

// ---- tape, result and the language list ----
const TAPE_Y = 560, CELL = 58;
const tape = document.createElement("div");
tape.style.display = "flex";
s.append(tape);
const resultEl = document.createElement("div");
s.append(resultEl);
const listEl = document.createElement("div");
Object.assign(listEl.style, { display: "flex", flexDirection: "column", gap: "12px", width: "200px" });
s.append(listEl);
place(listEl, 860, 150, "top");
listEl.style.transform = "translate(0,0)";

function drawTape(w: string, head: number) {
  tape.replaceChildren();
  const cells = w.length ? [...w] : ["ε"];
  cells.forEach((ch, i) => {
    const c = document.createElement("div");
    c.className = "m";
    Object.assign(c.style, {
      width: `${CELL}px`, height: `${CELL}px`, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: "34px", border: `2px solid ${i === head ? C.YELLOW_C : C.GREY_C}`, marginLeft: i ? "-2px" : "0",
      color: !w.length ? C.GREY_B : i < head ? C.GREY_C : C.WHITE,
      background: i === head ? "rgba(255,255,0,0.12)" : "transparent", position: "relative", zIndex: i === head ? "1" : "0",
    });
    c.textContent = ch;
    tape.append(c);
  });
  place(tape, 460, TAPE_Y);
}

function setState(st: St) {
  for (const id of ["S1", "S2"] as St[]) {
    const c = $<SVGCircleElement>(id);
    c.setAttribute("stroke", id === st ? C.YELLOW_C : C.WHITE);
    c.setAttribute("fill", id === st ? "rgba(255,255,0,0.14)" : "transparent");
  }
}
function lightEdge(id: string | null) {
  for (const e of Object.keys(edges)) {
    const on = e === id;
    $(e).setAttribute("stroke", on ? C.YELLOW_C : C.GREY_A);
    $(e).setAttribute("marker-end", on ? "url(#hdOn)" : "url(#hd)");
    $(`${e}-l`).setAttribute("fill", on ? C.YELLOW_C : C.WHITE);
  }
}
const label = (w: string) => (w.length ? w : "\\varepsilon");
function showResult(w: string, ok: boolean | null) {
  resultEl.replaceChildren();
  if (ok === null) return;
  const t = tex(resultEl, `${label(w)} ${ok ? "\\in" : "\\notin"} L`, 38, ok ? C.GREEN_C : C.RED_C);
  t.style.position = "static";
  place(resultEl, 460, TAPE_Y + 75);
}
function addToLanguage(w: string, ok: boolean) {
  const row = tex(listEl, `${label(w)} ${ok ? "\\in" : "\\notin"} L`, 30, ok ? C.GREEN_C : C.RED_C);
  row.style.position = "static";
  listEl.prepend(row);
  [...listEl.children].forEach((el, i) => ((el as HTMLElement).style.opacity = String(Math.max(0.25, 1 - i * 0.13))));
  while (listEl.children.length > 7) listEl.lastElementChild!.remove();
}

// ---- run ----
const WORDS = ["1001", "010", "", "0110", "000", "1100", "0", "10101"];
const STEP = 750, PAUSE = 1700;
const run = (w: string) => { let st: St = "S1"; for (const ch of w) st = delta[st][ch as "0" | "1"].to; return st === "S1"; };

function ride(id: string, ms: number) {
  const path = $<SVGPathElement>(id), len = path.getTotalLength();
  token.setAttribute("opacity", "1");
  return new Promise<void>((done) => {
    const t0 = performance.now();
    const frame = (now: number) => {
      const k = Math.min(1, (now - t0) / ms), p = path.getPointAtLength(len * (1 - (1 - k) ** 2));
      token.setAttribute("cx", String(p.x)); token.setAttribute("cy", String(p.y));
      k < 1 ? requestAnimationFrame(frame) : done();
    };
    requestAnimationFrame(frame);
  });
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function animate() {
  for (let i = 0; ; i = (i + 1) % WORDS.length) {
    const w = WORDS[i];
    let st: St = "S1";
    setState(st); lightEdge(null); showResult(w, null); drawTape(w, w.length ? 0 : -1);
    token.setAttribute("opacity", "0");
    await wait(500);
    for (let k = 0; k < w.length; k++) {
      drawTape(w, k);
      const tr: { to: St; id: string } = delta[st][w[k] as "0" | "1"];
      lightEdge(tr.id);
      await ride(tr.id, STEP);
      st = tr.to;
      setState(st);
      await wait(180);
    }
    token.setAttribute("opacity", "0");
    lightEdge(null);
    drawTape(w, -1);
    const ok = st === "S1";
    showResult(w, ok);
    addToLanguage(w, ok);
    await wait(PAUSE);
  }
}

// ?static shows the finished frame (also what reduced-motion visitors get)
if (matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("static")) {
  // static: the machine plus the full list of results
  setState("S1"); lightEdge(null); drawTape(WORDS[0], -1); showResult(WORDS[0], run(WORDS[0]));
  [...WORDS].reverse().forEach((w) => addToLanguage(w, run(w)));
} else {
  animate();
}
