import { programs } from "./advanced/programs";
import { recordProgram } from "./advanced/record";
import type { InputValue, TraceEvent } from "../lesson/schema";
import { Recorder } from "./tracer";

/**
 * Real code runners (Step A4). Each runner executes an instrumented version of
 * the lesson's algorithm and records every step. The displayed `code` lines and
 * the `line` numbers in the trace match each other.
 */

export const FACTORIAL_CODE = [
  "function fact(n) {",
  "  if (n <= 1) return 1;",
  "  return n * fact(n - 1);",
  "}",
];

export const FACTORIAL_MIN = 1;
export const FACTORIAL_MAX = 10;

export const BINARY_SEARCH_ARRAY = [2, 5, 8, 12, 16, 23, 38] as const;

export const BINARY_SEARCH_CODE = [
  "function binarySearch(arr, target) {",
  "  let lo = 0;",
  "  let hi = arr.length - 1;",
  "  while (lo <= hi) {",
  "    const mid = Math.floor((lo + hi) / 2);",
  "    if (arr[mid] === target) return mid;",
  "    if (arr[mid] < target) lo = mid + 1;",
  "    else hi = mid - 1;",
  "  }",
  "  return -1;",
  "}",
];

export const BINARY_SEARCH_MIN = 0;
export const BINARY_SEARCH_MAX = 99;

export const QUEUE_CODE = [
  "function ticketCounter(people) {",
  "  const queue = [];",
  "  let served = 0;",
  "  for (const person of people) {",
  "    queue.push(person);",
  "    if (queue.length >= 2) {",
  "      queue.shift();",
  "      served += 1;",
  "    }",
  "  }",
  "  while (queue.length > 0) {",
  "    queue.shift();",
  "    served += 1;",
  "  }",
  "  return served;",
  "}",
];

export const QUEUE_MAX_PEOPLE = 8;

// --- factorial -------------------------------------------------------------

function fact(n: number, recorder: Recorder, depth: number): number {
  const line = depth === 0 ? 1 : 3;
  const id = recorder.call(
    "fact",
    [n],
    line,
    depth === 0 ? `fact(${n}) starts. A frame is a workspace for one call. This first frame holds n = ${n}.` : `We subtract 1 from ${n + 1}. Now fact(${n}) is called. The multiplication waits.`,
  );
  if (depth > 0) recorder.visit(1, `This new call gets its own n. Here n is ${n}.`);
  const stop = n <= 1;
  recorder.visit(2, stop
    ? `Is ${n} less than or equal to 1? Yes. This is the base case. We can return 1 now.`
    : `Is ${n} less than or equal to 1? No. We need a smaller call.`,
    { kind: "check", reads: ["n"], expression: `${n} ≤ 1`, result: stop, next: stop ? "Return 1" : "Line 3" });
  if (stop) {
    recorder.ret(id, 1, 2, `fact(${n}) hits the base case and returns 1.`);
    return 1;
  }
  const argument = n - 1;
  recorder.visit(3, `Read n and subtract 1. We pass ${argument} to the next call. This call keeps its own n = ${n}.`,
    { kind: "evaluate", reads: ["n"], source: `n = ${n}`, expression: `${n} − 1`, value: argument });
  const child = fact(argument, recorder, depth + 1);
  const result = n * child;
  recorder.visit(3, `We are back in fact(${n}). Its saved n is ${n}. Multiply it by the returned value ${child}.`,
    { kind: "evaluate", reads: ["n"], source: `Received ${child}`, expression: `${n} × ${child}`, value: result });
  recorder.ret(id, result, 3, `fact(${n}) multiplies ${n} times ${child} and returns ${result}.`);
  return result;
}

function runFactorial(input: InputValue, recorder: Recorder): void {
  if (typeof input !== "number" || !Number.isInteger(input)) {
    throw new Error(`factorial needs a whole number from ${FACTORIAL_MIN} to ${FACTORIAL_MAX}.`);
  }
  if (input < FACTORIAL_MIN || input > FACTORIAL_MAX) {
    throw new Error(`factorial needs a whole number from ${FACTORIAL_MIN} to ${FACTORIAL_MAX}.`);
  }
  recorder.visit(1, "JavaScript creates the function and connects the name fact to its instructions. Each call will get its own n.",
    { kind: "define", name: "fact", parameters: ["n"] });
  fact(input, recorder, 0);
}

// --- binary search ---------------------------------------------------------

