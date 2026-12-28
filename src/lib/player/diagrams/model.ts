import type { ArrayView, Lesson, Snapshot } from "@/lib/lesson/schema";

export type Point = { x: number; y: number };
export type Tone = "blue" | "mint" | "gold" | "muted" | "purple" | "red" | "water";
export type Mark = Point & {
  key: string;
  index?: number;
  shape: "dot" | "bar" | "tile" | "balloon" | "coin" | "text";
  tone: Tone;
  value: string;
  note?: string;
  height?: number;
  width?: number;
  /** Larger dot radius so labels stay readable on top of the circle. */
  radius?: number;
  pop?: number;
};
export type Band = Point & { key: string; width: number; height: number; tone: Tone; fill?: boolean };
export type Edge = { from: Point; to: Point; tone: Tone; flow?: boolean; arch?: number };
export type Diagram = {
  view: ArrayView;
  title: string;
  inputs: Mark[];
  extras: Mark[];
  bands: Band[];
  edges: Edge[];
};
export type Visit = Snapshot & { line: number };
export type Context = {
  history: Visit[];
  step: Visit;
  vars: Record<string, number>;
  rows: Record<string, number[]>;
  done: boolean;
  diagram: Diagram;
};

export const gap = 1.44;
export function column(i: number, n: number) {
  return (i - (n - 1) / 2) * gap;
}

// A snapshot only includes the variables in use on that line. Recover earlier
// writes from this run, stopping at the selected step, even when seeking.
export function contextAt(lesson: Lesson, index: number): Context | null {
  const view = lesson.data?.view;
  const current = lesson.trace[index];
  if (!view || current?.type !== "update" || !current.snapshot) return null;
  const history: Visit[] = [];
  const vars: Record<string, number> = Object.create(null);
  const rows: Record<string, number[]> = Object.create(null);
  for (let i = 0; i <= index; i++) {
    const event = lesson.trace[i];
    if (event.type !== "update" || !event.snapshot) continue;
    history.push({ ...event.snapshot, line: event.line ?? 0 });
    for (const [key, value] of Object.entries(event.snapshot.locals)) {
      if (typeof value === "number") vars[key] = value;
      else rows[key] = value;
    }
  }
  const step = history[history.length - 1];
  const inputs = step.cells.map((value, i): Mark => {
    const note = Object.keys(step.pointers).filter(k => step.pointers[k] === i).join(" · ");
    return { key: "input-" + i, index: i, shape: "dot", x: column(i, step.cells.length), y: 0,
      value: String(value), tone: note ? "gold" : "blue", note };
  });
  return { history, step, vars, rows, done: current.name === "result",
    diagram: { view, title: "", inputs, extras: [], bands: [], edges: [] } };
}

export function span(d: Diagram, start: number, end: number, key: string, tone: Tone, y = 0, height = 1.5) {
  if (!d.inputs[start] || !d.inputs[end] || start > end) return;
  d.bands.push({ key, x: (d.inputs[start].x + d.inputs[end].x) / 2,
    y, width: (end - start + 1) * gap - .08, height, tone });
}
