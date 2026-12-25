import { NextResponse } from "next/server";
import { callLlmJson, readLlmEnv, type LessonLlm } from "@/lib/ai/llm";
import { findMistake } from "@/lib/ai/mistake";
import { checkRateLimit } from "@/lib/ai/rate-limit";
import { loadLesson } from "@/lib/lesson/load";

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function llmFromEnv(): LessonLlm | null {
  const config = readLlmEnv();
  if (!config) return null;
  return (messages) => callLlmJson(config, messages);
}

/** POST /api/ai/mistake — name the likely misunderstanding at a step and pick a replay step. */
export async function POST(request: Request) {
  let body: { topic?: unknown; stepIndex?: unknown };
  try {
    body = (await request.json()) as { topic?: unknown; stepIndex?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (typeof body.topic !== "string" || typeof body.stepIndex !== "number" || !Number.isInteger(body.stepIndex)) {
    return NextResponse.json({ error: "topic and stepIndex are required." }, { status: 400 });
  }

  const loaded = loadLesson(body.topic);
  if (!loaded.ok) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const lesson = loaded.lesson;

  if (body.stepIndex < 0 || body.stepIndex >= lesson.trace.length) {
    return NextResponse.json({ error: "Step is out of range." }, { status: 400 });
  }

  const rate = checkRateLimit(`mistake:${clientKey(request)}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSeconds} seconds.` },
      { status: 429 },
    );
  }

  const result = await findMistake(lesson, body.stepIndex, llmFromEnv());
  return NextResponse.json(result);
}
