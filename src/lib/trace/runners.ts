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
    depth === 0 ? `fact(${n}) starts.` : `fact(${n}) is called.`,
  );
  if (n <= 1) {
    recorder.ret(id, 1, 2, `fact(${n}) hits the base case and returns 1.`);
    return 1;
  }
  const child = fact(n - 1, recorder, depth + 1);
  const result = n * child;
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
  let lo = 0;
  let hi = arr.length - 1;

  recorder.update("lo", lo, 2, `Start at the left edge: lo = ${lo}.`);
  recorder.update("hi", hi, 3, `hi = ${hi} is the last index, so the whole array is in range.`);

  let found = false;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    recorder.update("mid", mid, 5, `mid = (${lo} + ${hi}) // 2 = ${mid}.`);

    const value = arr[mid];
    const outcome: "less" | "equal" | "greater" =
      value === target ? "equal" : value < target ? "less" : "greater";
    const line = outcome === "equal" ? 6 : 7;
    const description =
      outcome === "equal"
        ? `Index ${mid} holds ${value}, which matches ${target}. Found it at index ${mid}.`
        : outcome === "less"
          ? `Index ${mid} holds ${value}. ${value} is less than ${target}, so the target must be on the right.`
          : `Index ${mid} holds ${value}. ${value} is greater than ${target}, so the target must be on the left.`;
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

  const queue: string[] = [];
  let served = 0;

  recorder.update("served", served, 3, "Start with nobody served yet.");

  for (const person of people) {
    queue.push(person);
    recorder.enqueue(person, 5, {
      label: `Person ${person}`,
      description: `Person ${person} joins the back of the queue.`,
    });
    if (queue.length >= 2) {
      const next = queue.shift()!;
      recorder.dequeue(next, 7, {
        label: `Person ${next}`,
        description: `Person ${next} is at the front, so the counter serves them.`,
      });
      served += 1;
      recorder.update("served", served, 8, `Served count is now ${served}.`);
    }
  }

  while (queue.length > 0) {
    const next = queue.shift()!;
    recorder.dequeue(next, 12, {
      label: `Person ${next}`,
      description: `Person ${next} is still waiting at the front, so they are served.`,
    });
    served += 1;
    recorder.update("served", served, 13, `Served count is now ${served}.`);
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
  return topic in RUNNERS;
}

/** Execute the instrumented code for `topic` and return its recorded trace. */
export function runTrace(topic: string, input: InputValue): TraceEvent[] {
  const runner = RUNNERS[topic];
  if (!runner) throw new Error(`No code runner for topic "${topic}".`);
  const recorder = new Recorder();
  runner(input, recorder);
  return recorder.events;
}
