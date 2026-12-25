import type { Lesson } from "@/lib/lesson/schema";
import type { LessonSummary } from "@/lib/lesson/summary";

/** Response body shared by POST /api/lessons/resolve and the Home search box. */
export type ResolveResponse =
  | { kind: "saved" | "generated"; topic: string; lesson: Lesson }
  | { kind: "unavailable" | "error"; message: string; suggestions: LessonSummary[] };

/** Response body for POST /api/ai/mistake (Step A7). */
export type MistakeResult = {
  source: "ai" | "heuristic";
  misunderstanding: string;
  tip: string;
  /** 0-based trace index to replay. */
  replayStep: number;
};

/** What the learner clicked in the 3D scene for "Ask about this moment" (Step A7). */
export type AskPick =
  | { kind: "call"; id: number }
  | { kind: "cell"; index: number }
  | { kind: "queue"; label: string };

/** Response body for POST /api/ai/ask (Step A7). */
export type AskResult = {
  source: "ai" | "trace";
  answer: string;
  label?: string;
};
