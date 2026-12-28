import { factorialLines, queueLines, searchLines } from "./line-explanations";
import { validateLesson, type Lesson } from "../lesson/schema";
import {
  BINARY_SEARCH_ARRAY,
  BINARY_SEARCH_CODE,
  BINARY_SEARCH_MAX,
  BINARY_SEARCH_MIN,
  FACTORIAL_CODE,
  FACTORIAL_MAX,
  FACTORIAL_MIN,
  QUEUE_CODE,
  QUEUE_MAX_PEOPLE,
  runTrace,
} from "./runners";

/**
 * Builders for the three verified lessons (Step A4). Each lesson's trace is
 * recorded by actually running its instrumented code, never written by hand.
 * `scripts/build-lessons.ts` writes these to `content/lessons/<topic>.json`.
 */

function checked(lesson: Lesson): Lesson {
  const result = validateLesson(lesson);
  if (!result.ok) {
    throw new Error(`Invalid verified lesson "${lesson.topic}": ${result.errors.join("; ")}`);
  }
  return result.lesson;
}

export function buildFactorialLesson(n: number = 3): Lesson {
  return checked({
    version: "1",
    topic: "factorial",
    title: "Factorial with recursion",
    summary:
      "Watch fact(3) stack up three calls, hit the base case, and return 6 back down the call stack.",
    keywords: ["recursion", "recursive", "factorial", "fact", "call stack", "base case"],
    category: "recursion",
    difficulty: "beginner",
    reviewStatus: "reviewed",
    components: ["callTree", "callStack"],
    chapters: [
      {
        title: "The idea in real life",
        text: "Imagine a row of nested boxes. To reach the smallest box you must first open every box around it, then pass the contents back out one box at a time. A recursive function works the same way.",
        focusComponent: "callTree",
      },
      {
        title: "The two parts",
        text: "Every recursive function has a base case that stops the recursion and a recursive case that calls itself with a smaller input. For factorial, fact(1) returns 1, and fact(n) returns n times fact(n - 1).",
        focusComponent: "callTree",
      },
      {
        title: "How calls stack up",
        text: "Calling fact(3) pauses to call fact(2), which pauses to call fact(1). Each waiting call is pushed onto the call stack, so the deepest call sits on top.",
        focusComponent: "callStack",
      },
      {
        title: "How values return",
        text: "fact(1) hits the base case and returns 1. That value flows back to fact(2), which computes 2 times 1 = 2, and then fact(3) computes 3 times 2 = 6.",
        focusComponent: "callStack",
      },
      {
        title: "Common mistakes",
        text: "Forgetting the base case makes calls continue forever. Remember that calls return in reverse order: the last call made is the first call to finish.",
        focusComponent: "callTree",
      },
    ],
    code: FACTORIAL_CODE,
    lineExplanations: factorialLines,
    input: {
      name: "n",
      type: "number",
      integer: true,
      default: n,
      min: FACTORIAL_MIN,
      max: FACTORIAL_MAX,
    },
    trace: runTrace("factorial", n),
  });
}

export function buildBinarySearchLesson(target: number = 23): Lesson {
  return checked({
    version: "1",
    topic: "binary-search",
    title: "Binary search on a sorted array",
    summary:
      "Find a target in a sorted array by checking the middle and throwing away half the range each time.",
    keywords: ["binary search", "binary", "sorted array", "midpoint", "halving", "log n", "target"],
    category: "searching",
    difficulty: "beginner",
    reviewStatus: "reviewed",
    components: ["array"],
    chapters: [
      {
        title: "The idea in real life",
        text: "You are looking for a word in a sorted dictionary. Instead of reading every page, you open the book near the middle and keep only the half where the word must be.",
        focusComponent: "array",
      },
      {
        title: "The range",
        text: "Two pointers mark the part of the sorted array that can still contain the target. lo is the left edge and hi is the right edge.",
        focusComponent: "array",
      },
      {
        title: "Check the middle",
        text: "Compute the middle index mid = (lo + hi) // 2 and compare the value there with the target. If they are equal, you are done.",
        focusComponent: "array",
      },
      {
        title: "Halve the range",
        text: "If the middle value is too small, move lo to mid + 1. If it is too big, move hi to mid - 1. Each comparison throws away half of the remaining cells.",
        focusComponent: "array",
      },
      {
        title: "Common mistakes",
        text: "Binary search only works on sorted input. Use mid + 1 and mid - 1 so the same cell is not checked twice, and stop when lo passes hi.",
        focusComponent: "array",
      },
    ],
    code: BINARY_SEARCH_CODE,
    lineExplanations: searchLines,
    input: {
      name: "target",
      type: "number",
      integer: true,
      default: target,
      min: BINARY_SEARCH_MIN,
      max: BINARY_SEARCH_MAX,
    },
    data: { array: [...BINARY_SEARCH_ARRAY] },
    trace: runTrace("binary-search", target),
  });
}

export function buildQueueLesson(people: string = "ABCD"): Lesson {
  return checked({
    version: "1",
    topic: "queue-ticket-counter",
    title: "Queue at a ticket counter",
    summary:
      "People join the back of a line and are served from the front, one at a time (first in, first out).",
    keywords: [
      "queue",
      "ticket counter",
      "ticket",
      "fifo",
      "first in first out",
      "enqueue",
      "dequeue",
      "waiting line",
      "people",
    ],
    category: "data-structures",
    difficulty: "beginner",
    reviewStatus: "reviewed",
    components: ["queue"],
    chapters: [
      {
        title: "The idea in real life",
        text: "A ticket counter serves people in arrival order. The first person in line is the first one served, even while the line keeps growing at the back.",
        focusComponent: "queue",
      },
      {
        title: "Two ends of the queue",
        text: "A queue has a front and a back. New people join at the back (enqueue), and the next person to be served is taken from the front (dequeue).",
        focusComponent: "queue",
      },
      {
        title: "First in, first out",
        text: "That rule is called FIFO: first in, first out. When someone is served, everyone behind them moves one place closer to the front.",
        focusComponent: "queue",
      },
      {
        title: "Serving the whole line",
        text: "In this example the counter serves one person as soon as two people are waiting, then finishes everyone left at the end. Nobody jumps the line.",
        focusComponent: "queue",
      },
      {
        title: "Common mistakes",
        text: "A queue is not a stack. A stack removes the last item added, while a queue removes the first. Mixing them changes who gets served next.",
        focusComponent: "queue",
      },
    ],
    code: QUEUE_CODE,
    lineExplanations: queueLines,
    input: {
      name: "people",
      type: "string",
      default: people,
      maxLength: QUEUE_MAX_PEOPLE,
    },
    trace: runTrace("queue-ticket-counter", people),
  });
}

export const VERIFIED_LESSON_BUILDERS = [buildFactorialLesson, buildBinarySearchLesson, buildQueueLesson];
