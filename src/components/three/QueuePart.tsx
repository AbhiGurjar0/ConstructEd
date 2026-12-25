"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type QueueItem = {
  id: string | number;
  label: string;
};

type Props = {
  items: QueueItem[];
  /** Item joining the back on this step (amber + "joining"). */
  enteringId?: string | number | null;
  /** Item leaving from the front on this step (teal + "leaving"). */
  leavingId?: string | number | null;
  onSelect?: (id: string | number) => void;
};

const ITEM_WIDTH = 1.15;
const ITEM_GAP = 0.25;

function QueueBlock({
  item,
  targetX,
  state,
  onSelect,
}: {
  item: QueueItem;
  targetX: number;
  state: "waiting" | "joining" | "leaving";
  onSelect?: (id: string | number) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const started = useRef(false);
  const material = useRef<THREE.MeshStandardMaterial>(null);

  const color = state === "joining" ? "#f59e0b" : state === "leaving" ? "#14b8a6" : "#475569";
  const statusText = state === "joining" ? "joining" : state === "leaving" ? "leaving" : "waiting";

  useFrame((_, rawDelta) => {
    const node = group.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 0.05);
    if (!started.current) {
      // New items enter from the back (right side).
      node.position.x = targetX + 1.4;
      node.scale.setScalar(0.75);
      started.current = true;
    }
    const k = 1 - Math.exp(-delta * 10);
    node.position.x = THREE.MathUtils.lerp(node.position.x, targetX, k);
    node.scale.setScalar(THREE.MathUtils.lerp(node.scale.x, 1, k));
    if (material.current) {
      material.current.emissiveIntensity = state === "waiting" ? 0.05 : 0.5;
    }
  });

  return (
    <group ref={group} position={[targetX, 0, 0]}>
      <RoundedBox
        args={[ITEM_WIDTH, 0.85, 0.45]}
        radius={0.12}
        smoothness={4}
        castShadow
        onClick={
          onSelect
            ? (event) => {
                event.stopPropagation();
                onSelect(item.id);
              }
            : undefined
        }
      >
        <meshStandardMaterial
          ref={material}
          color={color}
          emissive={color}
          emissiveIntensity={0.05}
          roughness={0.45}
          metalness={0.2}
        />
      </RoundedBox>
      <Html center position={[0, 0, 0.28]} style={{ pointerEvents: "none" }}>
        <div className={`call-label queue-${state}`}>
          <span className="call-label-title">{item.label}</span>
          <span className="call-label-status">{statusText}</span>
        </div>
      </Html>
    </group>
  );
}

/** Waiting line for the ticket-counter lesson: front is left, back is right. */
export default function QueuePart({ items, enteringId = null, leavingId = null, onSelect }: Props) {
  const step = ITEM_WIDTH + ITEM_GAP;
  const offset = ((items.length - 1) * step) / 2;

  return (
    <group>
      <Html center position={[0, 1.25, 0]} style={{ pointerEvents: "none" }}>
        <div className="stack-title">
          Queue <span>front ← served first · joins at back →</span>
        </div>
      </Html>

      {items.length === 0 ? (
        <Html center position={[0, 0, 0]} style={{ pointerEvents: "none" }}>
          <div className="call-label waiting">
            <span className="call-label-title">Queue is empty</span>
          </div>
        </Html>
      ) : null}

      {items.map((item, index) => {
        const state =
          item.id === leavingId ? "leaving" : item.id === enteringId ? "joining" : "waiting";
        return (
          <QueueBlock
            key={item.id}
            item={item}
            targetX={index * step - offset}
            state={state}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}
