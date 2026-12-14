// Math-diagram primitives for Notion visuals. Plain DOM + CSS, KaTeX for static formulas only.
// Rules: see the notion-viz skill. Every visual places these on a fixed-size stage.
import katex from "katex";
import "katex/dist/katex.min.css";
import "./viz.css";

/** manim palette. Use these names, never other hex values. */
export const C = {
  WHITE: "#FFFFFF", GREY_A: "#DDDDDD", GREY_B: "#BBBBBB", GREY_C: "#888888",
  BLUE_C: "#58C4DD", BLUE_E: "#1C758A", TEAL_C: "#5CD0B3", GREEN_C: "#83C167",
  YELLOW_C: "#FFFF00", GOLD_C: "#F0AC5F", RED_C: "#FC6255", PURPLE_C: "#9A72AC",
  BAR_START: "#50B6DD", BAR_END: "#FEEB00", // sampled from 3b1b's softmax bars
} as const;

type Anchor = "center" | "left" | "right" | "top" | "bottom";
const ANCHOR: Record<Anchor, string> = {
  center: "translate(-50%,-50%)", left: "translate(0,-50%)", right: "translate(-100%,-50%)",
  top: "translate(-50%,0)", bottom: "translate(-50%,-100%)",
};

/** Put an element at stage coordinates (px), anchored by its centre or an edge. */
export function place<E extends HTMLElement | SVGElement>(el: E, x: number, y: number, anchor: Anchor = "center"): E {
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.transform = ANCHOR[anchor];
  return el;
}

function div(parent: HTMLElement, cls = "", text?: string) {
  const d = document.createElement("div");
  if (cls) d.className = cls;
  if (text !== undefined) d.textContent = text;
  parent.append(d);
  return d;
}

/**
 * A fixed-size design surface (default 1060 x 662, ~3:2 like a manim frame), scaled to the
 * container's width. Lay everything out in these stage pixels.
 */
export function stage(container: HTMLElement, width = 1060, height = 662) {
  // The frame fills the whole window (= the Notion embed box). The stage keeps its fixed design
  // size and is scaled to *fit* that box ("contain": limited by width or height, whichever is
  // tighter) and centred, with black around it. Notion decides the embed's width (column, zoom,
  // mobile) and height (dragged per block), so fitting both means nothing is ever cut off.
  const frame = div(container, "viz-frame");
  const s = div(frame, "viz-stage");
  s.style.width = `${width}px`;
  s.style.height = `${height}px`;
  const fit = () => {
    const w = frame.clientWidth, h = frame.clientHeight;
    const k = Math.min(w / width, h / height);
    s.style.transform = `translate(${(w - width * k) / 2}px, ${(h - height * k) / 2}px) scale(${k})`;
  };
  new ResizeObserver(fit).observe(frame);
  fit();
  return s;
}

/**
 * A full-stage group for parts that change with the control. Call clear() then redraw into it.
 * Use it when the *structure* changes (how many loops, dots...); for changing numbers prefer .set().
 */
export function layer(s: HTMLElement) {
  const el = div(s, "layer");
  return { el, clear: () => el.replaceChildren() };
}

/** Static LaTeX (typeset once). Colour symbols with col(): tex(s, `e^{x/${col("T", C.RED_C)}}`). */
export function tex(parent: HTMLElement, latex: string, size: number, color: string = C.WHITE) {
  const el = div(parent, "tex");
  el.style.fontSize = `${size}px`;
  el.style.color = color;
  katex.render(latex, el, { throwOnError: false, displayMode: false });
  return el;
}
export const col = (s: string, color: string) => `\\textcolor{${color}}{${s}}`;

/** Plain math-font text that can change cheaply (numbers, labels). italic = KaTeX_Math (variables). */
export function mtext(parent: HTMLElement, text: string, size: number, opts: { italic?: boolean; color?: string } = {}) {
  const el = div(parent, opts.italic ? "mi" : "m", text);
  el.style.fontSize = `${size}px`;
  if (opts.color) el.style.color = opts.color;
  return el;
}

