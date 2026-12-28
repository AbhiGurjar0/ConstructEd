import { gap, span, type Context } from "./model";

// Each change to a DP row belongs to the most recently visited left endpoint.
export function table({ diagram: d, history, vars, step, done }: Context) {
  const n = d.inputs.length;
  const palindrome = d.view === "palindrome";
  const size = Math.min(.77, 3.8 / n);
  let left = 0;
  const entries = new Map<number, number>();
  for (const { locals } of history) {
    if (typeof locals.l === "number") left = locals.l;
    if (Array.isArray(locals.row) && typeof locals.r === "number") {
      entries.set(left * n + locals.r, locals.row[locals.r]);
    }
  }
  d.inputs.forEach(mark => { mark.y = -1.95; });
  d.title = palindrome ? "Matching ranges · Row is start, column is end" : "Minimum cost · Row is start, column is end";
  if (palindrome && vars.l !== undefined && step.line >= 6 && !done) span(d, vars.l, vars.r, "piece", "purple", -1.95, 1.19);
  const pos = (i: number) => (i - (n - 1) / 2) * size;
  for (let r = 0; r < n; r++) {
    for (const axis of ["row", "column"]) {
      d.extras.push({ key: axis + r, shape: "text", tone: "muted", value: String(r),
        x: axis === "row" ? pos(-1) : pos(r), y: .38 - (axis === "row" ? pos(r) : pos(-1)) });
    }
    for (let l = 0; l <= r; l++) {
      const current = !done && vars.l === l && vars.r === r && step.line >= 6;
      const value = entries.get(l * n + r);
      d.extras.push({ key: "dp-" + l + "-" + r, x: pos(r), y: .38 - pos(l),
        width: size - .045, height: size - .045, shape: "tile",
        tone: current ? "gold" : value === undefined ? "muted" : "mint",
        value: value !== undefined ? String(value) : palindrome ? "0" : r - l <= 1 ? "0" : "·" });
    }
  }
}

// A winning last balloon for [l,r] is popped AFTER both smaller intervals.
// The solver only tries alternatives during the search. Replay the actual
// best choices once, when the recorded result arrives.
export function balloons({ diagram: d, history, step, vars, done }: Context) {
  const last = new Map<string, number>();
  let l = 0, k = 0;
  for (const { line, locals } of history) {
    if (line === 7) { l = Number(locals.l); k = Number(locals.k); }
    if (line === 9 && Array.isArray(locals.row) && locals.row[Number(locals.r)] === locals.gain) {
      last.set(l + "-" + locals.r, k);
    }
  }
  const order: number[] = [];
  function visit(left: number, right: number) {
    const middle = last.get(left + "-" + right);
    if (middle === undefined || middle <= left || middle >= right) return;
    visit(left, middle);
    visit(middle, right);
    order.push(middle - 1);
  }
  if (done) visit(0, d.inputs.length + 1);
  d.title = done ? "Burst order · " + order.map(i => "#" + i).join(" → ") :
    step.line >= 7 ? `Try #${k - 1} last between ${vars.l} and ${vars.r} in the padded list` : "Choose the last balloon in each interval";
  d.inputs.forEach((mark, i) => {
    mark.shape = "balloon";
    mark.y = .48 + (i % 2) * .45;
    if (done) {
      mark.pop = order.indexOf(i);
      mark.note = String(mark.pop + 1);
    } else if (!mark.note) mark.tone = i % 2 ? "purple" : "blue";
  });
  if (!done && step.line >= 6) span(d, vars.l, vars.r - 2, "interval", "purple", .45, 2.78);
}

export function coins({ diagram: d, vars, step, done }: Context) {
  const first = !done && step.line >= 4 ? vars.l : 0;
  const end = !done && step.line >= 4 ? (step.line === 4 ? vars.l + vars.size - 1 : vars.r) : d.inputs.length - 1;
  const choose = step.line === 8 ? (vars.left >= vars.right ? first : end) : -1;
  d.title = choose >= 0 ? `Pick #${choose} · Margin ${Math.max(vars.left, vars.right)}` : "Take a coin from either end";
  d.inputs.forEach((mark, i) => {
    mark.shape = "coin";
    if (i === first || i === end) {
      mark.tone = i === choose ? "mint" : "gold";
      mark.note = i === choose ? "Pick" : i === first ? "Left" : "Right";
    } else mark.tone = "muted";
  });
  span(d, first, end, "choices", "blue", 0, gap * 1.4);
  if (step.line >= 6 && !done) {
    d.extras.push({ key: "choices", x: 0, y: -1.58, shape: "text", tone: "purple",
      value: `Left ${vars.left}` + (step.line >= 7 ? `   ·   Right ${vars.right}` : "") });
  }
}
