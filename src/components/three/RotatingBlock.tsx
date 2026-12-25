"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Mesh } from "three";

/**
 * A single rounded block that slowly turns on two axes.
 * It is the placeholder 3D object for Step A1 and will evolve into the
 * shared 3D component library (blocks, stack, tree, arrows, tokens).
 */
export default function RotatingBlock() {
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const block = mesh.current;
    if (!block) return;
    // Clamp delta so the motion stays smooth after a tab switch.
    const step = Math.min(delta, 0.05);
    block.rotation.y += step * 0.45;
    block.rotation.x += step * 0.2;
  });

  return (
    <RoundedBox
      ref={mesh}
      args={[1.4, 1.4, 1.4]}
      radius={0.14}
      smoothness={6}
      castShadow
      receiveShadow
      position={[0, 0.15, 0]}
    >
      <meshStandardMaterial color="#6d5cff" roughness={0.35} metalness={0.25} />
    </RoundedBox>
  );
}
