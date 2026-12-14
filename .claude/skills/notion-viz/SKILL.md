---
name: notion-viz
description: Make 3Blue1Brown-style math/ML visuals for Karen's Notion notes (softmax, embeddings, attention, ...) in the interactive-evergreen-notebook repo with plain HTML/CSS + lib/viz.ts + KaTeX, then host and embed them. Use when asked to visualize a concept, turn a Notion page's static images into interactive ones, or add/edit a visual in interactive-evergreen-notebook.
---

# Notion visuals (3b1b style)

> **Motto: use the minimal-complexity tool the job needs.** Reach for something heavier only when
> the simpler tool provably can't do it, and say why.

Visuals live in the `interactive-evergreen-notebook` repo (its own git repo, not inside Claude-Context; local folder `D:\Users\narek\Documents\notion-widgets`): one folder per visual in `visuals/<slug>/`, served at `/<slug>/`,
embedded in Notion with `/embed`. Reference implementation: `visuals/softmax/main.ts` (about 50 lines).

## 0. Use the simplest tool

- **Default: DOM + CSS** through `lib/viz.ts`. Changing numbers are plain text, bars are divs. A drag
  update costs under 1 ms.
- **KaTeX only for formulas that never change**, typeset once at load. Numbers that change are
  `mtext` / `vector` text in KaTeX's fonts, so they look identical.
- **SVG** for lines, arrows, ticks, curves and 2D plots.
- **3D**: an SVG projection with drag-to-rotate first. Three.js only if that really isn't enough, and
  then labels stay HTML/KaTeX overlays (`CSS2DRenderer`) so the style rules still apply.
- **Never** a render framework (manim-web was dropped: about 12 WebGL renders per drag, 400 KB bundle;
  see `MANIM_WEB_ISSUES.md`). No React/Svelte: a visual is one static scene.

## 1. Break the concept into cores first

Read the Notion page (Notion connector) and list its **cores**: the smallest ideas that each deserve one
picture. Example: the Transformer page's cores are embedding (words → vectors), the forward pass
(matrix × vector), attention, softmax, unembedding. One visual = one core. Agree with Karen on which to build.

## 2. Static first; a control only if the formula is dynamic

- Default is a **static** scene showing the exact math: vectors with numbers, the formula, the result.
- Add **one** control only when the formula has a free parameter whose effect is the point (softmax's T),
  so you see change in input vs change in output. Controls: `numberLine` (red triangle on ticks) for a numeric parameter; `toggle` (T/F box) for booleans.
  Its affordance is built in, so don't add labels like "drag me": the marker **wiggles with faint ‹ ›
  chevrons every few seconds until it is first moved**, then never again, and it **grows 1.3× on
  hover**. It respects `prefers-reduced-motion`.
- **No keyboard interactions.** No buttons, presets, legends, captions or "try it" text unless asked.
- **Animations** (when time itself is the parameter, e.g. machines stepping): prefer **run on click** (a `choices`
  pick starts one run, then it stops; Karen found always-on loops distracting). Loop only if asked. One step per
  ~650 ms with a pause at the end; reveal parts with the `.reveal` / `.on` classes; show the clock as `t = …`;
  under `prefers-reduced-motion` show the final frame instead. See `visuals/det-vs-nondet`.

## 3. Design rules (follow exactly)

**Frame.** `stage(app, 1060, 700)`: black, fixed design size. Lay out in stage px with
`place(el, x, y, anchor)`. Keep about 30 px clear at every edge. Prefer a compact height (about 600)
when the content allows: a shorter stage means a shorter embed in the notes.

**Sizing in Notion.** A page can't set its Notion embed's size: the width follows the column (and
zoom, and mobile), and the height is whatever the block was dragged to. So `stage()` scales the design
to **fit inside** the iframe on both axes ("contain"), centred, with black around it. Never write
layout that assumes the iframe's size or aspect ratio, and never scale to width only (that clips the
bottom). Test at a short, wide size (about 700×300), phone portrait (375×640) and the design size,
and check that controls still hit-test correctly when scaled.

**Palette** (`C` in viz.ts, CSS vars in viz.css); never other colours:
- white: numbers, brackets, formulas
- `GREY_A`: arrows; `GREY_B`: ticks and axes
- `RED_C`: the parameter being varied (T), wherever it appears
- `BLUE_C`: vectors/inputs as a concept, panel border; `YELLOW_C`: highlight, the "word" side
- bars/sequences: `gradient(n)` (blue → yellow, sampled from 3b1b), fill 78% + solid edge
- panel fill `--panel-fill` (dark teal)

**Type.** All math is Computer Modern via KaTeX fonts: `tex()` for formulas, `mtext()` for changing
text (`italic: true` for variables like T, x). Sizes: vector entries 46, labels 40, `=` 52, formulas
inside a panel 22. Use `fmtSigned` for signed entries (true minus sign `−`), `toFixed(2)` for probabilities.

