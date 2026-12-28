"use client";

import { useState, type FormEvent } from "react";
import type { AskPick } from "@/lib/ai/types";

type Props = {
  topic: string;
  stepIndex: number;
  pick: AskPick;
  label: string;
};

/** "Ask about this moment": click an item in 3D, then ask why it is there. */
export default function AskPanel({ topic, stepIndex, pick, label }: Props) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<{ source: "ai" | "trace"; answer: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic, stepIndex, walkthrough: true, pick, question: trimmed }),
      });
      let data: { source?: unknown; answer?: unknown; error?: unknown } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        data = {};
      }
      if (!response.ok || typeof data.answer !== "string") {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not answer that question right now.",
        );
      }
      setAnswer({ source: data.source === "ai" ? "ai" : "trace", answer: data.answer });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not answer that question right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel-card ask-panel" aria-label="Ask about this moment">
      <h2>Ask about this moment</h2>
      <p className="input-help">Selected: {label}</p>
      <form className="input-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="ask-input">
          Ask why this is here
        </label>
        <input
          id="ask-input"
          className="input-field"
          type="text"
          placeholder="Why is this here?"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={loading}
        />
        <button
          type="submit"
          className="btn btn-primary btn-small"
          disabled={loading || question.trim().length === 0}
        >
          {loading ? "Asking…" : "Ask"}
        </button>
      </form>
      {error ? (
        <p className="input-error" role="alert">
          {error}
        </p>
      ) : null}
      {answer ? (
        <div className="ask-answer" aria-live="polite">
          <span className="tag">{answer.source === "ai" ? "AI answer" : "From the trace"}</span>
          <p className="now-text">{answer.answer}</p>
        </div>
      ) : null}
    </section>
  );
}
