"use client";

import Link from "next/link";
import LessonHeader from "@/components/nav/LessonHeader";
import { useEffect, useState } from "react";
import SimulateSceneView from "@/components/player/SimulateSceneView";
import { chapterDestination, chapterFocus } from "@/lib/lesson/explain";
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
  const [step, setStep] = useState(0);
  const target = chapterDestination(lesson, safeIndex);

  // Play intermediate events when moving forward so a chapter change cannot
  // skip the base case or the arrival of someone in the queue.
  function openChapter(index: number) {
    const destination = chapterDestination(lesson, index);
    setChapterIndex(index);
    setStep(current => Math.min(current + 1, destination));
  }

  useEffect(() => {
    if (step >= target) return;
    const timer = window.setTimeout(() => setStep(step + 1), 1450);
    return () => window.clearTimeout(timer);
  }, [step, target]);

  const focus = chapterFocus(chapter.focusComponent);
  const atFirst = safeIndex <= 0;
  const atLast = safeIndex >= totalChapters - 1;

  return (
    <main className="simulate">
      <LessonHeader
        lesson={lesson}
        current="Explain"
        detail={`${totalChapters} chapters`}
      />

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

          <section className="panel-card" aria-live="polite">
            <h2>Step {step + 1} of {lesson.trace.length}</h2>
            <p className="now-text">{lesson.trace[step].description}</p>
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
                    onClick={() => openChapter(index)}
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
              onClick={() => openChapter(Math.max(0, safeIndex - 1))}
              disabled={atFirst}
            >
              Previous chapter
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => openChapter(Math.min(totalChapters - 1, safeIndex + 1))}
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
