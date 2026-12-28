import { gap, type Context, type Visit } from "./model";

// Record the predecessor at the moment each tail is written. Reading the
// final tails array as a subsequence can give values in the wrong input order.
export function increasingPath(history: Visit[]) {
  const ends: number[] = [];
  const previous: number[] = [];
  for (const { line, locals, pointers } of history) {
    if (line !== 9 || typeof locals.l !== "number") continue;
    previous[pointers.i] = ends[locals.l - 1] ?? -1;
    ends[locals.l] = pointers.i;
  }
  const path: number[] = [];
  for (let i = ends.at(-1) ?? -1; i >= 0; i = previous[i]) path.unshift(i);
  return path;
}

// Carry the days behind each improved balance. A sale inherits the purchase
// that funded it, even if a later day offers a cheaper purchase.
export function trades(history: Visit[]) {
  const balances: Record<string, number> = {};
  const days: Record<string, number[]> = { buy1: [0], sell1: [], buy2: [0], sell2: [] };
  const stages = ["buy1", "sell1", "buy2", "sell2"];
  for (const { line, locals, pointers } of history) {
    for (const [i, key] of stages.entries()) {
      const balance = locals[key];
      if (typeof balance !== "number") continue;
      if (line === i + 5 && balance > balances[key]) {
        days[key] = [...(days[stages[i - 1]] ?? []), pointers.i];
      }
      balances[key] = balance;
    }
  }
  return days.sell2;
}

export function chart({ diagram: d, history, step, vars, done }: Context) {
  const stock = d.view === "prices";
  const path = stock ? trades(history) : increasingPath(history);
  const max = Math.max(1, ...step.cells);
  const first = d.inputs[0].x - .68;
  for (const level of [0, .5, 1]) {
    const y = -1.48 + level * 3;
    d.edges.push({ from: { x: first, y }, to: { x: -first, y }, tone: "muted" });
  }
  d.inputs.forEach((point, i) => {
    point.y = -1.48 + 3 * step.cells[i] / max;
    const base = { x: point.x, y: -1.48 };
    if (point.y > base.y) d.edges.push({ from: base, to: point, tone: "muted" });
    if (stock && i) d.edges.push({ from: d.inputs[i - 1], to: point, tone: "blue" });
    const position = path.indexOf(i);
    if (position >= 0) {
      point.tone = stock && position % 2 ? "purple" : "mint";
      if (stock) point.note = position % 2 ? "Sell" : "Buy";
      else if (!point.note) point.note = "✓";
    } else if (point.tone !== "gold" && path.length && !stock) point.tone = "muted";
  });
  path.forEach((i, k) => {
    if (k && (!stock || k % 2)) {
      d.edges.push({ from: d.inputs[path[k - 1]], to: d.inputs[i], tone: "mint", flow: true });
    }
  });
  if (stock) {
    const action = ["Buy 1", "Sell 1", "Buy 2", "Sell 2"][step.line - 5];
    d.title = `${action ? "Test " + action : "Price by day"} · Best profit ${vars.sell2 ?? 0}`;
  } else {
    d.title = path.length ? `${done ? "One longest path" : "Longest so far"} · ${path.map(i => step.cells[i]).join(" → ")}`
      : "Read left to right · Each next point must be higher";
  }
}

export function histogram({ diagram: d, history, step, vars, rows, done }: Context) {
  const unit = 3.25 / Math.max(1, ...step.cells);
  const bottom = -1.7;
  d.inputs.forEach((bar, i) => {
    bar.shape = "bar";
    bar.height = Math.max(.09, step.cells[i] * unit);
    bar.y = bottom + bar.height / 2;
  });
  if (d.view === "rain") {
    let total = 0;
    for (const { line, locals, pointers } of history) {
      if ((line !== 7 && line !== 11) || typeof locals.water !== "number") continue;
      const i = pointers.l ?? pointers.r;
      const depth = locals.water - total;
      total = locals.water;
      if (depth <= 0) continue;
      d.bands.push({ key: "water-" + i, x: d.inputs[i].x, y: bottom + (step.cells[i] + depth / 2) * unit,
        width: gap, height: depth * unit, tone: "water", fill: true });
      d.extras.push({ key: "depth-" + i, x: d.inputs[i].x, y: bottom + (step.cells[i] + depth) * unit + .28,
        value: "+" + depth, shape: "text", tone: "water" });
    }
    d.title = `Water collected · ${total} ${total === 1 ? "unit" : "units"}`;
  } else if (d.view === "histogram") {
    let right = 0, start = 0, best = -1;
    let rectangle: { left: number; width: number; height: number } | undefined;
    for (const { line, locals } of history) {
      if (line === 4) right = Number(locals.i);
      if (line === 7) start = Number(locals.left) + 1;
      if (line === 8 && Number(locals.best) > best) {
        best = Number(locals.best);
        rectangle = { left: start, width: right - start, height: step.cells[Number(locals.j)] };
      }
    }
    d.title = "Histogram · Each bar is one unit wide";
    if (rectangle) {
      const { left, width, height } = rectangle;
      d.title = `Best rectangle · ${width} × ${height} = ${best}`;
      d.bands.push({ key: "best", x: d.inputs[left].x + (width - 1) * gap / 2, y: bottom + height * unit / 2,
        width: width * gap, height: Math.max(.08, height * unit), tone: "mint" });
    }
  } else if (d.view === "minimums") {
    const minima = rows.values ?? [];
    d.title = `Groups of equal minima · Running sum ${vars.total ?? 0}`;
    let first = 0;
    if (rows.counts?.length === minima.length) minima.forEach((value, i) => {
      const width = rows.counts[i];
      d.bands.push({ key: "group-" + i, x: d.inputs[first].x + (width - 1) * gap / 2,
        y: bottom + value * unit / 2, width: width * gap, height: Math.max(.08, value * unit),
        tone: i % 2 ? "purple" : "mint" });
      first += width;
    });
  } else {
    d.title = `Two sorted runs · ${vars.count ?? 0} inversions`;
    d.inputs.forEach((bar, i) => {
      if (done) bar.tone = "mint";
      else if (!bar.note && i >= vars.l && i < vars.r) bar.tone = i < vars.m ? "mint" : "purple";
    });
  }
}
