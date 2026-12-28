"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { deriveSceneState } from "@/lib/player/derive";
import type { Lesson } from "@/lib/lesson/schema";

const HomePreviewCanvas = dynamic(() => import("./HomePreviewCanvas"), {
  ssr: false,
  loading: () => (
    <div className="home-preview-loading" role="status">
      Loading 3D preview…
    </div>
  ),
});

/** Automatically loop the verified factorial trace with a caption for each step. */
export default function HomePreview({ lesson }: { lesson: Lesson }) {
  // Hold the full stack for one extra beat before the first return.
  const turn = lesson.trace.findIndex(event => event.type === "return");
  const last = lesson.trace.length;
  const [beat, setBeat] = useState(0);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const overview = beat === turn;
  const stepIndex = beat >= turn ? beat - 1 : beat;
  const scene = deriveSceneState(lesson, stepIndex);
  const event = scene.currentEvent;
  const returning = event.type === "return";
  const call = returning ? scene.calls.find(c => c.id === event.id)! : scene.calls.at(-1)!;
  const n = call.args[0];
  const previous = lesson.trace[stepIndex - 1];
  const expression = returning && previous?.type === "return"
    ? `${n} × ${previous.value} = ${event.value}`
    : event.description;
  const title = overview ? "Zoom out · All calls"
    : returning ? beat === last ? "Final answer" : "↑ Return"
    : call.isBase ? "Base case" : "↓ New call";
  const caption = overview
    ? "The last call finishes first. Watch the answers travel back up."
    : returning
      ? beat === last
        ? `${expression}. The stack is empty. Factorial of ${n} is ${event.value}.`
        : `${call.isBase ? "The base case gives us 1" : expression}. Remove fact(${n}) and pass ${event.value} to fact(${Number(n) + 1}).`
      : call.isBase
        ? "Add fact(1). We know its answer is 1, so we stop making calls."
        : `Add fact(${n}) to the stack. It needs ${n} × fact(${Number(n) - 1}), so it calls fact(${Number(n) - 1}).`;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      setReduced(motion.matches);
    }
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      setBeat(beat === last ? 0 : beat + 1);
    }, beat === last ? 5000 : 3800);
    return () => window.clearTimeout(timer);
  }, [ready, beat, last]);

  return (
    <div className="home-preview">
      <header><strong>{title}</strong> Step {beat + 1} of {last + 1}</header>
      <div className="preview-stage">
        <div className="preview-model">
          <HomePreviewCanvas lesson={lesson} stepIndex={stepIndex} overview={overview}
            reduced={reduced} onReady={setReady} />
        </div>
        <aside className="preview-stack">
          <strong>Call stack</strong>
          <small>{scene.activeStack.length ? "Top runs first" : "Empty"}</small>
          <div>
            {scene.calls.map(c => (
              <span key={c.id} className={c.status}>
                fact({String(c.args[0])})
                <small>{c.status === "active" ? c.isBase ? "Base case" : "Running" : "Waiting"}</small>
              </span>
            ))}
          </div>
        </aside>
      </div>
      <p className="home-preview-desc">{caption}</p>
    </div>
  );
}
