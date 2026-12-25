"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { AskPick, MistakeResult } from "@/lib/ai/types";
import { validateLesson, type InputValue, type Lesson } from "@/lib/lesson/schema";
import { CALL_COLORS } from "@/lib/player/colors";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import { formatArgs, formatValue } from "@/lib/player/format";
import { buildPrediction } from "@/lib/player/predict";
import type { ScenePick } from "@/lib/practice/types";
import { markCompleted } from "@/lib/progress";
import { hasRunner } from "@/lib/trace/runners";
import { useTraceRunner } from "@/lib/trace/useTraceRunner";
import { usePlayerStore } from "@/store/player";
import AskPanel from "./AskPanel";
import CallInspector from "./CallInspector";
import CodePanel from "./CodePanel";
import InputBox from "./InputBox";
import PlayerControls from "./PlayerControls";
import SimulateSceneView from "./SimulateSceneView";
import { usePlayerShortcuts, usePlayerTicker } from "./usePlayerTicker";

const LEGEND = [
  { label: "Active call", color: CALL_COLORS.active },
  { label: "Waiting call", color: CALL_COLORS.waiting },
  { label: "Base case", color: CALL_COLORS.base },
  { label: "Returned", color: CALL_COLORS.done },
] as const;

/**
 * Full Simulate screen: 3D stage, player controls, input box, study tools
 * (Predict mode, Mistake finder), code, inspector and "Ask about this moment".
 */
