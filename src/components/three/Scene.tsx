"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, Grid, OrbitControls } from "@react-three/drei";
import RotatingBlock from "./RotatingBlock";

/**
 * The A1 3D stage: one rotating block on a subtle grid with camera controls.
 * Drag = rotate, scroll/pinch = zoom, right-drag/two-finger drag = pan.
 */
export default function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.2, 2.4, 4.2], fov: 42 }}
      aria-label="3D scene showing a rotating rounded block"
    >
      <color attach="background" args={["#0b0d17"]} />
      <fog attach="fog" args={["#0b0d17", 9, 20]} />

      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 6, 3]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-4, 2, -3]} intensity={12} color="#7dd3fc" />

      <RotatingBlock />

      <Grid
        position={[0, -0.71, 0]}
        args={[20, 20]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#27304f"
        sectionSize={2.5}
        sectionThickness={0.9}
        sectionColor="#3c4a7a"
        fadeDistance={16}
        fadeStrength={1.4}
        infiniteGrid
      />

      <ContactShadows
        position={[0, -0.7, 0]}
        opacity={0.5}
        scale={8}
        blur={2.2}
        far={4}
        color="#05060c"
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2 - 0.02}
        target={[0, 0.15, 0]}
      />
    </Canvas>
  );
}
