"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { findLessonForQuery } from "@/lib/lesson/search";
import type { LessonSummary } from "@/lib/lesson/summary";

const CHIPS = [
  { label: "Factorial", query: "How does factorial work?" },
  { label: "Binary search", query: "Explain binary search" },
  { label: "Queue at a ticket counter", query: "Queue at a ticket counter" },
  { label: "Merge sort", query: "How does merge sort work?" },
] as const;

type Notice = {
  query: string;
  message: string;
  suggestions: LessonSummary[];
};

type ApiResult = {
  kind?: string;
  topic?: unknown;
  message?: unknown;
  suggestions?: unknown;
};

/**
 * Home search box (A5 + A6):
 * 1. saved lesson match -> opens instantly
 * 2. otherwise asks the server-side AI to build a new lesson file -> opens it (marked AI-generated)
 * 3. if AI is unavailable or fails -> friendly message with ready suggestions
 */
export default function HomeSearch({ lessons }: { lessons: LessonSummary[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function search(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const local = findLessonForQuery(trimmed, lessons);
    if (local.match) {
      setNotice(null);
      router.push(`/explain/${local.match.topic}`);
      return;
    }

    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/lessons/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      let data: ApiResult = {};
      try {
        data = (await response.json()) as ApiResult;
      } catch {
        data = {};
      }

      if (
        (data.kind === "saved" || data.kind === "generated") &&
        typeof data.topic === "string"
      ) {
        setNotice(null);
        router.push(`/explain/${data.topic}`);
        return;
      }

      const suggestions = Array.isArray(data.suggestions)
        ? (data.suggestions as LessonSummary[])
        : lessons.slice(0, 3);
      const message =
        typeof data.message === "string"
          ? data.message
          : "This concept is not supported yet.";
      setNotice({ query: trimmed, message, suggestions });
    } catch {
      setNotice({
        query: trimmed,
        message: "Could not reach the lesson service. Check your connection and try again.",
        suggestions: lessons.slice(0, 3),
      });
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void search(query);
  }

  return (
    <div className="home-search">
      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="home-search-input">
          What do you want to understand?
        </label>
        <input
          id="home-search-input"
          className="search-input"
          type="search"
          placeholder="What do you want to understand?"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          disabled={busy}
        />
        <button type="submit" className="btn btn-primary search-button" disabled={busy}>
          {busy ? "Thinking…" : "Find lesson"}
        </button>
      </form>

      <div className="search-chips" aria-label="Example topics">
        {CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="chip"
            disabled={busy}
            onClick={() => {
              setQuery(chip.query);
              void search(chip.query);
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <p className="input-help" role="status" aria-live="polite">
        {busy
          ? "Asking the AI to build a new 3D lesson for this concept…"
          : "Saved lessons open instantly. New concepts are built by AI and marked AI-generated."}
      </p>

      {notice ? (
        <div className="not-found" role="status">
          <p>
            <strong>“{notice.query}”</strong> — {notice.message}
          </p>
          {notice.suggestions.length > 0 ? (
            <div className="search-chips">
              {notice.suggestions.map((lesson) => (
                <Link
                  key={lesson.topic}
                  href={`/explain/${lesson.topic}`}
                  className="chip chip-link"
                >
                  {lesson.title}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="home-browse">
        <Link href="/library" className="text-link">
          Browse all topics in the library →
        </Link>
      </p>
    </div>
  );
}
