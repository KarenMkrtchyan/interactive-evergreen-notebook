import { C, col, mtext, place, stage, tex, toggle } from "../../lib/viz";

// SAT: click a, b, c, d to flip them between T and F; each constraint (clause) evaluates live,
// and the bottom row is all of them AND-ed together: the formula is satisfied when it is T.
type V = "a" | "b" | "c" | "d";
const vars: V[] = ["a", "b", "c", "d"];
const val: Record<V, boolean> = { a: true, b: true, c: true, d: true };

const OR = col("\\text{OR}", C.BLUE_C), NOT = col("\\text{NOT}", C.RED_C), AND = col("\\text{AND}", C.BLUE_C);
const clauses: { tex: string; holds: () => boolean }[] = [
  { tex: `a \\; ${OR} \\; (${NOT}\\; c)`, holds: () => val.a || !val.c },
  { tex: `${NOT}\\; b`, holds: () => !val.b },
  { tex: `b \\; ${OR} \\; (${NOT}\\; c) \\; ${OR} \\; (${NOT}\\; d)`, holds: () => val.b || !val.c || !val.d },
];

const s = stage(document.getElementById("app")!, 1060, 700);
const ROW = 90, rowY = (i: number) => 210 + ROW * i;   // rows for a, b, c, d
const CX = 400, RX = 1030;                             // clause left edge, result right edge

place(tex(s, "\\text{Variables:}", 38, C.GREY_B), 110, 115, "left");
place(tex(s, "\\text{Constraints:}", 38, C.GREY_B), CX - 50, 115, "left");

// variables: a  [T]
vars.forEach((v, i) => {
  place(tex(s, v, 48), 120, rowY(i), "left");
  place(tex(s, "=", 40), 175, rowY(i));
  toggle(s, { x: 245, y: rowY(i), value: val[v], onChange: (b) => { val[v] = b; update(); } });
});

// result text "= T" / "= F", coloured by value
function result(y: number, size = 40) {
  const el = document.createElement("div");
  el.style.display = "flex";
  el.style.gap = "10px";
  s.append(el);
  mtext(el, "=", size);
  const v = mtext(el, "T", size);
  place(el, RX, y, "right");
  return (b: boolean) => { v.textContent = b ? "T" : "F"; v.style.color = b ? C.GREEN_C : C.RED_C; };
}

// constraints sit on the b, c, d rows (as in the notes)
const rows = clauses.map((c, i) => {
  const y = rowY(i + 1);
  place(tex(s, `C_${i + 1}`, 32, C.GREY_B), CX - 50, y, "left");
  const t = tex(s, c.tex, 38);
  place(t, CX, y, "left");
  return { el: t, show: result(y) };
});

// all constraints together
const ALL_Y = 615;
place(tex(s, `C_1 \\; ${AND} \\; C_2 \\; ${AND} \\; C_3`, 40), CX, ALL_Y, "left");
const showAll = result(ALL_Y, 46);

function update() {
  let all = true;
  clauses.forEach((c, i) => {
    const ok = c.holds();
    all &&= ok;
    rows[i].show(ok);
    rows[i].el.style.opacity = ok ? "1" : "0.45"; // a failing constraint dims
  });
  showAll(all);
}
update();
