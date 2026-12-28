import { displayValue, type Execution } from "./execution";
import type { PlayerStep } from "./walkthrough";

type Value = Parameters<typeof displayValue>[0];
type Anchor = { slot: string; scene?: never } | { scene: string; slot?: never };
export type Transfer = Anchor & {
  port: "source" | "operation" | "result";
  write: boolean;
  label: string;
};

function compact(value: Value, before?: Value) {
  if (!Array.isArray(value)) return displayValue(value);
  if (Array.isArray(before) && before.length <= value.length) {
    const edits = value.flatMap((v, i) => v === before[i] ? [] : [`#${i}=${displayValue(v)}`]);
    if (edits.length > 0 && edits.length <= 2) return edits.join(" ");
  }
  const text = displayValue(value).replaceAll(", ", ",");
  return text.length > 17 ? `[${value.length} items]` : text;
}

/** Use the recorded operands. A read uses the value before an assignment,
 * even though the variable card already describes the end of the step. */
export function transfers(state: Execution, step: PlayerStep): Transfer[] {
  const locals = state.frames.at(-1)?.locals;
  if (!locals) return [];
  const value = (name: string) => locals.find(v => v.name === name)?.value;
  const links: Transfer[] = [];
  const mid = value("mid");
  const snapshot = step.type === "update" ? step.snapshot : undefined;
  const indices = snapshot ? [...new Set(Object.values(snapshot.pointers))].sort((a, b) => a - b) : [];
  for (const slot of state.reads) {
    const operand = state.changed.includes(slot) ? state.previous : value(slot);
    if (operand === undefined) continue;
    let label = compact(operand);
    let port: Transfer["port"] = "source";
    if (slot === "people" && step.type === "code" && step.effect?.kind === "create") {
      label = displayValue(step.effect.value);
    } else if (slot === "queue" && Array.isArray(operand)) {
      label = step.type === "dequeue" ? displayValue(step.value) : `length ${operand.length}`;
    } else if (slot === "arr" && Array.isArray(operand)) {
      if (typeof mid === "number" && operand[mid] !== undefined) {
        if (state.reads.includes("mid")) port = "operation";
        label = displayValue(operand[mid]);
        links.push({ scene: `cell-${mid}`, label, port, write: false });
      } else label = `length ${operand.length}`;
    } else if (slot === "a" && snapshot) {
      label = indices.map(i => snapshot.cells[i]).join(", ");
      for (const i of indices) {
        links.push({ scene: `cell-${i}`, port, label: displayValue(snapshot.cells[i]), write: false });
      }
    } else if (slot === "person" || (slot === "mid" && (step.type === "update" || state.reads.includes("arr")))) {
      port = "operation";
    } else if (slot === "n") {
      if (step.type === "code" && step.effect?.kind === "evaluate") port = "operation";
      links.push({ scene: "frame", label, port, write: false });
    }
    links.push({ slot, label, port, write: false });
  }
  if (step.type === "enqueue" || step.type === "dequeue") {
    links.push({ scene: "queue-item", label: displayValue(step.value), port: "operation", write: step.type === "enqueue" });
  }
  for (const slot of state.changed) {
    const next = value(slot);
    if (next === undefined) continue;
    const label = slot === "queue" ? displayValue(next) : compact(next, state.previous);
    links.push({ slot, port: "result", label, write: true });
    if (step.type === "call" && slot === "n") {
      links.push({ scene: "frame", label, port: "result", write: true });
    }
    if (slot === "a" && snapshot && Array.isArray(state.previous)) {
      const previous = state.previous;
      snapshot.cells.forEach((v, i) => {
        if (previous[i] !== v) links.push({ scene: `cell-${i}`, port: "result", label: displayValue(v), write: true });
      });
    }
  }
  return links;
}
