import { column, gap, span, type Context } from "./model";

export function matching({ diagram: d, vars, step, rows, done }: Context) {
  const n = d.inputs.length;
  if (d.view === "mirror") {
    const center = done ? rows.radius.indexOf(Math.max(...rows.radius)) : vars.i;
    const radius = done ? rows.radius[center] : step.line >= 5 ? vars.k : 1;
    d.title = center === undefined ? "Match pairs around the center" : `Center #${center} · Radius ${radius}`;
    if (center === undefined) return;
    d.inputs[center].tone = "purple";
    d.inputs[center].note = "Center";
    span(d, center - radius + 1, center + radius - 1, "pal", "purple");
    for (let k = 1; k < radius; k++) d.edges.push({ from: d.inputs[center - k], to: d.inputs[center + k],
      tone: "mint", flow: true, arch: .6 + .45 * k });
    return;
  }
  const kmp = d.view === "pattern";
  const pattern = kmp ? rows.pattern ?? [] : step.cells;
  const matched = kmp ? vars.j ?? 0 : rows.z?.[vars.i] ?? 0;
  const offset = kmp ? (vars.i ?? 0) - matched + Number(step.line >= 8)
    : vars.i ?? 0;
  const start = kmp && done && vars.found < 0 ? 0 : offset;
  d.title = kmp ? (done && vars.found < 0 ? "Pattern not found" : `Pattern 1 2 1 · ${matched} of 3 matched`)
    : `Compare with the prefix · ${matched} matched`;
  d.inputs.forEach(mark => { mark.y = .9; });
  if (kmp && done && vars.found < 0) return;
  pattern.forEach((symbol, j) => {
    const i = start + j;
    if (i >= n && !kmp) return;
    if (i >= n + 2) return;
    const point = { x: column(i, n), y: -.91 };
    d.extras.push({ ...point, key: "symbol-" + j, shape: "tile", width: .95, height: .93, value: String(symbol),
      tone: j < matched ? "mint" : "purple" });
    if (i < n && j < matched) {
      d.inputs[i].tone = "mint";
      d.edges.push({ from: d.inputs[i], to: point, tone: "mint", flow: true });
    }
  });
}

export function windowRange({ diagram: d, vars, step, history, rows, done }: Context) {
  const i = vars.i;
  if (d.view === "window") {
    const winner = (step.line >= 8 || done) && i >= 2 ? rows.q?.[0] : undefined;
    d.title = winner === undefined ? "Window of three · Slide one place right" : `Window maximum · ${step.cells[winner]} at #${winner}`;
    if (i !== undefined) span(d, Math.max(i - 2, 0), i, "window", "mint", 0, 2);
    if (winner !== undefined) {
      d.inputs[winner].tone = "mint";
      d.inputs[winner].note = "Max";
    }
  } else if (d.view === "shortest") {
    let bestStart = 0, bestEnd = -1;
    for (const { line, pointers, locals } of history) {
      if (line === 8 && pointers.i + 1 - pointers.start === locals.best) {
        bestStart = pointers.start;
        bestEnd = pointers.i;
      }
    }
    d.title = bestEnd < 0 ? "Find a slice adding up to 7 or more" : `Shortest so far · #${bestStart} to #${bestEnd}`;
    const testing = step.pointers.start !== undefined;
    span(d, testing ? step.pointers.start : bestStart, testing ? i : bestEnd, "slice", "mint");
    rows.sums?.forEach((sum, j) => d.extras.push({ key: "sum-" + j, x: column(j - .5, step.cells.length),
      y: 1.34, shape: "text", tone: "purple", value: "Σ " + sum }));
  } else if (d.view === "partition") {
    d.title = vars.target === undefined ? "Partition around a pivot" : `Target rank #${vars.target}` +
      (!done && vars.pivot !== undefined ? ` · Pivot ${vars.pivot}` : "");
    if (!done && vars.r !== undefined) span(d, vars.l, vars.r, "partition", "purple", 0, 1.94);
    if (done) { d.inputs[vars.target].tone = "mint"; d.inputs[vars.target].note = "Found"; }
    else if (step.line >= 5 && step.line <= 13) {
      const pivot = step.line === 13 ? vars.p : vars.r;
      d.inputs[pivot].tone = "purple";
      d.inputs[pivot].note = "Pivot";
      d.inputs.forEach((point, j) => {
        if (j >= vars.l && j < vars.p && step.line >= 6) point.tone = "mint";
      });
    }
  } else {
    const breaks: number[] = [0];
    for (const { line, pointers } of history) {
      if (line === 5) breaks.length = 1;
      if (line === 8) breaks.push(pointers.i);
    }
    d.title = done ? "Last trial · Final limit " + vars.low : vars.limit === undefined ? "Split into two groups"
      : `Trial limit ${vars.limit} · ${breaks.length} groups`;
    breaks.forEach((start, j) => span(d, start, (breaks[j + 1] ?? d.inputs.length) - 1,
      "group-" + j, j % 2 ? "mint" : "purple", 0, gap * 1.3));
  }
}
