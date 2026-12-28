import type { ArrayValue, Primitive } from "../lesson/schema";
import { formatValue } from "./format";
import type { PlayerStep } from "./walkthrough";

type Value = Primitive | ArrayValue[];
type Binding = { name: string; role: "input" | "let" | "const" | "local"; value: Value };
type Frame = { title: string; locals: Binding[] };
type Flow = [source: string, operation: string, destination: string];

export function displayValue(value: Value): string {
  return Array.isArray(value) ? `[${value.map(formatValue).join(", ")}]` : formatValue(value);
}

/** Replay recorded operations into fresh call frames. Never change the saved
 * arrays or read later steps, even when seeking backwards or changing input. */
export function deriveExecution(steps: PlayerStep[], index: number) {
  const first = steps[0];
  if (first?.type !== "code" || first.effect?.kind !== "define" || !steps[index]) return null;
  const { name, parameters } = first.effect;
  const step = steps[index];
  const last = steps[index - 1];
  const update = step.type === "code" && index === steps.length - 1 ? last : step;
  if (update?.type === "update" && update.snapshot) {
    const { cells, pointers, locals } = update.snapshot;
    const prev = last?.type === "update" ? last.snapshot : undefined;
    const returning = update.name === "result";
    // Only the variables relevant to a line are recorded there. A hidden
    // variable can reappear several lines after its last visible value.
    let previous: Value | undefined = update.name === "a" ? prev?.cells : prev?.locals[update.name];
    for (let i = index - 2; !returning && previous === undefined && i >= 0; i--) {
      const past = steps[i];
      if (past.type === "update") previous = past.snapshot?.locals[update.name];
    }
    const value = update.name === "a" ? cells : locals[update.name];
    const changed = !returning && JSON.stringify(previous) !== JSON.stringify(value);
    const bindings: Binding[] = Object.entries(locals).map(([name, value]) => ({ name, value, role: "local" }));
    const frames: Frame[] = returning ? [] : [{
      title: name + "(a)", locals: [{ name: "a", value: cells, role: "input" }, ...bindings],
    }];
    const action = returning ? "Return value" : !prev ? "Call function" : changed ? "Update" : "Inspect";
    const focus = Object.entries(pointers).map(([k, v]) => k + " #" + v).join(", ");
    const flow: Flow = returning ? [name + "(a)", "Return", String(update.value)] :
      [focus || (prev ? "Working memory" : "Caller"), update.name, displayValue(value)];
    return { name, parameters, frames, action, flow, previous: changed ? previous : undefined,
      result: returning ? update.value : undefined, changed: changed ? [update.name] : [],
      reads: focus && !(changed && update.name === "a") ? ["a"] : [], removed: undefined };
  }
  const frames: Frame[] = [];
  let result: Primitive | undefined;
  let action = "Define function";
  let flow: Flow = ["Outer scope", name, "Function ready"];
  let changed: string[] = [];
  let reads: string[] = [];
  let previous: Value | undefined;
  let removed: Binding | undefined;

  for (let i = 1; i <= index; i++) {
    const step = steps[i];
    const frame = frames.at(-1);
    const locals = frame?.locals ?? [];
    const lookup = (key: string) => locals.find(v => v.name === key);
    const read = (key: string) => displayValue(lookup(key)?.value ?? null);
    changed = [];
    previous = undefined;
    removed = undefined;
    const effect = step.type === "code" ? step.effect : undefined;

    reads = effect && "reads" in effect ? effect.reads ?? [] : [];
    const args = step.type === "call" ? step.args : effect?.kind === "enter" ? effect.args : null;
    if (args) {
      const title = step.type === "call" ? `${name}(${args.map(displayValue).join(", ")})` : `${name}()`;
      frames.push({
        title,
        locals: parameters.map((key, j) => ({ name: key, role: "input", value: args[j] ?? null })),
      });
      action = frame ? "Recursive call" : "Call function";
      changed = parameters;
      flow = [frame?.title ?? "Caller", `Push ${title}`, `Frame ${frames.length}`];
    } else if (effect?.kind === "create") {
      locals.push({ name: effect.name, role: "const", value: effect.value });
      changed = [effect.name];
      action = "Create variable";
      flow = [effect.source, displayValue(effect.value), `const ${effect.name}`];
    } else if (effect?.kind === "end") {
      removed = lookup(effect.name);
      if (removed) locals.splice(locals.indexOf(removed), 1);
      action = "End loop turn";
      flow = [`${effect.name} = ${displayValue(removed?.value ?? null)}`, "Leave block", "Name expires"];
    } else if (effect?.kind === "check") {
      action = "Check condition";
      flow = [effect.expression, effect.result ? "True" : "False", effect.next];
    } else if (effect?.kind === "evaluate") {
      action = "Read and evaluate";
      flow = [effect.source, effect.expression, formatValue(effect.value)];
    } else if (step.type === "return" || (step.type === "update" && step.name === "result")
      || (step.type === "compare" && step.outcome === "equal")) {
      const value = step.type === "compare" ? step.indices[0] : step.value;
      const exiting = frames.pop();
      const parent = frames.at(-1);
      if (!parent) result = value;
      action = "Return value";
      flow = [exiting?.title ?? name, `Return ${formatValue(value)}`, parent?.title ?? "Caller"];
    } else if (step.type === "update") {
      const key = step.name;
      const variable = lookup(key);
      previous = variable?.value;
      action = variable ? "Update variable" : "Create variable";
      changed = [key];
      if (key === "mid") reads = ["lo", "hi"];
      if (key === "hi" && !variable) reads = ["arr"];
      if (variable) reads = key === "served" ? ["served"] : ["mid"];
      const value = formatValue(step.value);
      if (variable) {
        const old = read(key);
        const expression = key === "served" ? `${old} + 1` : `${read("mid")} ${key === "lo" ? "+" : "−"} 1`;
        flow = [`${key} = ${old}`, expression, `${key} = ${value}`];
        variable.value = step.value;
      } else {
        const role = key === "mid" ? "const" : "let";
        const array = lookup("arr")?.value;
        const source = key === "mid" ? `(${read("lo")} + ${read("hi")}) ÷ 2`
          : key === "hi" && Array.isArray(array) ? `${array.length} − 1` : "Initial value";
        flow = [source, key === "mid" ? "Round down" : value, `${role} ${key} = ${value}`];
        locals.push({ name: key, value: step.value, role });
      }
    } else if (step.type === "enqueue" || step.type === "dequeue") {
      const queue = lookup("queue");
      if (!queue || !Array.isArray(queue.value) || (typeof step.value !== "string" && typeof step.value !== "number")) continue;
      previous = queue.value;
      const adding = step.type === "enqueue";
      queue.value = adding ? [...previous, step.value] : previous.slice(1);
      changed = ["queue"];
      reads = adding ? ["person"] : ["queue"];
      action = adding ? "Add at back" : "Remove front";
      flow = [displayValue(previous), `${adding ? "Push" : "Remove"} ${formatValue(step.value)}`, displayValue(queue.value)];
    } else if (step.type === "compare") {
      reads = ["arr", "target"];
      action = "Choose a side";
      flow = [`${step.values[0]} < ${step.target}`, step.outcome === "less" ? "True" : "False",
        step.outcome === "less" ? "Move lo" : "Move hi"];
    } else if (step.type === "code" && step.line === 1) {
      reads = parameters;
      action = "Local input";
      flow = [frame?.title ?? name, `Frame ${frames.length}`, `n = ${read("n")}`];
    } else if (i === steps.length - 1) {
      action = "Finished";
      flow = [`${name}()`, "Stack empty", `Result = ${formatValue(result ?? null)}`];
    } else {
      action = "Leave block";
      flow = [`Line ${step.line}`, "End of block", "Continue"];
    }
  }
  return { name, parameters, frames, result, action, flow, changed, reads, previous, removed };
}

export type Execution = NonNullable<ReturnType<typeof deriveExecution>>;
