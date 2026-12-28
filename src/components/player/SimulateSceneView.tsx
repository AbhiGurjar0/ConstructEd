"use client";

import { useMemo, useRef, useState } from "react";
import { usePlayerStore } from "@/store/player";
import { diagramAt } from "@/lib/player/diagrams";
import type { Mark } from "@/lib/player/diagrams/model";
import WorkingValues from "./WorkingValues";
import NodePopup from "./NodePopup";
import dynamic from "next/dynamic";
import type { Lesson } from "@/lib/lesson/schema";
import type { ScenePick } from "@/lib/practice/types";

export type SceneFocus = "tree" | "stack" | null;

const SimulateScene = dynamic(() => import("./SimulateScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading" role="status">
      Loading 3D lesson…
    </div>
  ),
});

type Inspect = {
  key: string;
  mark: Mark;
  step: number;
  left: number;
  top: number;
};

type Props = {
  lesson: Lesson;
  /** Show a fixed trace step instead of the player store step (Explain, Practice). */
  stepOverride?: number;
  /** Camera focus for Explain chapters. */
  focus?: SceneFocus;
  /** Called when the learner clicks a call block, array cell or queue person (Practice). */
  onPick?: (pick: ScenePick) => void;
};

export default function SimulateSceneView({ lesson, stepOverride, focus, onPick }: Props) {
  const current = usePlayerStore(s => s.topic === lesson.topic ? s.timeline[s.stepIndex]?.traceIndex : undefined);
  const index = Math.max(stepOverride ?? current ?? 0, 0);
  const diagram = useMemo(() => diagramAt(lesson, index), [lesson, index]);
  const dense = lesson.trace.filter(event => event.type === "call").length > 4;
  const canvasRef = useRef<HTMLDivElement>(null);
  const [inspect, setInspect] = useState<Inspect | null>(null);
  // A node popup belongs to one step; hide and forget it once the step changes.
  if (inspect && inspect.step !== index) setInspect(null);
  const activeInspect = inspect && inspect.step === index ? inspect : null;
  // Practice uses clicks as answers; Simulate and Explain show node details.
  const inspectable = stepOverride === undefined || !onPick;

  function handleInspect(mark: Mark, point?: { clientX: number; clientY: number }) {
    const box = canvasRef.current?.getBoundingClientRect();
    const width = box?.width ?? 640;
    const height = box?.height ?? 420;
    let left = Math.max(12, width / 2 - 144);
    let top = Math.max(12, Math.min(height / 2 - 130, 64));
    if (box && point && (point.clientX !== 0 || point.clientY !== 0)) {
      const x = point.clientX - box.left;
      const y = point.clientY - box.top;
      left = Math.min(Math.max(x + 18, 12), Math.max(12, width - 300));
      top = Math.min(Math.max(y - 60, 12), Math.max(12, height - 300));
    }
    setInspect({ key: mark.key, mark, step: index, left, top });
  }

  return (
    <>
      {lesson.input?.type === "numberArray" && (stepOverride === undefined || !onPick) && (
        <WorkingValues lesson={lesson} index={index} title={diagram?.title} />
      )}
      <div ref={canvasRef} className={dense ? "sim-canvas dense" : "sim-canvas"}>
        <SimulateScene
          diagram={diagram}
          lesson={lesson}
          stepOverride={stepOverride}
          focus={focus}
          onPick={onPick}
          onInspect={inspectable ? handleInspect : undefined}
          selectedKey={inspectable ? activeInspect?.key ?? null : undefined}
          onSelectedKeyChange={
            inspectable
              ? (key) => {
                  if (!key) setInspect(null);
                }
              : undefined
          }
        />
        {inspectable && activeInspect ? (
          <NodePopup
            lesson={lesson}
            stepIndex={index}
            mark={activeInspect.mark}
            title={diagram?.title}
            style={{ left: activeInspect.left, top: activeInspect.top }}
            onClose={() => setInspect(null)}
          />
        ) : null}
      </div>
    </>
  );
}
