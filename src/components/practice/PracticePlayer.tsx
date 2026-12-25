"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import SimulateSceneView from "@/components/player/SimulateSceneView";
import type { Lesson } from "@/lib/lesson/schema";
import { buildPracticeQuestions, isCorrectPick } from "@/lib/practice/generate";
import type { ScenePick } from "@/lib/practice/types";
import { markCompleted } from "@/lib/progress";
import { usePlayerStore } from "@/store/player";

type AnswerStatus = "unanswered" | "correct" | "wrong";

/** Practice page: answer questions by clicking the 3D scene; replay a step you missed. */
export default function PracticePlayer({ lesson }: { lesson: Lesson }) {
  const questions = useMemo(() => buildPracticeQuestions(lesson), [lesson]);
  const loadLesson = usePlayerStore((s) => s.loadLesson);
  const selectCall = usePlayerStore((s) => s.selectCall);
  const pause = usePlayerStore((s) => s.pause);

  const total = questions.length;
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<AnswerStatus>("unanswered");
  const [sceneStep, setSceneStep] = useState(questions[0]?.sceneStep ?? 0);
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const replayTimer = useRef<number | null>(null);

  // Set up the shared player store for this lesson; camera follow is off for fixed steps.
  useEffect(() => {
    pause();
    selectCall(null);
    loadLesson(lesson);
  }, [lesson, loadLesson, pause, selectCall]);

  useEffect(() => {
    return () => {
      if (replayTimer.current !== null) window.clearInterval(replayTimer.current);
    };
  }, []);

  const question = questions[index];
  const correctCount = questions.reduce(
    (count, _, questionIndex) => count + (results[questionIndex] ? 1 : 0),
    0,
  );
  const answeredCount = Object.keys(results).length;

  function stopReplay() {
    if (replayTimer.current !== null) {
      window.clearInterval(replayTimer.current);
      replayTimer.current = null;
    }
  }

  function startReplay() {
    if (!question) return;
    stopReplay();
    const lastStep = lesson.trace.length - 1;
    let step = Math.max(0, Math.min(question.replayFrom, lastStep));
    const end = Math.max(step, Math.min(question.replayTo, lastStep));
    setSceneStep(step);
    if (step >= end) return;
    replayTimer.current = window.setInterval(() => {
      step += 1;
      setSceneStep(step);
      if (step >= end && replayTimer.current !== null) {
        window.clearInterval(replayTimer.current);
        replayTimer.current = null;
      }
    }, 900);
  }

  function handlePick(pick: ScenePick) {
    if (!question || status !== "unanswered") return;
    const correct = isCorrectPick(question, pick);
    setStatus(correct ? "correct" : "wrong");
    setResults((previous) => ({ ...previous, [index]: correct }));
  }

  function goToQuestion(nextIndex: number) {
    stopReplay();
    if (nextIndex >= total) {
      setFinished(true);
      markCompleted(lesson.topic);
      return;
    }
    setIndex(nextIndex);
    setStatus("unanswered");
    setSceneStep(questions[nextIndex].sceneStep);
    selectCall(null);
  }

  function restart() {
    stopReplay();
    setResults({});
    setFinished(false);
    setIndex(0);
    setStatus("unanswered");
    setSceneStep(questions[0]?.sceneStep ?? 0);
    selectCall(null);
  }

  return (
    <main className="simulate">
      <header className="sim-header">
        <Link href="/" className="back-link">
          ← Concept3D
        </Link>
        <div className="sim-heading">
          <h1>{lesson.title}</h1>
          <p>
            Practice · {total} {total === 1 ? "question" : "questions"}
          </p>
        </div>
        <nav className="header-links" aria-label="Lesson pages">
          <Link href={`/explain/${lesson.topic}`} className="btn btn-small btn-link">
            Explain
          </Link>
          <Link
            href={`/simulate/${lesson.topic}`}
            className="btn btn-primary btn-small btn-link"
          >
            Simulate
          </Link>
        </nav>
      </header>

      {total === 0 || !question ? (
        <div className="library-body">
          <section className="panel-card">
            <h2>No practice questions yet</h2>
            <p className="now-text">
              This lesson does not have practice questions yet. Try the simulation instead.
            </p>
            <div className="transport">
              <Link
                href={`/simulate/${lesson.topic}`}
                className="btn btn-primary btn-link"
              >
                Open Simulate
              </Link>
              <Link href="/library" className="btn btn-link">
                Back to Library
              </Link>
            </div>
          </section>
        </div>
      ) : finished ? (
        <div className="library-body">
          <section className="panel-card summary-card" aria-live="polite">
            <h2>Practice complete</h2>
            <p className="now-text">
              You answered {correctCount} of {total} questions correctly.
            </p>
            <ol className="summary-list">
              {questions.map((item, questionIndex) => (
                <li
                  key={item.id}
                  className={results[questionIndex] ? "summary-correct" : "summary-wrong"}
                >
                  <span aria-hidden="true">{results[questionIndex] ? "✓" : "✗"}</span>{" "}
                  {item.prompt}{" "}
                  <span className="sr-only">
                    {results[questionIndex] ? "correct" : "wrong"}
                  </span>
                </li>
              ))}
            </ol>
            <div className="transport">
              <button type="button" className="btn" onClick={restart}>
                Try again
              </button>
              <Link
                href={`/simulate/${lesson.topic}`}
                className="btn btn-primary btn-link"
              >
                Open Simulate
              </Link>
              <Link href="/library" className="btn btn-link">
                Back to Library
              </Link>
            </div>
          </section>
        </div>
      ) : (
        <div className="sim-body">
          <section className="sim-stage" aria-label="Practice 3D scene">
            <SimulateSceneView lesson={lesson} stepOverride={sceneStep} onPick={handlePick} />
            <p className="stage-hint">Click your answer in the 3D scene</p>
          </section>

          <aside className="sim-panel">
            <section className="panel-card" aria-label="Question">
              <div className="now-head">
                <span className="event-pill event-compare">
                  Question {index + 1} of {total}
                </span>
                <span className="event-line">
                  Score {correctCount} / {answeredCount}
                </span>
              </div>
              <h2>Question</h2>
              <p className="now-text">{question.prompt}</p>
            </section>

            <section className="panel-card" aria-live="polite" aria-label="Your answer">
              <h2>Your answer</h2>
              {status === "unanswered" ? (
                <p className="input-help">
                  Click a call block, array cell or person in the 3D scene.
                </p>
              ) : (
                <>
                  <p className={status === "correct" ? "feedback correct" : "feedback wrong"}>
                    {status === "correct" ? "Correct!" : "Not quite."}
                  </p>
                  <p className="now-text">{question.explanation}</p>
                </>
              )}
            </section>

            <div className="transport">
              {status === "wrong" ? (
                <button type="button" className="btn" onClick={startReplay}>
                  Replay this step
                </button>
              ) : null}
              {status !== "unanswered" ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => goToQuestion(index + 1)}
                >
                  {index + 1 >= total ? "Finish" : "Next question"}
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
