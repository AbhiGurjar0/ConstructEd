"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { CallNode as CallNodeData, SceneState } from "@/lib/player/derive";
import { callColor } from "@/lib/player/colors";
import { formatArgs } from "@/lib/player/format";
import { usePlayerStore } from "@/store/player";
import { callStatusLine } from "./CallNode";

/** Where the side call stack sits (world x). */
export const STACK_X = 2.9;

const STACK_BASE_Y = -1.75;
const BLOCK_HEIGHT = 0.66;
const BLOCK_SPACING = 0.76;

function stackTitle(call: CallNodeData, generic = false): string {
  if (!call.name) return generic ? `Step ${call.id}` : `call ${call.id}`;
  return generic && call.args.length === 0
    ? call.name
    : `${call.name}(${formatArgs(call.args)})`;
}

type StackBlockProps = {
  call: CallNodeData;
  index: number;
  selected: boolean;
  generic?: boolean;
  onSelect: (id: number) => void;
};

/** One block in the side stack. It rises into place when a call becomes active. */
function StackBlock({ call, index, selected, generic = false, onSelect }: StackBlockProps) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const started = useRef(false);
  const targetY = STACK_BASE_Y + index * BLOCK_SPACING + BLOCK_HEIGHT / 2;
  const color = callColor(call.status, generic ? false : call.isBase);

  useFrame((state, rawDelta) => {
    const node = group.current;
    if (node) {
      const delta = Math.min(rawDelta, 0.05);
      if (!started.current) {
        node.position.y = targetY - 0.9;
        node.scale.setScalar(0.7);
        started.current = true;
      }
      const k = 1 - Math.exp(-delta * 10);
      node.position.y = THREE.MathUtils.lerp(node.position.y, targetY, k);
      const nextScale = THREE.MathUtils.lerp(node.scale.x, 1, k);
      node.scale.setScalar(nextScale);
    }
    if (material.current) {
      material.current.emissiveIntensity = index === 0 ? 0.45 : 0.05;
    }
  });

  return (
    <group ref={group} position={[0, targetY, 0]}>
      <RoundedBox
        args={[1.55, BLOCK_HEIGHT, 0.45]}
        radius={0.1}
        smoothness={4}
        castShadow
        onClick={(event) => {
          event.stopPropagation();
          onSelect(call.id);
        }}
      >
        <meshStandardMaterial
          ref={material}
          color={color}
          emissive={color}
          emissiveIntensity={0.1}
          roughness={0.45}
          metalness={0.2}
          transparent={call.status === "waiting"}
          opacity={call.status === "waiting" ? 0.5 : 1}
        />
      </RoundedBox>
      <Html
        center
        position={[0, 0, 0.3]}
        zIndexRange={[4, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className={`call-label ${call.status}${call.isBase && !generic ? " base" : ""}${selected ? " selected" : ""}`}>
          <span className="call-label-title">{stackTitle(call, generic)}</span>
          <span className="call-label-status">{callStatusLine(call, generic)}</span>
        </div>
      </Html>
    </group>
  );
}

/** Side view of the call stack: grows when a call starts, shrinks when it returns. */
export default function CallStack({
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
  const items = state.activeStack
    .map((id, index) => {
      const call = byId.get(id);
      return call ? { call, index } : null;
    })
    .filter((item): item is { call: CallNodeData; index: number } => item !== null);

  return (
    <group position={[STACK_X, 0, 0]}>
      <RoundedBox
        args={[1.8, 0.14, 0.7]}
        radius={0.05}
        position={[0, STACK_BASE_Y - 0.25, 0]}
      >
        <meshStandardMaterial color="#1e2438" roughness={0.85} />
      </RoundedBox>

      <Html center position={[0, 1.35, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">
          {generic ? "Stack" : "Call stack"} <span>top = active</span>
        </div>
      </Html>

      {items.map(({ call, index }) => (
        <StackBlock
          key={call.id}
          call={call}
          index={index}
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
