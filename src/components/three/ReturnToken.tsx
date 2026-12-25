"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { ReturnToken as ReturnTokenData } from "@/lib/player/derive";
import { formatValue } from "@/lib/player/format";
import { TREE_SHIFT_X } from "./CallTree";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** A glowing token that carries a return value from a call up to its parent. */
export default function ReturnToken({
  token,
  generic = false,
}: {
  token: ReturnTokenData;
  generic?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(0);

  const startX = TREE_SHIFT_X + token.from.x;
  const startY = token.from.y;
  const endX = TREE_SHIFT_X + token.to.x;
  const endY = token.to.y;

  useFrame((_, rawDelta) => {
    const node = group.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 0.05);
    progress.current = Math.min(1, progress.current + delta / 0.9);
    const eased = easeOutCubic(progress.current);
    node.position.set(
      THREE.MathUtils.lerp(startX, endX, eased),
      THREE.MathUtils.lerp(startY, endY, eased),
      0.55,
    );
  });

  return (
    <group ref={group} position={[startX, startY, 0.55]}>
      <mesh>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.4} />
      </mesh>
      <Html center position={[0, 0.4, 0]} style={{ pointerEvents: "none" }}>
        <div className="token-label">
          {generic
            ? `next: ${formatValue(token.value)}`
            : `returns ${formatValue(token.value)}`}
        </div>
      </Html>
    </group>
  );
}
