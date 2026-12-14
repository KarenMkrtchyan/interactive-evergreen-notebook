# Interactive Evergreen Notebook

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

> If you can't explain a topic to someone else, you don't understand it. Take notes in public and
> pretend you are writing for the general public while learning and you will never forget a topic.
> Bonus for including visuals!

## Notes with visuals

These are my public Notion notes, and the interactive visuals embedded in them:

| Notes | Visuals |
|---|---|
| [Softmax](https://app.notion.com/p/karen-mkrtchyan/Softmax-4253355e0520809e9a1ecb0c05271463) | [Softmax with temperature](https://notion-widgets-seven-xi.vercel.app/softmax/) |
| [P v NP](https://app.notion.com/p/karen-mkrtchyan/P-v-NP-3a13355e052080e3935ef7fc595ea47d) | [P vs EXP: nested loops](https://notion-widgets-seven-xi.vercel.app/p-vs-exp/) · [Polynomial vs exponential growth](https://notion-widgets-seven-xi.vercel.app/poly-vs-exp/) · [SAT checker](https://notion-widgets-seven-xi.vercel.app/sat/) · [NP-complete reductions](https://notion-widgets-seven-xi.vercel.app/np-reductions/) · [Deterministic vs non-deterministic machines](https://notion-widgets-seven-xi.vercel.app/det-vs-nondet/) |
| DFA | [DFA: five languages, run on click](https://notion-widgets-seven-xi.vercel.app/dfa/) |
| Reduction | [Reducing SAT to Clique](https://notion-widgets-seven-xi.vercel.app/sat-clique/) |

Every visual is listed at **https://notion-widgets-seven-xi.vercel.app/**.

## How it's built

> **Motto: use the minimal-complexity tool the job needs.**

3Blue1Brown-style math visuals. Plain HTML/CSS and a small TypeScript component file
(`lib/viz.ts`), with KaTeX for static formulas. No rendering framework. Each visual is its own page
(`/softmax/`, …).

Design rules and how to build a visual: the `notion-viz` skill (`.claude/skills/notion-viz/SKILL.md`).

```
lib/viz.css      design tokens + primitive styles (palette, brackets, panel, bars, controls)
lib/viz.ts       primitives: stage, place, tex, mtext, vector, arrow, panel, bars, numberLine,
                 toggle, loop, layer, axes, graph, gradient
visuals/<slug>/  index.html + main.ts + meta.json, one folder per visual
scripts/new.mjs  npm run new -- <slug> "Title"
```

```powershell
npm install
npm run dev        # http://localhost:5173/softmax/
npm run build      # type-check + build to dist/
```

Vercel builds from this repo: every push to `main` deploys production.
Embed in Notion with `/embed` → `https://notion-widgets-seven-xi.vercel.app/<slug>/`.

`MANIM_WEB_ISSUES.md` records problems found in manim-web before we dropped it (Nov 2026), in case
they're worth filing upstream.

## License

This work is licensed under the
[Creative Commons Attribution-NonCommercial 4.0 International License](https://creativecommons.org/licenses/by-nc/4.0/)
(CC BY-NC 4.0); see [`LICENSE`](LICENSE). You may share and adapt it with attribution, but not for
commercial purposes.
