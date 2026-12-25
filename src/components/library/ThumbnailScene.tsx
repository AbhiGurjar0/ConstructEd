"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ThumbKind } from "./thumb-kind";

function ThumbObjects({ kind }: { kind: ThumbKind }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (group.current) group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.45;
  });

  if (kind === "recursion") {
    return (
      <group ref={group} position={[0, 0.1, 0]}>
        <RoundedBox args={[0.6, 0.38, 0.38]} radius={0.08} position={[0, 0.45, 0]}>
          <meshStandardMaterial color="#f59e0b" />
        </RoundedBox>
        <RoundedBox args={[0.6, 0.38, 0.38]} radius={0.08} position={[-0.42, 0, 0]}>
          <meshStandardMaterial color="#64748b" />
        </RoundedBox>
        <RoundedBox args={[0.6, 0.38, 0.38]} radius={0.08} position={[0.42, 0, 0]}>
          <meshStandardMaterial color="#a855f7" />
        </RoundedBox>
      </group>
    );
  }

  if (kind === "array") {
    return (
      <group ref={group}>
        {[-0.75, -0.25, 0.25, 0.75].map((x, index) => (
          <RoundedBox key={x} args={[0.4, 0.5, 0.3]} radius={0.07} position={[x, 0, 0]}>
            <meshStandardMaterial color={index === 2 ? "#f59e0b" : "#2563eb"} />
          </RoundedBox>
        ))}
      </group>
    );
  }

  return (
    <group ref={group}>
      {[-0.55, 0, 0.55].map((x, index) => (
        <RoundedBox key={x} args={[0.45, 0.45, 0.3]} radius={0.08} position={[x, 0, 0]}>
          <meshStandardMaterial
            color={index === 0 ? "#14b8a6" : index === 1 ? "#475569" : "#f59e0b"}
          />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Tiny 3D preview used on Library cards. No controls; rotates gently. */
export default function ThumbnailScene({ kind }: { kind: ThumbKind }) {
  return (
    <Canvas
      camera={{ position: [0, 0.4, 3.1], fov: 40 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 3, 4]} intensity={2} />
      <ThumbObjects kind={kind} />
    </Canvas>
  );
}
