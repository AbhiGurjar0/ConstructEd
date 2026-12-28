"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { ReturnToken as Token } from "@/lib/player/derive";
import { formatValue } from "@/lib/player/format";
import { FlowLine } from "./Arrow";
import { phase, returnPosition, trail } from "@/lib/player/journey";
import type { StepClock } from "./useStepClock";

/** After the frame reaches its call, carry the answer to the caller or result. */
export default function ReturnToken({ token, clock, fromStack, final, dockY, generic }: {
  token: Token;
  clock: StepClock;
  fromStack: boolean;
  final: boolean;
  dockY: number;
  generic: boolean;
}) {
  const group = useRef<Group>(null);
  const label = useRef<HTMLDivElement>(null);
  const target = useMemo(() => final ? { x: token.to.x, y: dockY } : token.to, [final, token.to, dockY]);
  const path = useMemo(() => trail(t => returnPosition(token.from, target, t)), [token.from, target]);
  useFrame(() => {
    const node = group.current;
    if (!node) return;
    const t = phase(clock.current, fromStack ? 0.49 : 0, 1);
    const { x, y, z } = returnPosition(token.from, target, t);
    node.position.set(x, y, z);
    const amount = phase(t, 0, 0.12) * (final ? 1 : 1 - phase(t, 0.84, 1));
    node.visible = amount > 0;
    node.scale.setScalar(Math.max(amount, 0.001));
    if (label.current) label.current.style.opacity = String(amount);
  }, -1);

  return (
    <>
      <FlowLine points={path} clock={clock} color="#078574" />
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[0.17, 24, 24]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.4} />
        </mesh>
        <Html center position={[0, 0.36, 0.2]} zIndexRange={[10, 9]} style={{ pointerEvents: "none" }}>
          <div ref={label} className="token-label">
            {generic ? "next: " : final ? "Result: " : "↑ "}{formatValue(token.value)}
          </div>
        </Html>
      </group>
    </>
  );
}