/** "+6.0" / "−5.0" with a true minus sign (U+2212), as manim typesets it. */
export const fmtSigned = (v: number, digits = 1) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(digits);
export const fmt = (v: number, digits = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(digits);

/**
 * Column vector: entries stacked between [ ] brackets. Centre at (x, y), one row every `row` px.
 * Returns set() to update the entries in place (cheap: text only).
 */
export function vector(parent: HTMLElement, o: {
  entries: string[]; x: number; y: number; row: number; size?: number; color?: string;
  padX?: number; minWidth?: number;
}) {
  const el = div(parent, "vec");
  const size = o.size ?? 46;
  const padY = o.row * 0.25;
  el.style.padding = `${padY}px ${o.padX ?? 22}px`;
  if (o.minWidth) el.style.minWidth = `${o.minWidth}px`;
  const cells = o.entries.map((e) => {
    const c = mtext(el, e, size, { color: o.color });
    c.style.height = `${o.row}px`;
    return c;
  });
  place(el, o.x, o.y);
  return {
    el,
    set(entries: string[]) { entries.forEach((e, i) => { if (cells[i].textContent !== e) cells[i].textContent = e; }); },
  };
}

/** Straight arrow with a filled head (manim's Arrow). */
export function arrow(parent: HTMLElement, x1: number, y1: number, x2: number, y2: number,
  o: { color?: string; width?: number; head?: number } = {}) {
  const color = o.color ?? C.GREY_A, w = o.width ?? 3.5, head = o.head ?? 18;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "1"); svg.setAttribute("height", "1");
  svg.style.overflow = "visible";
  svg.style.left = "0"; svg.style.top = "0";
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - head * Math.cos(ang), by = y2 - head * Math.sin(ang);
  const nx = Math.sin(ang) * head * 0.38, ny = -Math.cos(ang) * head * 0.38;
  svg.innerHTML =
    `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${color}" stroke-width="${w}"/>` +
    `<polygon points="${x2},${y2} ${bx + nx},${by + ny} ${bx - nx},${by - ny}" fill="${color}"/>`;
  parent.append(svg);
  return svg;
}

/** The dark-teal box that holds per-row formulas. (x, y) is its centre. */
export function panel(parent: HTMLElement, o: { x: number; y: number; w: number; h: number }) {
  const el = div(parent, "panel");
  el.style.width = `${o.w}px`;
  el.style.height = `${o.h}px`;
  return place(el, o.x, o.y);
}

/**
 * Horizontal bars starting at x, one per row centre in ys. set(values) sets widths as
 * value * maxWidth, so value 1 fills maxWidth (keep values in [0, 1]).
 */
export function bars(parent: HTMLElement, o: { x: number; ys: number[]; height: number; maxWidth: number; colors: string[] }) {
  const els = o.ys.map((y, i) => {
    const b = div(parent, "bar");
    b.style.height = `${o.height}px`;
    b.style.borderColor = o.colors[i];
    b.style.background = withAlpha(o.colors[i], 0.78);
    return place(b, o.x, y, "left");
  });
  return {
    set(values: number[]) { values.forEach((v, i) => { els[i].style.width = `${Math.max(v * o.maxWidth, 2)}px`; }); },
  };
}

/**
 * Number line with a draggable red triangle (the only control type for now).
 * Pointer only: click or drag anywhere on the line. onChange gets the value and the marker's x.
 * step: snap to multiples (e.g. 1 for an integer n); onChange then fires only when the value changes.
 * labels: write each tick's value under it (use for short integer ranges).
 */