export default function SimulatePlayer({ lesson }: { lesson: Lesson }) {
  const loadLesson = usePlayerStore((s) => s.loadLesson);
  const setInputValue = usePlayerStore((s) => s.setInputValue);
  const stepIndex = usePlayerStore((s) => s.stepIndex);
  const playing = usePlayerStore((s) => s.playing);
  const pause = usePlayerStore((s) => s.pause);
  const next = usePlayerStore((s) => s.next);
  const goTo = usePlayerStore((s) => s.goTo);
  const selectedCallId = usePlayerStore((s) => s.selectedCallId);
  const selectCall = usePlayerStore((s) => s.selectCall);

  const { run, running, error: runnerError } = useTraceRunner();
  const [rebuilt, setRebuilt] = useState<{ base: Lesson; lesson: Lesson } | null>(null);
  const [actionError, setActionError] = useState<{ topic: string; message: string } | null>(null);

  const [predictMode, setPredictMode] = useState(false);
  const [predictChoice, setPredictChoice] = useState<{
    forStep: number;
    chosenId: string;
  } | null>(null);
  const [mistake, setMistake] = useState<MistakeResult | null>(null);
  const [mistakeLoading, setMistakeLoading] = useState(false);
  const [mistakeError, setMistakeError] = useState<string | null>(null);
  const [pickedItem, setPickedItem] = useState<ScenePick | null>(null);
  const replayTimer = useRef<number | null>(null);

  // A trace rebuilt from a different input belongs to the lesson it was built from.
  const activeLesson = rebuilt && rebuilt.base === lesson ? rebuilt.lesson : lesson;

  // Load the lesson into the player store whenever the route's lesson arrives.
  useEffect(() => {
    loadLesson(lesson);
  }, [lesson, loadLesson]);

  useEffect(() => {
    return () => {
      if (replayTimer.current !== null) window.clearTimeout(replayTimer.current);
    };
  }, []);

  const handleRun = useCallback(
    async (value: InputValue) => {
      setActionError(null);
      try {
        const trace = await run(lesson.topic, value);
        const updated: Lesson = { ...lesson, trace };
        const checked = validateLesson(updated);
        if (!checked.ok) throw new Error(checked.errors.join("; "));
        setRebuilt({ base: lesson, lesson: checked.lesson });
        loadLesson(checked.lesson);
        setInputValue(value);
        setPredictChoice(null);
        setPickedItem(null);
        setMistake(null);
        setMistakeError(null);
      } catch (cause) {
        setActionError({
          topic: lesson.topic,
          message: cause instanceof Error ? cause.message : "Could not rebuild the simulation.",
        });
      }
    },
    [lesson, run, loadLesson, setInputValue],
  );

  usePlayerTicker();
  usePlayerShortcuts();

  const state = useMemo(
    () => deriveSceneState(activeLesson, stepIndex),
    [activeLesson, stepIndex],
  );
  const event = state.currentEvent;
  const selectedCall = state.calls.find((call) => call.id === selectedCallId) ?? null;
  const parentCall =
    selectedCall?.parent != null
      ? (state.calls.find((call) => call.id === selectedCall.parent) ?? null)
      : null;

  // --- Predict mode (A7) ---
  const predictQuestion = useMemo(
    () => (predictMode ? buildPrediction(activeLesson, stepIndex) : null),
    [predictMode, activeLesson, stepIndex],
  );
  const activePredictionChoice =
    predictChoice && predictChoice.forStep === stepIndex ? predictChoice : null;
  const predictionCorrect =
    activePredictionChoice && predictQuestion
      ? activePredictionChoice.chosenId === predictQuestion.correctOptionId
      : null;
  const predictionPending =
    predictMode && predictQuestion !== null && activePredictionChoice === null;

  // Predict mode pauses the lesson until the learner answers.
  useEffect(() => {
    if (predictionPending && playing) pause();
  }, [predictionPending, playing, pause]);

  // If the selected call is no longer visible after rewinding, forget the selection.
  useEffect(() => {
    if (selectedCallId !== null && !state.calls.some((call) => call.id === selectedCallId)) {
      selectCall(null);
    }
  }, [state.calls, selectedCallId, selectCall]);

  // Mark the topic completed once the learner reaches the last step.
  useEffect(() => {
    if (stepIndex > 0 && stepIndex >= activeLesson.trace.length - 1) {
      markCompleted(activeLesson.topic);
    }
  }, [stepIndex, activeLesson]);

  const shownError =
    actionError?.topic === lesson.topic
      ? actionError.message
      : runnerError?.topic === lesson.topic
        ? runnerError.message
        : null;

  // --- Mistake finder (A7) ---
  async function findMistake() {
    if (mistakeLoading) return;
    setMistakeLoading(true);
    setMistakeError(null);
    try {
      const response = await fetch("/api/ai/mistake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: activeLesson.topic, stepIndex }),
      });
      let data: {
        source?: unknown;
        misunderstanding?: unknown;
        tip?: unknown;
        replayStep?: unknown;
        error?: unknown;
      } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        data = {};
      }
      if (
        !response.ok ||
        typeof data.misunderstanding !== "string" ||
        typeof data.replayStep !== "number"
      ) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Could not analyze this step right now.",
        );
      }
      setMistake({
        source: data.source === "ai" ? "ai" : "heuristic",
        misunderstanding: data.misunderstanding,
        tip: typeof data.tip === "string" ? data.tip : "",
        replayStep: Math.max(
          0,
          Math.min(Math.trunc(data.replayStep), activeLesson.trace.length - 1),
        ),
      });
    } catch (cause) {
      setMistakeError(
        cause instanceof Error ? cause.message : "Could not analyze this step right now.",
      );
    } finally {
      setMistakeLoading(false);
    }
  }

  function replayStep(target: number) {
    if (replayTimer.current !== null) {
      window.clearTimeout(replayTimer.current);
      replayTimer.current = null;
    }
    pause();
    const last = activeLesson.trace.length - 1;
    const goal = Math.max(0, Math.min(Math.trunc(target), last));
    const start = Math.max(0, goal - 1);
    goTo(start);
    if (start !== goal) {
      replayTimer.current = window.setTimeout(() => {
        goTo(goal);
        replayTimer.current = null;
      }, 700);
    }
  }

  // --- Ask about this moment (A7): which clicked item is being asked about ---
  let askPick: AskPick | null = null;
  let askLabel: string | null = null;
  if (selectedCall) {
    askPick = { kind: "call", id: selectedCall.id };
    askLabel = selectedCall.name
      ? `${selectedCall.name}(${formatArgs(selectedCall.args)})`
      : `Call ${selectedCall.id}`;
  } else if (pickedItem?.kind === "cell" && activeLesson.data?.array) {
    const value = activeLesson.data.array[pickedItem.index];
    if (value !== undefined) {
      askPick = pickedItem;
      askLabel = `Cell ${pickedItem.index} (value ${formatValue(value)})`;
    }
  } else if (pickedItem?.kind === "queue") {
    const queue = deriveQueueState(activeLesson, stepIndex);
    if (queue?.items.some((item) => item.label === pickedItem.label)) {
      askPick = pickedItem;
      askLabel = pickedItem.label;
    }
  }
  const askKey = askPick
    ? askPick.kind === "call"
      ? `call-${askPick.id}`
      : askPick.kind === "cell"
        ? `cell-${askPick.index}`
        : `queue-${askPick.label}`
    : "none";

  return (
    <main className="simulate">
      <header className="sim-header">
        <Link href="/" className="back-link">
          ← Concept3D
        </Link>
        <div className="sim-heading">
          <h1>{activeLesson.title}</h1>
          <p>
            {activeLesson.category} · {activeLesson.difficulty} · {activeLesson.trace.length} steps
          </p>
        </div>
        <nav className="header-links" aria-label="Lesson pages">
          <Link
            href={`/explain/${activeLesson.topic}`}
            className="btn btn-small btn-link"
          >
            Explain
          </Link>
          <Link
            href={`/practice/${activeLesson.topic}`}
            className="btn btn-small btn-link"
          >
            Practice
          </Link>
          <Link href="/library" className="btn btn-small btn-link">
            Library
          </Link>
        </nav>
        <span className={`status-badge status-${activeLesson.reviewStatus}`}>
          {activeLesson.reviewStatus}
        </span>
      </header>

      <div className="sim-body">
        <section className="sim-stage" aria-label="3D scene and controls">
          <SimulateSceneView
            lesson={activeLesson}
            onPick={(pick) => setPickedItem(pick)}
          />

          <div className="scene-legend" aria-label="Colour legend">
            {LEGEND.map((item) => (
              <span key={item.label} className="legend-item">
                <i style={{ background: item.color }} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>

          <p className="stage-hint">
            Drag to rotate · Scroll to zoom · Click a block, cell or person to inspect
          </p>
        </section>

        <aside className="sim-panel">
          <PlayerControls lesson={activeLesson} />

          <section className="panel-card study-tools" aria-label="Study tools">
            <h2>Study tools</h2>
            <div className="control-row">
              <button
                type="button"
                className="btn btn-small"
                aria-pressed={predictMode}
                onClick={() => {
                  setPredictMode((on) => !on);
                  setPredictChoice(null);
                }}
              >
                Predict mode
              </button>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => {
                  void findMistake();
                }}
                disabled={mistakeLoading}
              >
                {mistakeLoading ? "Thinking…" : "Find my mistake"}
              </button>
            </div>
            <p className="controls-hint">
              {predictMode
                ? "Predict mode is on: the player pauses and asks what happens next before revealing the step."
                : "Turn on Predict mode to quiz yourself before each next step."}
            </p>
            {mistakeError ? (
              <p className="input-error" role="alert">
                {mistakeError}
              </p>
            ) : null}
          </section>

          {predictMode ? (
            predictQuestion ? (
              <section
                className="panel-card predict-card"
                aria-live="polite"
                aria-label="Predict the next step"
              >
                <div className="now-head">
                  <span className="event-pill event-compare">Predict</span>
                  <span className="event-line">{predictQuestion.prompt}</span>
                </div>
                <h2>What happens next?</h2>
                <div className="predict-options">
                  {predictQuestion.options.map((option) => {
                    const isChosen = activePredictionChoice?.chosenId === option.id;
                    const reveal = activePredictionChoice !== null;
                    const isCorrectOption = option.id === predictQuestion.correctOptionId;
                    const className = [
                      "predict-option",
                      isChosen ? "selected" : "",
                      reveal && isCorrectOption ? "correct" : "",
                      reveal && isChosen && !isCorrectOption ? "wrong" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={className}
                        disabled={reveal}
                        onClick={() =>
                          setPredictChoice({ forStep: stepIndex, chosenId: option.id })
                        }
                      >
                        {reveal ? (
                          <span aria-hidden="true">
                            {isCorrectOption ? "✓ " : isChosen ? "✗ " : ""}
                          </span>
                        ) : null}
                        {option.text}
                      </button>
                    );
                  })}
                </div>
                {activePredictionChoice ? (
                  <>
                    <p className={predictionCorrect ? "feedback correct" : "feedback wrong"}>
                      {predictionCorrect ? "Correct!" : "Not quite."}
                    </p>
                    {!predictionCorrect ? (
                      <p className="now-text">{predictQuestion.explanation}</p>
                    ) : null}
                    <div className="transport">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          setPredictChoice(null);
                          next();
                        }}
                      >
                        Show next step
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="input-help">Pick the option that happens next.</p>
                )}
              </section>
            ) : (
              <section className="panel-card predict-card" aria-label="Predict mode">
                <h2>Predict mode</h2>
                <p className="input-help">
                  You are on the last step. Rewind or restart to predict again.
                </p>
              </section>
            )
          ) : null}

          {mistake ? (
            <section
              className="panel-card mistake-card"
              aria-live="polite"
              aria-label="Mistake finder"
            >
              <div className="now-head">
                <span className="event-pill event-update">Mistake finder</span>
                <span className="tag">
                  {mistake.source === "ai" ? "AI" : "Step analysis"}
                </span>
              </div>
              <h2>Likely misunderstanding</h2>
              <p className="now-text">{mistake.misunderstanding}</p>
              {mistake.tip ? <p className="input-help">{mistake.tip}</p> : null}
              <div className="transport">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => replayStep(mistake.replayStep)}
                >
                  Replay step {mistake.replayStep + 1}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setMistake(null)}
                >
                  Close
                </button>
              </div>
            </section>
          ) : null}

          {hasRunner(lesson.topic) && lesson.input ? (
            <InputBox
              key={lesson.topic}
              input={lesson.input}
              running={running}
              error={shownError}
              onRun={handleRun}
            />
          ) : null}

          <section
            className="panel-card now-card"
            aria-live="polite"
            aria-label="What is happening now"
          >
            <div className="now-head">
              <span className={`event-pill event-${event.type}`}>{event.type}</span>
              <span className="event-line">
                {event.line !== undefined ? `Line ${event.line}` : `Step ${stepIndex + 1}`}
              </span>
            </div>
            <h2>What is happening now</h2>
            <p className="now-text">{event.description}</p>
          </section>

          <CodePanel lesson={activeLesson} currentLine={event.line} />

          <CallInspector
            call={selectedCall}
            parent={parentCall}
            onClose={() => selectCall(null)}
          />

          {askPick && askLabel ? (
            <AskPanel
              key={`${askKey}-${stepIndex}`}
              topic={activeLesson.topic}
              stepIndex={stepIndex}
              pick={askPick}
              label={askLabel}
            />
          ) : null}
        </aside>
      </div>
    </main>
  );
}
