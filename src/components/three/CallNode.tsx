"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { CallNode as CallNodeData, Point2 } from "@/lib/player/derive";
import { callColor } from "@/lib/player/colors";
import { formatArgs, formatValue } from "@/lib/player/format";
import { phase } from "@/lib/player/journey";
import type { StepClock } from "./useStepClock";

type Props = {
  clock: StepClock;
  width: number;
  entering: boolean;
  origin?: Point2;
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
        ? `base · ${formatValue(call.returnValue)}`
        : "base case";
    }
    if (call.status === "done" && call.returnValue !== undefined) {
      return `= ${formatValue(call.returnValue)}`;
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

/** One block in the call tree. Travels from its caller and glows while active. */
export default function CallNode({ call, clock, width, origin, entering, selected, onSelect, generic = false }: Props) {
  const inner = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const label = useRef<HTMLDivElement>(null);

  const color = callColor(call.status, generic ? false : call.isBase);
  const title = call.name
    ? generic && call.args.length === 0
      ? call.name
      : `${call.name}(${formatArgs(call.args)})`
    : generic
      ? `Step ${call.id}`
      : `call ${call.id}`;

  useFrame((state) => {
    const group = inner.current;
    if (group) {
      const t = entering ? phase(clock.current, 0, 0.37) : 1;
      group.position.set(
        ((origin?.x ?? call.x) - call.x) * (1 - t),
        ((origin?.y ?? call.y) - call.y) * (1 - t),
        Math.sin(Math.PI * t) * 0.4,
      );
      group.scale.setScalar(0.25 + 0.75 * t);
      if (label.current) label.current.style.opacity = String(phase(t, 0.32, 0.72));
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
  }, -1);

  return (
    <group position={[call.x, call.y, 0]}>
      <group ref={inner}>
        <RoundedBox
          args={[width, 1.02, 0.5]}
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
            ref={label}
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
