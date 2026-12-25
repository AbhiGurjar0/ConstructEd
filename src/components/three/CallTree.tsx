"use client";

import { Line } from "@react-three/drei";
import type { Point2, SceneState } from "@/lib/player/derive";
import { usePlayerStore } from "@/store/player";
import CallNode from "./CallNode";

/** Horizontal shift so the tree sits left of the call stack. */
export const TREE_SHIFT_X = -1.8;

function Edge({ from, to }: { from: Point2; to: Point2 }) {
  const points: [number, number, number][] = [
    [from.x, from.y, 0],
    [to.x, to.y, 0],
  ];
  return <Line points={points} color="#5b6785" lineWidth={1.5} transparent opacity={0.85} />;
}

/** Growing call tree: one block per started call, joined to its parent. */
export default function CallTree({
  state,
  onPick,
  generic = false,
}: {
  state: SceneState;
  onPick?: (callId: number) => void;
  generic?: boolean;
}) {
  const selectedId = usePlayerStore((s) => s.selectedCallId);
  const selectCall = usePlayerStore((s) => s.selectCall);
  const byId = new Map(state.calls.map((call) => [call.id, call]));

  return (
    <group position={[TREE_SHIFT_X, 0, 0]}>
      {state.calls.flatMap((call) => {
        if (call.parent === null) return [];
        const parent = byId.get(call.parent);
        if (!parent) return [];
        return [<Edge key={`edge-${call.parent}-${call.id}`} from={parent} to={call} />];
      })}
      {state.calls.map((call) => (
        <CallNode
          key={call.id}
          call={call}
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
