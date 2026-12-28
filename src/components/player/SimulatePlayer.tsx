"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LessonHeader from "@/components/nav/LessonHeader";
import type { AskPick, MistakeResult } from "@/lib/ai/types";
import { validateLesson, type InputValue, type Lesson } from "@/lib/lesson/schema";
import { EVENT_SECONDS } from "@/lib/player/journey";
import { CALL_COLORS } from "@/lib/player/colors";
import { deriveSceneState } from "@/lib/player/derive";
import { deriveArrayState } from "@/lib/player/deriveArray";
import { deriveQueueState } from "@/lib/player/deriveQueue";
import { formatArgs, formatValue } from "@/lib/player/format";
import { buildWalkthrough, playbackIndex } from "@/lib/player/walkthrough";
import { buildPrediction } from "@/lib/player/predict";
import type { ScenePick } from "@/lib/practice/types";
import { markCompleted } from "@/lib/progress";
import { hasRunner } from "@/lib/trace/runners";
import { useTraceRunner } from "@/lib/trace/useTraceRunner";
import { usePlayerStore } from "@/store/player";
import AskPanel from "./AskPanel";
import CallInspector from "./CallInspector";
import CodePanel from "./CodePanel";
import ExecutionStage from "./ExecutionStage";
import InputBox from "./InputBox";
import PlayerControls from "./PlayerControls";
import SimulateSceneView from "./SimulateSceneView";
import { usePlayerShortcuts } from "./usePlayerTicker";

