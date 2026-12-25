"use client";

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
  return (
    <div className="sim-canvas">
      <SimulateScene
        lesson={lesson}
        stepOverride={stepOverride}
        focus={focus}
        onPick={onPick}
      />
    </div>
  );
}
