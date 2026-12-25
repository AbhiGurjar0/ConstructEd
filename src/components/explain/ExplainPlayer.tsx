"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SimulateSceneView from "@/components/player/SimulateSceneView";
import { chapterFocus, chapterStep } from "@/lib/lesson/explain";
import type { Lesson } from "@/lib/lesson/schema";
import { usePlayerStore } from "@/store/player";

/** Explain page: chapter text on the side, 3D scene + focused camera on the left. */
export default function ExplainPlayer({ lesson }: { lesson: Lesson }) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const selectCall = usePlayerStore((s) => s.selectCall);
  const pause = usePlayerStore((s) => s.pause);

  // Clear leftover Simulate selection / playback when entering Explain.
  useEffect(() => {
    selectCall(null);
    pause();
  }, [selectCall, pause]);

  const totalChapters = lesson.chapters.length;
  const safeIndex = Math.min(chapterIndex, totalChapters - 1);
  const chapter = lesson.chapters[safeIndex];
  const step = chapterStep(safeIndex, totalChapters, lesson.trace.length);
  const focus = chapterFocus(chapter.focusComponent);
  const atFirst = safeIndex <= 0;
  const atLast = safeIndex >= totalChapters - 1;

  return (
    <main className="simulate">
      <header className="sim-header">
        <Link href="/" className="back-link">
          ← Concept3D
        </Link>
        <div className="sim-heading">
          <h1>{lesson.title}</h1>
          <p>Explain · {totalChapters} chapters</p>
        </div>
        <nav className="header-links" aria-label="Lesson pages">
          <Link
            href={`/simulate/${lesson.topic}`}
            className="btn btn-primary btn-small btn-link"
          >
            Simulate an example →
          </Link>
          <Link href={`/practice/${lesson.topic}`} className="btn btn-small btn-link">
            Practice
          </Link>
        </nav>
        <span className={`status-badge status-${lesson.reviewStatus}`}>
          {lesson.reviewStatus}
        </span>
      </header>

      <div className="sim-body">
        <section className="sim-stage" aria-label="3D explanation">
          <SimulateSceneView lesson={lesson} stepOverride={step} focus={focus} />
          <p className="stage-hint">
            Drag to rotate · Scroll to zoom · Chapter {safeIndex + 1} of {totalChapters}
          </p>
        </section>

        <aside className="sim-panel explain-panel">
          <section className="panel-card" aria-label="Chapter">
            <span className="event-pill event-call">
              Chapter {safeIndex + 1} of {totalChapters}
            </span>
            <h2>{chapter.title}</h2>
            <p className="now-text">{chapter.text}</p>
          </section>

          <nav className="panel-card chapter-list" aria-label="Chapters">
            <h2>Chapters</h2>
            <ol>
              {lesson.chapters.map((item, index) => (
                <li key={item.title}>
                  <button
                    type="button"
                    className={
                      index === safeIndex ? "chapter-button active" : "chapter-button"
                    }
                    aria-current={index === safeIndex ? "step" : undefined}
                    onClick={() => setChapterIndex(index)}
                  >
                    <span className="chapter-number">{index + 1}</span>
                    <span>{item.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="transport">
            <button
              type="button"
              className="btn"
              onClick={() => setChapterIndex(Math.max(0, safeIndex - 1))}
              disabled={atFirst}
            >
              Previous chapter
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setChapterIndex(Math.min(totalChapters - 1, safeIndex + 1))}
              disabled={atLast}
            >
              Next chapter
            </button>
          </div>

          {atLast ? (
            <Link
              href={`/simulate/${lesson.topic}`}
              className="btn btn-primary btn-link"
            >
              Simulate an example →
            </Link>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
