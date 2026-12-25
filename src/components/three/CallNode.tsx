"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { CallNode as CallNodeData } from "@/lib/player/derive";
import { callColor } from "@/lib/player/colors";
import { formatArgs, formatValue } from "@/lib/player/format";

type Props = {
  call: CallNodeData;
  selected: boolean;
  onSelect: (id: number) => void;
  /** AI "any concept" lessons use generic blocks, not recursion base cases. */
  generic?: boolean;
};

/** Text shown under the block name; colour is never the only signal. */
export function callStatusLine(call: CallNodeData, generic = false): string {
  if (!generic) {
    if (call.isBase) {
      return call.status === "done" && call.returnValue !== undefined
        ? `base case · returns ${formatValue(call.returnValue)}`
        : "base case";
    }
    if (call.status === "done" && call.returnValue !== undefined) {
      return `returns ${formatValue(call.returnValue)}`;
    }
    return call.status;
  }
  if (call.status === "done") {
    return call.returnValue !== undefined
      ? `done · value: ${formatValue(call.returnValue)}`
      : "done";
  }
  return call.status;
}

/** One block in the call tree. Drops in when its call starts; glows while active. */
export default function CallNode({ call, selected, onSelect, generic = false }: Props) {
  const inner = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const started = useRef(false);

  const color = callColor(call.status, generic ? false : call.isBase);
  const title = call.name
    ? generic && call.args.length === 0
      ? call.name
      : `${call.name}(${formatArgs(call.args)})`
    : generic
      ? `Step ${call.id}`
      : `call ${call.id}`;

  useFrame((state, rawDelta) => {
    const group = inner.current;
    if (group) {
      const delta = Math.min(rawDelta, 0.05);
      // First frame: start above the slot and slightly small, then ease in.
      if (!started.current) {
        group.position.y = 1.5;
        group.scale.setScalar(0.65);
        started.current = true;
      }
      const k = 1 - Math.exp(-delta * 9);
      group.position.y = THREE.MathUtils.lerp(group.position.y, 0, k);
      const nextScale = THREE.MathUtils.lerp(group.scale.x, 1, k);
      group.scale.setScalar(nextScale);
    }
    if (material.current) {
      const pulse =
        call.status === "active"
          ? 0.55 + 0.25 * Math.sin(state.clock.elapsedTime * 4)
          : call.status === "done"
            ? 0.18
            : 0;
      material.current.emissiveIntensity = pulse + (selected ? 0.25 : 0);
    }
  });

  return (
    <group position={[call.x, call.y, 0]}>
      <group ref={inner}>
        <RoundedBox
          args={[1.55, 0.85, 0.5]}
          radius={0.12}
          smoothness={4}
          castShadow
          onClick={(event) => {
            event.stopPropagation();
            onSelect(call.id);
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <meshStandardMaterial
            ref={material}
            color={color}
            emissive={color}
            emissiveIntensity={0}
            roughness={0.42}
            metalness={0.22}
            transparent={call.status === "waiting"}
            opacity={call.status === "waiting" ? 0.5 : 1}
          />
        </RoundedBox>

        <Html
          center
          position={[0, 0, 0.32]}
          zIndexRange={[5, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`call-label ${call.status}${call.isBase && !generic ? " base" : ""}${selected ? " selected" : ""}`}
          >
            <span className="call-label-title">{title}</span>
            <span className="call-label-status">{callStatusLine(call, generic)}</span>
          </div>
        </Html>
      </group>
    </group>
  );
}