function runBinarySearch(input: InputValue, recorder: Recorder): void {
  if (typeof input !== "number" || !Number.isInteger(input)) {
    throw new Error(`The target must be a whole number from ${BINARY_SEARCH_MIN} to ${BINARY_SEARCH_MAX}.`);
  }
  if (input < BINARY_SEARCH_MIN || input > BINARY_SEARCH_MAX) {
    throw new Error(`The target must be a whole number from ${BINARY_SEARCH_MIN} to ${BINARY_SEARCH_MAX}.`);
  }

  const arr = BINARY_SEARCH_ARRAY;
  const target = input;
  recorder.visit(1, "JavaScript creates the binarySearch function. The names arr and target tell us which inputs a call needs.",
    { kind: "define", name: "binarySearch", parameters: ["arr", "target"] });
  recorder.visit(1, `Calling binarySearch opens a frame, a workspace for this call. arr points to the sorted list and target holds ${target}.`,
    { kind: "enter", args: [[...arr], target] });
  let lo = 0;
  let hi = arr.length - 1;

  recorder.update("lo", lo, 2, `Start at the left edge with lo = ${lo}.`);
  recorder.update("hi", hi, 3, `hi = ${hi} is the last index, so the whole array is in range.`);

  let found = false;
  function inRange() {
    const result = lo <= hi;
    recorder.visit(4, result
      ? `Is ${lo} ≤ ${hi}? Yes. Positions ${lo} through ${hi} are still in range.`
      : `Is ${lo} ≤ ${hi}? No. There are no positions left to check.`,
      { kind: "check", reads: ["lo", "hi"], expression: `${lo} ≤ ${hi}`, result, next: result ? "Line 5" : "Line 10" });
    return result;
  }
  while (inRange()) {
    const mid = Math.floor((lo + hi) / 2);
    recorder.update("mid", mid, 5, `(${lo} + ${hi}) ÷ 2 gives ${(lo + hi) / 2}. The middle index is ${mid}.`);

    const value = arr[mid];
    recorder.visit(6, `Read the number at position ${mid}. That gives us ${value} to compare with ${target}.`,
      { kind: "evaluate", reads: ["mid", "arr"], source: `mid = ${mid}`, expression: `arr[${mid}]`, value });
    const outcome: "less" | "equal" | "greater" =
      value === target ? "equal" : value < target ? "less" : "greater";
    const line = outcome === "equal" ? 6 : 7;
    const description =
      outcome === "equal"
        ? `Index ${mid} holds ${value}, which matches ${target}. Found it at index ${mid}.`
        : outcome === "less"
          ? `Index ${mid} holds ${value}. ${value} is less than ${target}, so the target must be on the right.`
          : `Index ${mid} holds ${value}. ${value} is greater than ${target}, so the target must be on the left.`;
    recorder.visit(6, outcome === "equal"
      ? `Does ${value} equal ${target}? Yes. Send back the position ${mid}.`
      : `Does ${value} equal ${target}? No. Keep searching.`,
      { kind: "check", reads: ["arr", "target"], expression: `${value} === ${target}`, result: outcome === "equal",
        next: outcome === "equal" ? `Return ${mid}` : "Line 7" });
    recorder.compare([mid], [value], line, { target, outcome, description });

    if (outcome === "equal") {
      found = true;
      break;
    }
    if (outcome === "less") {
      lo = mid + 1;
      recorder.update("lo", lo, 7, `Discard the left half and move lo to mid + 1 = ${lo}.`);
    } else {
      hi = mid - 1;
      recorder.update("hi", hi, 8, `Discard the right half and move hi to mid - 1 = ${hi}.`);
    }
    recorder.visit(9, `This turn ends. We can no longer use its mid. The new edges lo = ${lo} and hi = ${hi} stay available.`,
      { kind: "end", name: "mid" });
  }

  if (!found) {
    recorder.update(
      "result",
      -1,
      10,
      `lo is now greater than hi, so ${target} is not in the array. Return -1.`,
    );
  }
}

// --- queue at a ticket counter ---------------------------------------------

