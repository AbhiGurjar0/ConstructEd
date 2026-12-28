"use client";

import { Html } from "@react-three/drei";
import { FlowLine } from "./Arrow";
import type { SceneState } from "@/lib/player/derive";
import { usePlayerStore } from "@/store/player";
import CallNode from "./CallNode";
import type { CallLayout } from "@/lib/player/journey";
import type { StepClock } from "./useStepClock";

/** Growing call tree: one block per started call, joined to its parent. */
export default function CallTree({
  state,
  clock,
  layout,
  onPick,
  generic = false,
}: {
  state: SceneState;
  clock: StepClock;
  layout: CallLayout;
  onPick?: (callId: number) => void;
  generic?: boolean;
}) {
  const selectedId = usePlayerStore((s) => s.selectedCallId);
  const selectCall = usePlayerStore((s) => s.selectCall);
  const byId = new Map(state.calls.map((call) => [call.id, call]));

  return (
    <group>
      {state.calls.filter(c => c.parent === null && c.status !== "done").map(root => (
        <Html key={root.id} center position={[root.x, layout.dockY, 0]} style={{ pointerEvents: "none" }}>
          <div className="stack-title">Start</div>
        </Html>
      ))}
      {state.calls.flatMap((call) => {
        const parent = call.parent === null ? { x: call.x, y: layout.dockY } : byId.get(call.parent);
        if (!parent || (call.parent === null && call.status === "done")) return [];
        const entering = call.callStep === state.stepIndex;
        return [<FlowLine key={`edge-${call.id}`} clock={entering ? clock : undefined}
          color={entering ? "#5165cb" : "#8995ba"}
          points={[[parent.x, parent.y, 0], [call.x, call.y, 0]]} />];
      })}
      {state.calls.map((call) => (
        <CallNode
          key={call.id}
          call={call}
          clock={clock}
          width={layout.blockWidth}
          origin={call.parent === null ? { x: call.x, y: layout.dockY } : byId.get(call.parent)}
          entering={call.callStep === state.stepIndex}
          generic={generic}
          selected={selectedId === call.id}
          onSelect={(id) => {
            selectCall(selectedId === id ? null : id);
            onPick?.(id);
          }}
        />
      ))}
    </group>
  );
}
