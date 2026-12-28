import { column, type Context, type Mark } from "./model";

function level(i: number) {
  return Math.floor(Math.log2(i + 1));
}

function branch(i: number, width: number) {
  const size = 2 ** level(i);
  return width * ((i - size + 1.5) / size - .5);
}

export function heap({ diagram: d, vars, done, step }: Context) {
  const size = done ? 0 : vars.size ?? d.inputs.length;
  d.title = done ? "Sorted · Smallest to largest" : `Max heap · ${size} in heap · ${d.inputs.length - size} set aside`;
  d.inputs.forEach((point, i) => {
    point.radius = .66;
    if (i >= size) {
      point.y = done ? 0 : -1.87;
      point.tone = "mint";
      point.note ||= "✓";
      return;
    }
    point.x = branch(i, 9);
    point.y = 1.93 - level(i) * 1.32;
    if (!i) return;
    const parent = d.inputs[Math.floor((i - 1) / 2)];
    const active = !!point.note && !!parent.note;
    d.edges.push({ from: parent, to: point, tone: active ? "gold" : "blue", flow: active });
  });
  if (step.line === 7) d.title = "Move the root to the reserved position";
}

// This lesson uses the iterative 2n layout. Non-power-of-two inputs have
// leaves on two levels. Preserve tree indices instead of padding the input.
export function segments({ diagram: d, rows, step, history, done }: Context) {
  const n = d.inputs.length;
  const nodes: Mark[] = [];
  const written = new Set<number>();
  const included = new Set<number>();
  let left = n + 1, right = n * 2 - 1;
  for (const { line, locals } of history) {
    if (line === 4) written.add(n + Number(locals.i));
    if (line === 7) written.add(Number(locals.i));
    if (line === 11 && locals.l !== left) included.add(left);
    if (line === 12 && locals.r !== right) included.add(Number(locals.r));
    if (typeof locals.l === "number") left = locals.l;
    if (typeof locals.r === "number") right = locals.r;
  }
  d.title = step.line >= 9 || done ? `Interior range · #1 through #${n - 2} · Green nodes included`
    : "Segment tree · Each parent keeps the larger child";
  for (let j = 1; j < 2 * n; j++) {
    const point: Mark = j >= n ? d.inputs[j - n] : {
      key: "parent-" + j, shape: "dot", tone: written.has(j) ? "blue" : "muted",
      x: 0, y: 0, value: written.has(j) ? String(rows.tree[j]) : "–",
    };
    point.radius = .46;
    point.x = branch(j - 1, 10);
    point.y = 1.98 - level(j - 1) * 1.33;
    if (j < n) d.extras.push(point);
    if (included.has(j)) { point.tone = "mint"; point.note = "✓"; }
    if ((step.line === 6 || step.line === 7) && step.locals.i === j) {
      point.tone = "gold";
      point.note = "i";
    }
    nodes[j] = point;
    if (j > 1) d.edges.push({ from: point, to: nodes[Math.floor(j / 2)],
      tone: written.has(j) ? "blue" : "muted", flow: point.tone === "gold" });
  }
}

export function fenwick({ diagram: d, rows, vars, step }: Context) {
  d.inputs.forEach(mark => { mark.y = -1.82; });
  d.title = "Frequency tree · Each strip counts a range of digits";
  for (let j = 1; j <= 10; j++) {
    const width = j & -j;
    const x = (j - width / 2 - 5);
    const y = -.46 + Math.log2(width) * .85;
    const active = j === vars.j && step.line >= 5 && step.line <= 13;
    const label = width === 1 ? String(j - 1) : `${j - width}–${j - 1}`;
    d.extras.push({ key: "freq-" + j, shape: "tile", x, y, width: width - .08, height: .66,
      value: String(rows.tree?.[j] ?? 0), tone: active ? "gold" : "blue" });
    if (active) d.title = `tree[${j}] · Digits ${label} · Count ${rows.tree[j]}`;
    if (j % 2) d.extras.push({ key: "digits-" + j, shape: "text", tone: "muted", x: column(j - 1, 10) / 1.44,
      y: .24, value: String(j - 1) });
  }
}
