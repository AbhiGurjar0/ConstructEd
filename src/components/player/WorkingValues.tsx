"use client";

import type { Lesson } from "@/lib/lesson/schema";

const names: Record<string, string> = {
  stack: "Stack of indices", values: "Minimum values", q: "Deque of indices",
  sums: "Prefix sums", row: "Last recorded table row", cuts: "Best cut counts",
  dp: "Score margins", tails: "Smallest endings", tree: "Tree storage",
  out: "Output", pattern: "Pattern", prefix: "Prefix table", z: "Match lengths",
  radius: "Radii", left: "Left run", right: "Right run", counts: "Group sizes",
};

/** Keep the latest recorded working row visible between its writes. */
function readRow(lesson: Lesson, index: number) {
  for (let i = index; i >= 0; i--) {
    const step = lesson.trace[i];
    if (step?.type !== "update" || !step.snapshot) continue;
    const variables = step.snapshot.locals;
    for (const name of [step.name, ...Object.keys(names)]) {
      if (!Object.hasOwn(names, name)) continue;
      const values = variables[name];
      if (Array.isArray(values)) return { name, values };
    }
  }
}

export default function WorkingValues({ lesson, index, title }: { lesson: Lesson; index: number; title?: string }) {
  const event = lesson.trace[index];
  if (event?.type !== "update" || !event.snapshot) return null;
  const row = readRow(lesson, index);
  const before = readRow(lesson, index - 1);
  const entries = Object.entries(event.snapshot.locals);
  const done = event.name === "result";
  return (
    <div className="work-row">
      {title && <b className="diagram-title">{title}</b>}
      {done || !row ? (
        <strong>{done ? `Result = ${event.value}` : entries.length
          ? entries.map(([k,v]) => `${k} = ${Array.isArray(v) ? "[" + v.join(", ") + "]" : v}`).join(" · ")
          : "Input array · positions start at 0"}</strong>
      ) : (
        <>
          <strong>{row.name === "q" && lesson.topic === "shortest-subarray"
            ? "Prefix positions · entries before head have expired"
            : names[row.name]} · {row.name}</strong>
          <div>
            {row.values.length === 0 && <small>Empty</small>}
            {row.values.map((v, i) => {
              const changed = before?.name !== row.name || before.values[i] !== v;
              return <span key={i} data-write={changed}><small>{i}</small>{v}</span>;
            })}
          </div>
        </>
      )}
    </div>
  );
}