export function numberLine(parent: HTMLElement, o: {
  x0: number; x1: number; y: number; min: number; max: number; tick: number;
  value: number; floor?: number; step?: number; labels?: boolean;
  onChange: (v: number, markerX: number) => void;
}) {
  const len = o.x1 - o.x0;
  const el = div(parent, "numberline");
  Object.assign(el.style, { left: `${o.x0}px`, top: `${o.y - 34}px`, width: `${len}px`, height: "52px" });
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(len)); svg.setAttribute("height", "52");
  const n = Math.round((o.max - o.min) / o.tick);
  let lines = `<line x1="0" y1="34" x2="${len}" y2="34" stroke="${C.GREY_B}" stroke-width="1.5"/>`;
  for (let i = 0; i <= n; i++) {
    const tx = (i / n) * len, h = i % 5 === 0 ? 6 : 4;
    lines += `<line x1="${tx}" y1="${34 - h}" x2="${tx}" y2="${34 + h}" stroke="${C.GREY_B}" stroke-width="1.2"/>`;
    if (o.labels) {
      lines += `<text x="${tx}" y="62" fill="${C.GREY_B}" font-size="20" text-anchor="middle" ` +
        `font-family="KaTeX_Main, serif">${+(o.min + i * o.tick).toFixed(6)}</text>`;
    }
  }
  svg.innerHTML = lines;
  el.append(svg);
  const marker = div(el, "marker");
  marker.style.top = "8px";
  // Affordance (see viz.css): wiggle with faint chevrons until first moved; grow on hover.
  const hint = div(el, "wiggle-hint", "‹›");
  hint.style.top = "2px";
  el.classList.add("idle");

  const toX = (v: number) => ((v - o.min) / (o.max - o.min)) * len;
  let last = NaN;
  const set = (v: number) => {
    if (o.step) v = Math.round(v / o.step) * o.step;
    v = Math.min(o.max, Math.max(o.floor ?? o.min, v));
    marker.style.left = hint.style.left = `${toX(v)}px`;
    if (v === last) return;
    last = v;
    o.onChange(v, o.x0 + toX(v));
  };
  const fromEvent = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    return o.min + ((e.clientX - r.left) / r.width) * (o.max - o.min);
  };
  el.addEventListener("pointerdown", (e) => {
    el.classList.remove("idle");
    el.setPointerCapture(e.pointerId); el.classList.add("dragging"); set(fromEvent(e));
  });
  el.addEventListener("pointermove", (e) => { if (el.hasPointerCapture(e.pointerId)) set(fromEvent(e)); });
  el.addEventListener("pointerup", () => el.classList.remove("dragging"));
  set(o.value);
  return { set };
}

/**
 * A column of clickable options, each a LaTeX label. Clicking one selects it (yellow) and calls
 * onPick(i), also when it is already selected (so it can mean "run again"). Pulses until first click.
 * (x, y) is the top-left corner.
 */
export function choices(parent: HTMLElement, o: {
  x: number; y: number; width: number; gap?: number; items: string[]; size?: number;
  selected?: number; onPick: (i: number) => void;
}) {
  const col = div(parent);
  Object.assign(col.style, { display: "flex", flexDirection: "column", gap: `${o.gap ?? 14}px`, width: `${o.width}px` });
  col.classList.add("choices-idle");
  place(col, o.x, o.y);
  col.style.transform = "none";
  const els = o.items.map((latex, i) => {
    const el = div(col, "choice");
    const t = tex(el, latex, o.size ?? 24);
    t.style.position = "static";
    el.addEventListener("pointerdown", () => { col.classList.remove("choices-idle"); select(i); o.onPick(i); });
    return el;
  });
  const select = (i: number) => els.forEach((el, k) => el.classList.toggle("sel", k === i));
  if (o.selected !== undefined) select(o.selected);
  return { select };
}

/**
 * Directed graph of boxed labels. Each node sits centred at (x, y); arrows run border to border.
 * Nodes with href are links that open in a new tab (needed inside a Notion embed) and grow on hover.
 * root: true gives a node the yellow highlight (e.g. the source of every reduction).
 */
