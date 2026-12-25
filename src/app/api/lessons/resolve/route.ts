import { NextResponse } from "next/server";
import { resolveConcept } from "@/lib/ai/resolve";
import type { ResolveResponse } from "@/lib/ai/types";

/** Reads lessons from disk and calls the server-side LLM (Node runtime by default). */
export async function POST(request: Request) {
  let query: unknown;
  try {
    const body = (await request.json()) as { query?: unknown };
    query = body?.query;
  } catch {
    const errorBody: ResolveResponse = {
      kind: "error",
      message: "Invalid request body.",
      suggestions: [],
    };
    return NextResponse.json(errorBody, { status: 400 });
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const rateLimitKey =
    forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";

  const result = await resolveConcept({ query, rateLimitKey });
  return NextResponse.json(result.body, { status: result.status });
}
