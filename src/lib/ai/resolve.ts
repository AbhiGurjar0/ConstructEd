import { listLessonSummaries } from "@/lib/lesson/catalog";
import { loadLesson } from "@/lib/lesson/load";
import { validateLesson, type Lesson } from "@/lib/lesson/schema";
import { findLessonForQuery } from "@/lib/lesson/search";
import { saveGeneratedLesson } from "@/lib/lesson/store";
import type { LessonSummary } from "@/lib/lesson/summary";
import { callLlmJson, readLlmEnv, type LessonLlm } from "./llm";
import { buildLessonMessages, buildRepairMessages, isGeneralComponent } from "./prompt";
import { DEFAULT_RATE_LIMIT, DEFAULT_WINDOW_MS, checkRateLimit } from "./rate-limit";
import type { ResolveResponse } from "./types";

export type { LessonLlm };

export type ResolveOptions = {
  query: unknown;
  /** Injected LLM for tests; `undefined` uses environment config, `null` forces none. */
  llm?: LessonLlm | null;
  rateLimitKey?: string;
  now?: number;
  env?: Record<string, string | undefined>;
};

export type ResolveResult = { status: number; body: ResolveResponse };

function configuredLlm(env?: Record<string, string | undefined>): LessonLlm | null {
  const config = readLlmEnv(env);
  if (!config) return null;
  return (messages) => callLlmJson(config, messages);
}

function fallbackSuggestions(summaries: LessonSummary[]): LessonSummary[] {
  return summaries.slice(0, 3);
}

/**
 * Check an AI response as a lesson file. Safety rules:
 * - it is always marked "ai-generated" (the AI cannot mark itself reviewed)
 * - it must pass the full schema + trace integrity checks
 * - it may only pick the five general 3D parts
 */
export function validateGeneratedLesson(
  raw: unknown,
): { ok: true; lesson: Lesson } | { ok: false; errors: string[] } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["The response must be a JSON object."] };
  }
  const candidate: Record<string, unknown> = {
    ...(raw as Record<string, unknown>),
    reviewStatus: "ai-generated",
  };
  const result = validateLesson(candidate);
  if (!result.ok) return result;

  const notGeneral = result.lesson.components.filter((component) => !isGeneralComponent(component));
  if (notGeneral.length > 0) {
    return {
      ok: false,
      errors: [
        `components: AI lessons may only use the five general parts (blocks, stack, tree, arrows, tokens); got: ${notGeneral.join(", ")}`,
      ],
    };
  }
  return { ok: true, lesson: result.lesson };
}

/**
 * Resolve a learner's question to a lesson:
 * 1. saved lesson match -> instant "saved"
 * 2. otherwise ask the server-side LLM for a new lesson file
 * 3. validate it; on failure, one repair retry
 * 4. validate again, save it once, return "generated"
 * 5. otherwise a friendly "unavailable" response with ready suggestions
 */
export async function resolveConcept(options: ResolveOptions): Promise<ResolveResult> {
  const query = typeof options.query === "string" ? options.query.trim() : "";
  if (!query) {
    return { status: 400, body: { kind: "error", message: "Type a concept first.", suggestions: [] } };
  }
  if (query.length > 300) {
    return {
      status: 400,
      body: {
        kind: "error",
        message: "Keep the question under 300 characters.",
        suggestions: [],
      },
    };
  }

  const summaries = listLessonSummaries();
  const match = findLessonForQuery(query, summaries);
  if (match.match) {
    const loaded = loadLesson(match.match.topic);
    if (loaded.ok) {
      return {
        status: 200,
        body: { kind: "saved", topic: loaded.lesson.topic, lesson: loaded.lesson },
      };
    }
  }

  const rate = checkRateLimit(
    options.rateLimitKey ?? "local",
    DEFAULT_RATE_LIMIT,
    DEFAULT_WINDOW_MS,
    options.now ?? Date.now(),
  );
  if (!rate.allowed) {
    return {
      status: 429,
      body: {
        kind: "error",
        message: `Too many new lessons were requested. Try again in ${rate.retryAfterSeconds} seconds, or pick a ready lesson.`,
        suggestions: fallbackSuggestions(summaries),
      },
    };
  }

  const llm = options.llm === undefined ? configuredLlm(options.env) : options.llm;
  if (!llm) {
    return {
      status: 200,
      body: {
        kind: "unavailable",
        message:
          "AI generation is not set up on this server yet. Add LLM_API_KEY to .env, or open one of the ready lessons below.",
        suggestions: fallbackSuggestions(summaries),
      },
    };
  }

  try {
    const first = await llm(buildLessonMessages(query));
    let checked = validateGeneratedLesson(first);
    if (!checked.ok) {
      const repaired = await llm(buildRepairMessages(query, first, checked.errors));
      checked = validateGeneratedLesson(repaired);
    }
    if (!checked.ok) {
      return {
        status: 200,
        body: {
          kind: "unavailable",
          message:
            "The AI could not build a valid lesson for that concept. Try rephrasing it, or pick one of the ready lessons below.",
          suggestions: fallbackSuggestions(summaries),
        },
      };
    }

    const saved = saveGeneratedLesson(checked.lesson);
    return {
      status: 200,
      body: { kind: "generated", topic: saved.lesson.topic, lesson: saved.lesson },
    };
  } catch {
    return {
      status: 200,
      body: {
        kind: "unavailable",
        message:
          "The AI service is unavailable right now. Try again in a moment, or pick one of the ready lessons below.",
        suggestions: fallbackSuggestions(summaries),
      },
    };
  }
}
