"use client";

import { useMemo } from "react";
import { usePlayerStore } from "@/store/player";
import { diagramAt } from "@/lib/player/diagrams";
import WorkingValues from "./WorkingValues";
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
  return (
    <>
      {lesson.input?.type === "numberArray" && (stepOverride === undefined || !onPick) && (
        <WorkingValues lesson={lesson} index={index} title={diagram?.title} />
      )}
      <div className={dense ? "sim-canvas dense" : "sim-canvas"}>
        <SimulateScene
          diagram={diagram}
          lesson={lesson}
          stepOverride={stepOverride}
          focus={focus}
          onPick={onPick}
        />
      </div>
    </>
  );
}