**Rows.** Things that line up row-by-row (vector entries, panel formulas, bars) share one
`rowY(i) = top + ROW * i` with `ROW = 73`. Never position rows independently.

**Math primitives** (add new ones to `viz.ts` + `viz.css`, never one-off in a visual):
| Primitive | Use |
|---|---|
| `vector({entries, x, y, row})` | column vector in [ ] brackets with serifs; `.set()` updates entries |
| `tex(parent, latex, size)` + `col(s, color)` | static formula; colour a symbol with `col` |
| `mtext(parent, text, size, {italic, color})` | changing text in the math font |
| `arrow(x1, y1, x2, y2)` | grey arrow with filled head |
| `panel({x, y, w, h})` | dark-teal box holding per-row formulas |
| `bars({x, ys, height, maxWidth, colors})` | horizontal bars; value 1 = maxWidth |
| `numberLine({x0, x1, y, min, max, tick, value, floor, step, labels, onChange})` | numeric control (idle wiggle + hover zoom built in); `step: 1` + `labels: true` for an integer like n |
| `toggle({x, y, size, value, onChange})` | boolean control: T/F box, click to flip; all toggles pulse until the first click, grow on hover |
| `choices({x, y, width, items, selected, onPick})` | pick one of several options (e.g. languages, examples); click runs/re-runs; pulses until first click |
| `loop({x, y, r, iterations, label, labelColor, dotColor})` | one loop: circular arrow + a dot per iteration; stack vertically for nesting depth |
| `axes({x0, x1, y0, y1, xMax, yMax, xTick, xLabel, yLabel})` | 2D plot: `.curve(color).set(f)`, `.mark(color).set(x, y, label)`, `.setYMax(v)`, `.px/.py` |
| `graph({nodes: [{id, x, y, label, href, root}], edges: [[from, to]]})` | boxed labels joined by arrows (reductions, dependencies); `href` makes a box a new-tab link (e.g. Wikipedia) |
| `layer(s)` → `{el, clear}` | group for parts whose *structure* changes with the control (how many loops); clear and redraw |

Small formulas whose numbers change (e.g. `n^k = 3^2 = 9`) may be re-typeset with `tex()` inside a
`layer` on each change (about 1 ms). Keep big static formulas typeset once.

When a new visual needs something missing (matrix, axes, dot product, heatmap...), write it as a
primitive with the same conventions: centre-anchored, stage px, `.set()` for anything that changes.
Name it after the math object (`matrix`, `axes2d`, `heatmap`). If it has variants, use options, not new names.

**Math correctness.** Consistent indices (x_1…x_N with Σ_{n=1}^{N}), numbers recomputed on every
change, and nothing overflows at the parameter extremes (bars scale so value 1 still fits).

## 4. Build

```powershell
npm run new -- <slug> "Title"     # scaffolds visuals/<slug>/ with a static scene
npm run dev                       # or preview_start "notion-widgets" (port 5174)
```

## 5. Verify

- `npx tsc --noEmit` and `npx vite build` pass.
- Preview at about 983×660, screenshot, compare against any reference image Karen gave.
- Drive the control with pointer events and check both extremes (layout fits, numbers right).
  To time it, measure the handler per move (softmax: about 0.7 ms). The preview pane throttles
  animation frames when hidden, so frame timings from it are meaningless.

## 6. Ship

- Repo: public `github.com/KarenMkrtchyan/interactive-evergreen-notebook` (CC BY-NC 4.0), branch `main`. Vercel project
  `notion-widgets` (name kept so embed URLs never change; `prj_ONlBBZfZnyddDWLSzyie5oAdlwF5`, scope `karen-51cc`,
  `team_NQogtyZVaMnOx0RtpWJMbv2w`) builds from that repo: **pushing to `main` deploys production**.
  Commit and push only when Karen asks; a push is a deploy.
- Fallback if the Git link is broken: `create_deployment` (framework `vite`, build `npm run build`,
  output `dist`, target `production`). Unchanged files can be referenced by `{file, sha, size}` (sha1).
  If it returns 403, call `authorize_team_access` and give Karen the link (it expires in 10 minutes).
- **Public URL: `https://notion-widgets-seven-xi.vercel.app/<slug>/`.** The `*-karen-51cc.vercel.app`
  aliases are behind Vercel login, so never embed those.
- Confirm live with `curl` (the bundle hash matches the local build). The browser pane can't open vercel.app.
- Embed with `notion-update-page` → `insert_content` of
  `<embed source="https://notion-widgets-seven-xi.vercel.app/<slug>/"></embed>` next to (not
  replacing) the image it upgrades, unless Karen says to replace it.
- **List it in `README.md`'s "Notes with visuals" table**: add the visual to its notes page's row, or
  a new row for a new page (the public Notion URL is `https://app.notion.com/p/karen-mkrtchyan/<Title>-<id>`;
  only list pages Karen has made public).
