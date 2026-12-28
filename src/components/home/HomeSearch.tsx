"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { findLessonForQuery } from "@/lib/lesson/search";
import type { LessonSummary } from "@/lib/lesson/summary";

const CHIPS = [
  { id: "recursion", label: "Recursion", query: "How does recursion work?" },
  { id: "binary-search", label: "Binary search", query: "Explain binary search" },
  { id: "queue", label: "Queue", query: "Queue at a ticket counter" },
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
 * Home search box (A5 + A6), restyled for the light Home page:
 * 1. saved lesson match -> opens instantly
 * 2. otherwise asks the server-side AI to build a new lesson file -> opens it (marked AI-generated)
 * 3. if AI is unavailable or fails -> friendly message with ready suggestions
 */
export default function HomeSearch({ lessons }: { lessons: LessonSummary[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeChip, setActiveChip] = useState<string | null>(null);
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
    <div className="home-v2-search">
      <form className="home-v2-search-form" role="search" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="home-search-input">
          What do you want to understand?
        </label>
        <input
          id="home-search-input"
          className="home-v2-search-input"
          type="search"
          placeholder='Try "binary search"'
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveChip(null);
          }}
          autoComplete="off"
          disabled={busy}
        />
        <button
          type="submit"
          className="home-v2-show-me"
          disabled={busy || query.trim().length === 0}
        >
          {busy ? "Thinking…" : "Show me"}
        </button>
      </form>

      <div className="home-v2-chips" aria-label="Example topics">
        {CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={`home-v2-chip${activeChip === chip.id ? " active" : ""}`}
            aria-pressed={activeChip === chip.id}
            disabled={busy}
            onClick={() => {
              setActiveChip(chip.id);
              setQuery(chip.query);
              void search(chip.query);
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <p className="home-v2-status" role="status" aria-live="polite">
        {busy ? "Asking the AI to build a new 3D lesson for this concept…" : ""}
      </p>

      {notice ? (
        <div className="home-v2-notice" role="status">
          <p>
            <strong>“{notice.query}”</strong> — {notice.message}
          </p>
          {notice.suggestions.length > 0 ? (
            <div className="home-v2-chips">
              {notice.suggestions.map((lesson) => (
                <Link
                  key={lesson.topic}
                  href={`/explain/${lesson.topic}`}
                  className="home-v2-chip chip-link"
                >
                  {lesson.title}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