export function graph(parent: HTMLElement, o: {
  nodes: { id: string; x: number; y: number; label: string; href?: string; root?: boolean }[];
  edges: [from: string, to: string][];
}) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");               // arrows go under the boxes
  svg.setAttribute("width", "1"); svg.setAttribute("height", "1");
  svg.style.left = "0"; svg.style.top = "0"; svg.style.overflow = "visible";
  parent.append(svg);

  const els: Record<string, HTMLElement> = {};
  for (const n of o.nodes) {
    const wrap = div(parent);
    const el = document.createElement(n.href ? "a" : "div");
    el.className = "gnode" + (n.root ? " root" : "");
    el.textContent = n.label;
    if (n.href) Object.assign(el, { href: n.href, target: "_blank", rel: "noopener noreferrer", title: n.href });
    wrap.append(el);
    place(wrap, n.x, n.y);
    els[n.id] = el;
  }
  // measure the boxes only once the math font has loaded, or arrows end at the wrong widths
  document.fonts.load("19px KaTeX_Main").finally(() => drawEdges());

  function drawEdges() {
  const box: Record<string, { x: number; y: number; w: number; h: number }> = {};
  for (const n of o.nodes) box[n.id] = { x: n.x, y: n.y, w: els[n.id].offsetWidth, h: els[n.id].offsetHeight };

  // point where the ray from a box's centre towards (tx, ty) leaves the box (plus a small gap)
  const exit = (b: (typeof box)[string], tx: number, ty: number, gap: number) => {
    const dx = tx - b.x, dy = ty - b.y;
    const k = Math.min((b.w / 2 + gap) / Math.abs(dx || 1e-9), (b.h / 2 + gap) / Math.abs(dy || 1e-9));
    return [b.x + dx * k, b.y + dy * k];
  };
  let s = "";
  for (const [f, t] of o.edges) {
    const a = box[f], b = box[t];
    const [x1, y1] = exit(a, b.x, b.y, 4), [x2, y2] = exit(b, a.x, a.y, 6);
    const ang = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(ang), sn = Math.sin(ang), h = 12;
    const bx = x2 - c * h, by = y2 - sn * h;
    s += `<line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" stroke="${C.GREY_C}" stroke-width="2"/>` +
      `<polygon points="${x2},${y2} ${bx + sn * h * 0.42},${by - c * h * 0.42} ${bx - sn * h * 0.42},${by + c * h * 0.42}" fill="${C.GREY_C}"/>`;
  }
  svg.innerHTML = s;
  }
}

/**
 * Boolean toggle: a box showing T or F that flips on click (pointer only, no keyboard).
 * All toggles on a stage pulse until any one of them is first clicked, then stop for good.
 * (x, y) is the centre.
 */
