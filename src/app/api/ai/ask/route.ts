import { NextResponse } from "next/server";
import { AskPickSchema, answerAboutMoment } from "@/lib/ai/ask";
import { callLlmJson, readLlmEnv, type LessonLlm } from "@/lib/ai/llm";
import { checkRateLimit } from "@/lib/ai/rate-limit";
import { buildWalkthrough } from "@/lib/player/walkthrough";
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

/** POST /api/ai/ask — answer a question about a clicked item, grounded in the trace. */
export async function POST(request: Request) {
  let body: {
    topic?: unknown;
    stepIndex?: unknown;
    walkthrough?: unknown;
    pick?: unknown;
    question?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    typeof body.topic !== "string" ||
    typeof body.stepIndex !== "number" ||
    !Number.isInteger(body.stepIndex)
  ) {
    return NextResponse.json({ error: "topic and stepIndex are required." }, { status: 400 });
  }
  if (typeof body.question !== "string" || !body.question.trim()) {
    return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  }
  const question = body.question.trim();
  if (question.length > 300) {
    return NextResponse.json({ error: "Keep the question under 300 characters." }, { status: 400 });
  }

  const parsedPick = AskPickSchema.safeParse(body.pick);
  if (!parsedPick.success) {
    return NextResponse.json({ error: "Invalid selection." }, { status: 400 });
  }

  const loaded = loadLesson(body.topic);
  if (!loaded.ok) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const lesson = loaded.lesson;

  const timeline = body.walkthrough === true ? buildWalkthrough(lesson) : undefined;
  if (body.stepIndex < 0 || body.stepIndex >= (timeline ?? lesson.trace).length) {
    return NextResponse.json({ error: "Step is out of range." }, { status: 400 });
  }

  const rate = checkRateLimit(`ask:${clientKey(request)}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSeconds} seconds.` },
      { status: 429 },
    );
  }

  const result = await answerAboutMoment(
    lesson,
    body.stepIndex,
    parsedPick.data,
    question,
    llmFromEnv(),
    timeline,
  );
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result.result);
}