const CALL_LEGEND = [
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
  const stepIndex = usePlayerStore((s) => s.topic === lesson.topic ? s.stepIndex : 0);
  const stored = usePlayerStore((s) => s.topic === lesson.topic ? s.timeline : null);
  const timeline = useMemo(() => stored ?? buildWalkthrough(lesson), [stored, lesson]);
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
  const [theater, setTheater] = useState(false);
  const replayTimer = useRef<number | null>(null);

  // A trace rebuilt from a different input belongs to the lesson it was built from.
  const activeLesson = rebuilt && rebuilt.base === lesson ? rebuilt.lesson : lesson;

  // Load the lesson into the player store whenever the route's lesson arrives.
  useEffect(() => {
    loadLesson(lesson);
  }, [lesson, loadLesson]);

  const leaveTheater = useCallback(() => {
    setTheater(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);

  function enterTheater() {
    setTheater(true);
    // Native fullscreen when the browser allows it; the fixed overlay still
    // works as a full-screen view when the request is denied.
    void document.documentElement.requestFullscreen?.().catch(() => {});
  }

  useEffect(() => {
    if (!theater) return;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") leaveTheater();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [theater, leaveTheater]);

  useEffect(() => {
    function onFullscreenChange() {
      if (!document.fullscreenElement) setTheater(false);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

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
        if (Array.isArray(value) && lesson.input?.type === "numberArray") {
          // Keep the algorithm's chosen visualization for the new input. Practice
          // questions are tied to the saved example, so they are not carried over.
          updated.data = {
            ...(lesson.data?.view ? { view: lesson.data.view } : {}),
            array: [...value],
          };
          updated.input = { ...lesson.input, default: value };
        }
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

  usePlayerShortcuts();

  const current = timeline[stepIndex];
  const traceIndex = current?.traceIndex ?? 0;
  const state = useMemo(
    () => deriveSceneState(activeLesson, traceIndex),
    [activeLesson, traceIndex],
  );
  const event = current ?? state.currentEvent;
  const selectedCall = state.calls.find((call) => call.id === selectedCallId) ?? null;
  const parentCall =
    selectedCall?.parent != null
      ? (state.calls.find((call) => call.id === selectedCall.parent) ?? null)
      : null;

  // --- Predict mode (A7) ---
  const predictQuestion = useMemo(
    () => (predictMode ? buildPrediction(activeLesson, stepIndex, timeline) : null),
    [predictMode, activeLesson, stepIndex, timeline],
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
    if (stepIndex > 0 && stepIndex === timeline.length - 1) {
      markCompleted(activeLesson.topic);
    }
  }, [stepIndex, timeline, activeLesson]);

  const shownError =
    actionError?.topic === lesson.topic
      ? actionError.message
      : runnerError?.topic === lesson.topic
        ? runnerError.message
        : null;

  // --- Mistake finder (A7) ---
  async function findMistake() {
    if (mistakeLoading) return;
    // Custom arrays can have different steps from the server's saved example.
    if (activeLesson !== lesson && event.type === "update" && event.snapshot) {
      setMistake({
        source: "heuristic",
        misunderstanding: "Check which value belongs to the input and which belongs to a working variable.",
        tip: activeLesson.lineExplanations?.[(event.line ?? 1) - 1] ?? event.description,
        replayStep: stepIndex,
      });
      return;
    }
    setMistakeLoading(true);
    setMistakeError(null);
    try {
      const response = await fetch("/api/ai/mistake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: activeLesson.topic, stepIndex: traceIndex }),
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
        replayStep: Math.max(0, playbackIndex(timeline, data.replayStep)),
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
    const last = timeline.length - 1;
    const goal = Math.max(0, Math.min(Math.trunc(target), last));
    const start = Math.max(0, goal - 1);
    goTo(start);
    if (start !== goal) {
      replayTimer.current = window.setTimeout(() => {
        goTo(goal);
        replayTimer.current = null;
      }, (EVENT_SECONDS * 1000) / usePlayerStore.getState().speed);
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
    const value = deriveArrayState(activeLesson, traceIndex)?.values[pickedItem.index];
    if (value !== undefined) {
      askPick = pickedItem;
      askLabel = `Cell ${pickedItem.index} (value ${formatValue(value)})`;
    }
  } else if (pickedItem?.kind === "queue") {
    const queue = deriveQueueState(activeLesson, traceIndex);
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

  const showLegend = activeLesson.components.some(
    (part) => part === "callTree" || part === "callStack",
  );
  const legend = showLegend ? (
    <div className="scene-legend" aria-label="Colour legend">
      {CALL_LEGEND.map((item) => (
        <span key={item.label} className="legend-item">
          <i style={{ background: item.color }} aria-hidden="true" />
          {item.label}
        </span>
      ))}
    </div>
  ) : null;
  const scene = (
    <>
      <SimulateSceneView
        lesson={activeLesson}
        onPick={(pick) => setPickedItem(pick)}
      />
      {legend}
      <p className="stage-hint">
        Drag to rotate · Pinch or scroll to zoom · Select an item to inspect
      </p>
    </>
  );

  return (
    <main className={`simulate${theater ? " theater-open" : ""}`}>
      {theater ? (
        <div
          className="theater"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeLesson.title} full screen view`}
        >
          <header className="theater-bar">
            <div className="theater-title">
              <h1>{activeLesson.title}</h1>
              <p>
                {activeLesson.category.replaceAll("-", " ")} · {activeLesson.difficulty}
              </p>
            </div>
            <span className="theater-step">
              Step {stepIndex + 1} of {timeline.length}
            </span>
            <button type="button" className="btn btn-small theater-exit" onClick={leaveTheater}>
              ✕ Exit full screen
            </button>
          </header>

          <div className="theater-body">
            <ExecutionStage
              timeline={timeline}
              index={stepIndex}
              lines={activeLesson.code?.length ?? 0}
            >
              {scene}
            </ExecutionStage>

            <aside className="theater-side" aria-label="Code and playback controls">
              <PlayerControls lesson={activeLesson} predictionPending={predictionPending} />
              <CodePanel lesson={activeLesson} event={event} />
            </aside>
          </div>
        </div>
      ) : (
        <>
          <LessonHeader
            lesson={activeLesson}
            current="Simulate"
            detail={`${activeLesson.category.replaceAll("-", " ")} · ${activeLesson.difficulty} · ${timeline.length} steps`}
          />

          <div className="sim-body">
            <ExecutionStage
              timeline={timeline}
              index={stepIndex}
              lines={activeLesson.code?.length ?? 0}
              actions={
                <button
                  type="button"
                  className="btn btn-small stage-fullscreen"
                  onClick={enterTheater}
                  aria-label="Open full screen view with code and running flow"
                >
                  ⛶ Full screen
                </button>
              }
            >
              {scene}
            </ExecutionStage>

            <aside className="sim-panel">
          <PlayerControls lesson={activeLesson} predictionPending={predictionPending} />
          {!activeLesson.lineExplanations && (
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
          )}
          <CodePanel lesson={activeLesson} event={event} />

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
                disabled={mistakeLoading || event.type === "code"}
              >
                {mistakeLoading ? "Thinking…" : "Find my mistake"}
              </button>
            </div>
            <p className="controls-hint">
              {predictMode
                ? "Predict mode is on: the player pauses and asks what happens next before revealing the step."
                : "Turn on Predict mode to quiz yourself before each next step."}
            </p>
            {event.type === "code" && (
              <p className="controls-hint">Find my mistake is available when the simulation changes.</p>
            )}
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

          <CallInspector
            call={selectedCall}
            startStep={selectedCall ? playbackIndex(timeline, selectedCall.callStep) + 1 : 0}
            parent={parentCall}
            onClose={() => selectCall(null)}
          />

          {traceIndex >= 0 && askPick && askLabel && activeLesson !== lesson && activeLesson.input?.type === "numberArray" ? (
            <section className="panel-card" aria-label="Selected cell">
              <h2>{askLabel}</h2>
              <p>{activeLesson.lineExplanations?.[(event.line ?? 1) - 1]}</p>
              <p className="line-example">{event.description}</p>
            </section>
          ) : traceIndex >= 0 && askPick && askLabel ? (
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
        </>
      )}
    </main>
  );
}