export function toggle(parent: HTMLElement, o: {
  x: number; y: number; size?: number; value: boolean; onChange: (v: boolean) => void;
}) {
  const size = o.size ?? 64;
  const wrap = div(parent);                     // positioned by place(); the box inside scales
  const box = div(wrap, "toggle m");
  Object.assign(box.style, { width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.62}px` });
  place(wrap, o.x, o.y);
  const stageEl = parent.closest(".viz-stage") ?? parent;
  if (!stageEl.hasAttribute("data-toggled")) stageEl.classList.add("toggles-idle");
  let value = o.value;
  const set = (v: boolean, fire = true) => {
    value = v;
    box.textContent = v ? "T" : "F";
    box.classList.toggle("on", v);
    if (fire) o.onChange(v);
  };
  box.addEventListener("pointerdown", () => {
    stageEl.classList.remove("toggles-idle");
    stageEl.setAttribute("data-toggled", "");
    set(!value);
  });
  set(value, false);
  return { set, get: () => value };
}

/**
 * One loop drawn as a circular arrow, with one dot per iteration around it and a label inside
 * (e.g. "n"). Stack loops vertically to show nesting depth. (x, y) is the centre.
 */
export function loop(parent: HTMLElement, o: {
  x: number; y: number; r: number; iterations: number; label?: string;
  labelColor?: string; dotColor?: string; italic?: boolean;
}) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "1"); svg.setAttribute("height", "1");
  svg.style.overflow = "visible";
  svg.style.left = `${o.x}px`; svg.style.top = `${o.y}px`;
  const r = o.r, gap = 0.5; // radians left open at the top for the arrowhead
  const a0 = -Math.PI / 2 + gap / 2, a1 = -Math.PI / 2 - gap / 2 + 2 * Math.PI;
  const pt = (a: number, rr = r) => [rr * Math.cos(a), rr * Math.sin(a)];
  const [sx, sy] = pt(a0), [ex, ey] = pt(a1);
  // arrowhead at the end of the arc, pointing along the clockwise tangent
  const tx = -Math.sin(a1), ty = Math.cos(a1), h = 11;
  const head = `${ex + tx * h * 0.6},${ey + ty * h * 0.6} ${ex - tx * h * 0.5 + ty * h * 0.45},${ey - ty * h * 0.5 - tx * h * 0.45} ` +
    `${ex - tx * h * 0.5 - ty * h * 0.45},${ey - ty * h * 0.5 + tx * h * 0.45}`;
  let html =
    `<path d="M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}" fill="none" stroke="${C.WHITE}" stroke-width="3"/>` +
    `<polygon points="${head}" fill="${C.WHITE}"/>`;
  const dotColor = o.dotColor ?? C.WHITE;
  for (let i = 0; i < o.iterations; i++) {
    const [dx, dy] = pt(-Math.PI / 2 + ((i + 0.5) / o.iterations) * 2 * Math.PI);
    html += `<circle cx="${dx}" cy="${dy}" r="5" fill="${dotColor}" stroke="#000" stroke-width="2"/>`;
  }
  svg.innerHTML = html;
  parent.append(svg);
  if (o.label) {
    const t = mtext(parent, o.label, r * 0.95, { italic: o.italic ?? true, color: o.labelColor });
    place(t, o.x, o.y);
    return [svg, t] as const;
  }
  return [svg] as const;
}

/**
 * 2D axes over a plot box (stage px: left x0, right x1, bottom y0, top y1) with data ranges
 * [0, xMax] x [0, yMax]. Ticks are labelled in the math font; setYMax() rescales the y axis.
 * curve(color) returns a path; set(f) samples f across x and draws it, clipped to the box.
 * mark(color) returns a dot with a dashed drop line to the x axis and an x-value label.
 */
export function axes(parent: HTMLElement, o: {
  x0: number; x1: number; y0: number; y1: number; xMax: number; yMax: number;
  xTick: number; xLabel?: string; yLabel?: string;
}) {
  const ns = "http://www.w3.org/2000/svg";
  const W = parent.clientWidth || 2000, H = parent.clientHeight || 2000;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(W)); svg.setAttribute("height", String(H));
  svg.style.left = "0"; svg.style.top = "0"; svg.style.overflow = "visible";
  parent.append(svg);
  const id = `clip${Math.random().toString(36).slice(2, 8)}`;
  const text = (x: number, y: number, s: string, anchor = "middle", color: string = C.GREY_B, size = 22) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}" font-family="KaTeX_Main, serif">${s}</text>`;
  let yMax = o.yMax;
  const px = (x: number) => o.x0 + (x / o.xMax) * (o.x1 - o.x0);
  const py = (y: number) => o.y0 - (y / yMax) * (o.y0 - o.y1);

  const staticG = document.createElementNS(ns, "g");
  let s = `<defs><clipPath id="${id}"><rect x="${o.x0}" y="${o.y1 - 2}" width="${o.x1 - o.x0}" height="${o.y0 - o.y1 + 2}"/></clipPath></defs>`;
  s += `<line x1="${o.x0}" y1="${o.y0}" x2="${o.x1 + 14}" y2="${o.y0}" stroke="${C.GREY_B}" stroke-width="2"/>`;
  s += `<line x1="${o.x0}" y1="${o.y0}" x2="${o.x0}" y2="${o.y1 - 14}" stroke="${C.GREY_B}" stroke-width="2"/>`;
  for (let x = o.xTick; x <= o.xMax + 1e-9; x += o.xTick) {
    s += `<line x1="${px(x)}" y1="${o.y0 - 6}" x2="${px(x)}" y2="${o.y0 + 6}" stroke="${C.GREY_B}" stroke-width="1.5"/>`;
    s += text(px(x), o.y0 + 32, String(+x.toFixed(6)));
  }
  if (o.xLabel) s += `<text x="${o.x1 + 24}" y="${o.y0 + 8}" fill="${C.WHITE}" font-size="30" font-style="italic" font-family="KaTeX_Math, serif">${o.xLabel}</text>`;
  if (o.yLabel) s += text(o.x0, o.y1 - 26, o.yLabel, "middle", C.WHITE, 26);
  staticG.innerHTML = s;
  svg.append(staticG);

  const yG = document.createElementNS(ns, "g");
  svg.append(yG);
  const plotG = document.createElementNS(ns, "g");
  plotG.setAttribute("clip-path", `url(#${id})`);
  svg.append(plotG);
  const overG = document.createElementNS(ns, "g");
  svg.append(overG);

  const drawY = () => {
    const raw = yMax / 5, p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((m) => m * p).find((v) => v >= raw)!;
    let g = "";
    for (let y = step; y <= yMax + 1e-9; y += step) {
      g += `<line x1="${o.x0}" y1="${py(y)}" x2="${o.x1}" y2="${py(y)}" stroke="${C.GREY_C}" stroke-opacity="0.25" stroke-width="1"/>`;
      g += `<line x1="${o.x0 - 6}" y1="${py(y)}" x2="${o.x0 + 6}" y2="${py(y)}" stroke="${C.GREY_B}" stroke-width="1.5"/>`;
      g += text(o.x0 - 14, py(y) + 7, y.toLocaleString("en-US"), "end", C.GREY_B, 20);
    }
    yG.innerHTML = g;
  };
  drawY();

  const curves: { path: SVGPathElement; f: ((x: number) => number) | null }[] = [];
  const render = (c: (typeof curves)[number]) => {
    if (!c.f) return;
    const n = 240, cap = yMax * 3;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * o.xMax, y = Math.min(c.f(x), cap);
      d += `${i ? "L" : "M"}${px(x).toFixed(1)},${py(y).toFixed(1)}`;
    }
    c.path.setAttribute("d", d);
  };
  return {
    px, py,
    setYMax(v: number) { yMax = v; drawY(); curves.forEach(render); },
    curve(color: string, width = 4) {
      const path = document.createElementNS(ns, "path");
      path.setAttribute("fill", "none"); path.setAttribute("stroke", color); path.setAttribute("stroke-width", String(width));
      plotG.append(path);
      const c = { path, f: null as ((x: number) => number) | null };
      curves.push(c);
      return { set(f: (x: number) => number) { c.f = f; render(c); } };
    },
    mark(color: string) {
      const g = document.createElementNS(ns, "g");
      overG.append(g);
      return {
        set(x: number, y: number, label: string) {
          g.innerHTML =
            `<line x1="${px(x)}" y1="${py(y)}" x2="${px(x)}" y2="${o.y0}" stroke="${color}" stroke-width="2" stroke-dasharray="6 6"/>` +
            `<circle cx="${px(x)}" cy="${py(y)}" r="8" fill="${color}" stroke="#000" stroke-width="2"/>` +
            text(px(x), o.y0 + 62, label, "middle", color, 26);
        },
      };
    },
  };
}

/** n colours blended from `from` to `to` (manim's color_gradient). */
export function gradient(n: number, from: string = C.BAR_START, to: string = C.BAR_END) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(from), b = p(to);
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return "#" + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, "0")).join("");
  });
}

function withAlpha(hex: string, a: number) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}
