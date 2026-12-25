"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";

type Vec3 = [number, number, number];

type Props = {
  from: Vec3;
  to: Vec3;
  color?: string;
};

const UP = new THREE.Vector3(0, 1, 0);
const CONE_HEIGHT = 0.3;

/** A 3D arrow between two points (shaft + cone head). Used for pointers and flows. */
export default function Arrow({ from, to, color = "#94a3b8" }: Props) {
  const geometry = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const length = direction.length();
    if (length < 0.001) return null;
    const normal = direction.clone().normalize();
    const shaftEnd = end.clone().addScaledVector(normal, -CONE_HEIGHT);
    const coneCenter = end.clone().addScaledVector(normal, -CONE_HEIGHT / 2);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    return { shaftEnd, coneCenter, quaternion };
  }, [from, to]);

  if (!geometry) return null;

  const points: Vec3[] = [from, [geometry.shaftEnd.x, geometry.shaftEnd.y, geometry.shaftEnd.z]];

  return (
    <group>
      <Line points={points} color={color} lineWidth={1.8} />
      <mesh position={geometry.coneCenter} quaternion={geometry.quaternion}>
        <coneGeometry args={[0.09, CONE_HEIGHT, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}
