import type { InputValue, Snapshot } from "../../lesson/schema";
import type { Recorder } from "../tracer";

export type Show = (line: number, locals: Snapshot["locals"], pointers?: Snapshot["pointers"]) => void;
export type Program = {
  name: string;
  run: (a: number[], show: Show) => number | number[];
  minimum: number;
  minLen: number;
  returnLine: number;
};
export const MAX_ITEMS = 7;

function showValue(value: number | number[]) {
  return Array.isArray(value) ? `[${value.join(", ")}]` : value;
}

/** Only compiled, trusted functions run. The displayed source is never evaluated. */
export function recordProgram(program: Program, input: InputValue, recorder: Recorder) {
  const { name, minimum, minLen } = program;
  if (!Array.isArray(input) || input.length < minLen || input.length > MAX_ITEMS ||
    input.some(x => !Number.isInteger(x) || x < minimum || x > 9)) {
    throw new Error(`Use ${minLen}–${MAX_ITEMS} whole numbers from ${minimum} to 9.`);
  }
  const a = input.map(value => value === 0 ? 0 : value);
  recorder.visit(1, `Create the function ${name}. Its input a will hold the array for this run.`,
    { kind: "define", name, parameters: ["a"] });
  recorder.update("a", showValue(a), 1, `Open a new call with a = ${showValue(a)}. Positions start at 0.`,
    { cells: [...a], locals: {}, pointers: {} });

  const result = program.run(a, (line, visible, positions = {}) => {
    // Copy arrays before the next operation mutates the working storage.
    const locals = structuredClone(visible);
    // Match JSON's representation of zero, including the cost of a free share.
    for (const key of Object.keys(locals)) if (Object.is(locals[key], -0)) locals[key] = 0;
    const pointers = Object.fromEntries(Object.entries(positions).filter(([, i]) => i >= 0 && i < a.length));
    const last = recorder.events.at(-1);
    const previous = last?.type === "update" ? last.snapshot : undefined;
    const changed = Object.keys(locals).find(key => JSON.stringify(locals[key]) !== JSON.stringify(previous?.locals[key]));
    const writes = a.some((v, i) => v !== previous?.cells[i]);
    const key = writes ? "a" : changed ?? Object.keys(locals)[0];
    const value = showValue(writes ? a : locals[key]);
    const details = Object.entries(locals).map(([k,v]) => `${k} = ${showValue(v)}`);
    const reads = [...new Set(Object.values(pointers))].map(i => `a[${i}] = ${a[i]}`);
    recorder.update(key, value, line, (writes ? `The array becomes ${value}.` :
      [...reads, ...details].join(" · ")), { cells: [...a], locals, pointers });
  });
  const answer = showValue(result);
  recorder.update("result", answer, program.returnLine, `${name} returns ${answer}.`,
    { cells: [...a], locals: {}, pointers: {} });
}