function runQueueTicketCounter(input: InputValue, recorder: Recorder): void {
  if (typeof input !== "string") {
    throw new Error("The ticket counter needs a line of people, for example ABCD.");
  }
  const people = Array.from(input.replace(/\s+/g, ""));
  if (people.length === 0) {
    throw new Error("Type at least one person, for example ABCD.");
  }
  if (people.length > QUEUE_MAX_PEOPLE) {
    throw new Error(`Type at most ${QUEUE_MAX_PEOPLE} people.`);
  }

  recorder.visit(1, "JavaScript creates the ticketCounter function. Its name points to these instructions. The body waits for a call.",
    { kind: "define", name: "ticketCounter", parameters: ["people"] });
  recorder.visit(1, `We call ticketCounter with "${people.join("")}". The call stack gets a frame, a workspace for this call. Its input, people, holds one letter per person.`,
    { kind: "enter", args: [people.join("")] });
  const queue: string[] = [];
  recorder.visit(2, "Create an empty array. The name queue holds a reference to it. We can change the list and still use the same name.",
    { kind: "create", name: "queue", value: [], source: "New array" });
  let served = 0;

  recorder.update("served", served, 3, "Start with nobody served yet.");

  for (const [position, person] of people.entries()) {
    recorder.visit(4, `Read letter ${position + 1} of ${people.length}. This turn gets a new name, person, holding "${person}".`,
      { kind: "create", reads: ["people"], name: "person", value: person, source: `Letter ${position + 1}` });
    queue.push(person);
    recorder.enqueue(person, 5, {
      label: `Person ${person}`,
      description: `${person} joins the back. The queue is now [${queue.join(", ")}].`,
    });
    const ready = queue.length >= 2;
    recorder.visit(6, ready
      ? `There are ${queue.length} people waiting. Yes, we can serve ${queue[0]} now.`
      : `Only ${queue.length} person is waiting. Skip lines 7 and 8 this turn.`,
      { kind: "check", reads: ["queue"], expression: `${queue.length} ≥ 2`, result: ready, next: ready ? "Line 7" : "Line 10" });
    if (ready) {
      const next = queue.shift()!;
      recorder.dequeue(next, 7, {
        label: `Person ${next}`,
        description: `${next} leaves the front. The queue is now [${queue.join(", ")}].`,
      });
      served += 1;
      recorder.update("served", served, 8, `We served ${next}. The count goes from ${served - 1} to ${served}.`);
      recorder.visit(9, `We finished serving ${next}. The waiting list is [${queue.join(", ")}].`);
    }
    recorder.visit(10, `This turn ends. The name person expires. The copy of "${person}" in the queue stays there.`,
      { kind: "end", name: "person" });
  }
  recorder.visit(4, "There are no more arrivals. Move to line 11 to check the waiting list.",
    { kind: "check", reads: ["people"], expression: "More letters?", result: false, next: "Line 11" });

  function stillWaiting() {
    const result = queue.length > 0;
    recorder.visit(11, result
      ? `Is ${queue.length} greater than 0? Yes. ${queue[0]} is still waiting.`
      : "Is 0 greater than 0? No. The queue is empty, so we leave the loop.",
      { kind: "check", reads: ["queue"], expression: `${queue.length} > 0`, result, next: result ? "Line 12" : "Line 15" });
    return result;
  }
  while (stillWaiting()) {
    const next = queue.shift()!;
    recorder.dequeue(next, 12, {
      label: `Person ${next}`,
      description: `Person ${next} is still waiting at the front, so they are served.`,
    });
    served += 1;
    recorder.update("served", served, 13, `We served ${next}. The count goes from ${served - 1} to ${served}.`);
    recorder.visit(14, `We finished this turn. The waiting list is now [${queue.join(", ")}].`);
  }

  recorder.update(
    "result",
    served,
    15,
    `Everyone has been served in order. ticketCounter returns ${served}.`,
  );
}

// --- registry --------------------------------------------------------------

export type TraceRunner = (input: InputValue, recorder: Recorder) => void;

const RUNNERS: Record<string, TraceRunner> = {
  factorial: runFactorial,
  "binary-search": runBinarySearch,
  "queue-ticket-counter": runQueueTicketCounter,
};

export function hasRunner(topic: string): boolean {
  return Object.hasOwn(RUNNERS, topic) || Object.hasOwn(programs, topic);
}

/** Execute the instrumented code for `topic` and return its recorded trace. */
export function runTrace(topic: string, input: InputValue): TraceEvent[] {
  if (!hasRunner(topic)) throw new Error(`No code runner for topic "${topic}".`);
  const recorder = new Recorder();
  if (Object.hasOwn(programs, topic)) recordProgram(programs[topic], input, recorder);
  else RUNNERS[topic](input, recorder);
  return recorder.events;
}
