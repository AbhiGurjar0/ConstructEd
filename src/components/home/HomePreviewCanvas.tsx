"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Grid, Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Lesson } from "@/lib/lesson/schema";
import { deriveSceneState, type CallNode, type CallStatus } from "@/lib/player/derive";
import { formatArgs } from "@/lib/player/format";

const BLOCK_SIZE: [number, number, number] = [2.1, 0.72, 1.18];
const DROP_HEIGHT = 0.7;

const COLOR_ACTIVE = new THREE.Color("#3d4ee8");
const COLOR_WAITING = new THREE.Color("#d5dbf9");
const COLOR_DONE = new THREE.Color("#a7b4f3");

function labelForCall(call: CallNode): string {
  if (!call.name) return `Step ${call.id}`;
  const name = call.name;
  return call.args.length > 0 ? `${name}(${formatArgs(call.args)})` : name;
}

/** Staircase layout: every deeper call sits down and to the right, like the mockup. */
function positionForDepth(depth: number, maxDepth: number): [number, number, number] {
  const center = maxDepth / 2;
  return [(depth - center) * 0.65, (center - depth) * 1.16, (depth - center) * 0.12];
}

type PreviewBlockProps = {
  call: CallNode;
  maxDepth: number;
  status: CallStatus | null;
  visible: boolean;
  reduced: boolean;
};

function PreviewBlock({ call, maxDepth, status, visible, reduced }: PreviewBlockProps) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const previousVisible = useRef(visible);

  const targetPosition = useMemo(
    () => new THREE.Vector3(...positionForDepth(call.depth, maxDepth)),
    [call.depth, maxDepth],
  );
  const targetColor = useMemo(() => {
    if (status === "active") return call.isBase ? new THREE.Color("#087565") : COLOR_ACTIVE;
    if (status === "done") return COLOR_DONE;
    return COLOR_WAITING;
  }, [status, call.isBase]);

  // Initial position/scale are fixed once so React re-renders never reset the
  // per-frame smooth animation.
  const [initial] = useState(() => {
    const base = positionForDepth(call.depth, maxDepth);
    return visible
      ? {
          position: [base[0], base[1] + DROP_HEIGHT, base[2]] as [number, number, number],
          scale: 0.86,
        }
      : { position: base, scale: 0.001 };
  });

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const node = group.current;
    const mat = material.current;
    if (!node || !mat) return;

    if (reduced) {
      node.position.copy(targetPosition);
      node.scale.setScalar(visible ? 1 : 0.001);
      mat.color.copy(targetColor);
      mat.emissiveIntensity = 0;
      return;
    }
    // A block that just became visible drops in smoothly from above.
    if (visible && !previousVisible.current) {
      node.position.set(
        targetPosition.x,
        targetPosition.y + DROP_HEIGHT,
        targetPosition.z,
      );
      node.scale.setScalar(0.86);
    }
    previousVisible.current = visible;

    const k = 1 - Math.exp(-delta * 7);
    const bob = status === "active" ? Math.sin(state.clock.elapsedTime * 2.4) * 0.03 : 0;
    node.position.x = THREE.MathUtils.lerp(node.position.x, targetPosition.x, k);
    node.position.y = THREE.MathUtils.lerp(node.position.y, targetPosition.y + bob, k);
    node.position.z = THREE.MathUtils.lerp(node.position.z, targetPosition.z, k);

    const targetScale = visible ? 1 : 0.001;
    node.scale.setScalar(THREE.MathUtils.lerp(node.scale.x, targetScale, k));

    const colorK = 1 - Math.exp(-delta * 6);
    mat.color.lerp(targetColor, colorK);
    mat.emissive.lerp(targetColor, colorK * 0.5);
    mat.emissiveIntensity = THREE.MathUtils.lerp(
      mat.emissiveIntensity,
      status === "active" ? 0.18 : 0,
      colorK,
    );
  });

  return (
    <group ref={group} position={initial.position} scale={initial.scale}>
      <RoundedBox args={BLOCK_SIZE} radius={0.14} smoothness={6}>
        <meshStandardMaterial
          ref={material}
          color={COLOR_WAITING}
          emissive={COLOR_WAITING}
          emissiveIntensity={0}
          roughness={0.42}
          metalness={0.04}
        />
      </RoundedBox>
      <Html
        center
        position={[0, 0.02, BLOCK_SIZE[2] / 2 + 0.04]}
        zIndexRange={[4, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          className={`home-preview-label${visible ? " visible" : ""}${
            status === "active" ? " active" : ""
          }`}
        >
          {labelForCall(call)}
          {status === "done" ? ` = ${call.returnValue}` : status === "active" && call.isBase ? " · Base" : ""}
        </div>
      </Html>
    </group>
  );
}

type PreviewProps = {
  lesson: Lesson;
  stepIndex: number;
  overview: boolean;
  reduced: boolean;
  onReady: (ready: boolean) => void;
};

function CameraFit({ depth, maxDepth, wide, reduced }: {
  depth: number;
  maxDepth: number;
  wide: boolean;
  reduced: boolean;
}) {
  const center = useRef(new THREE.Vector3());
  const focus = useMemo(() => wide ? new THREE.Vector3() :
    new THREE.Vector3(...positionForDepth(depth, maxDepth)), [wide, depth, maxDepth]);

  useFrame(({ camera, size }, dt) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 4);
    center.current.lerp(focus, k);
    const aspect = size.width / Math.max(1, size.height);
    const height = wide ? Math.max(5.6, 5 / aspect) : Math.max(3.75, 3.2 / aspect);
    const distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const z = THREE.MathUtils.lerp(camera.position.z, focus.z + distance, k);
    camera.position.set(center.current.x + distance * 0.09, center.current.y + distance * 0.19, z);
    camera.lookAt(center.current);
  });
  return null;
}

function PreviewContent({ lesson, stepIndex, overview, reduced }: PreviewProps) {
  const finalState = useMemo(
    () => deriveSceneState(lesson, lesson.trace.length - 1),
    [lesson],
  );
  const currentState = useMemo(() => deriveSceneState(lesson, stepIndex), [lesson, stepIndex]);
  const currentById = useMemo(
    () => new Map(currentState.calls.map((call) => [call.id, call])),
    [currentState],
  );
  const maxDepth = useMemo(
    () => finalState.calls.reduce((max, call) => Math.max(max, call.depth), 0),
    [finalState],
  );

  return (
    <>
      <CameraFit depth={currentById.get(currentState.activeId ?? -1)?.depth ?? 0}
        maxDepth={maxDepth} wide={overview || currentState.activeId === null} reduced={reduced} />

      <ambientLight intensity={0.95} />
      <hemisphereLight args={["#ffffff", "#dfe4ff", 1.05]} />
      <directionalLight position={[4, 8, 6]} intensity={2.2} />
      <pointLight position={[-5, 4, -4]} intensity={10} color="#c7cfff" />

      {finalState.calls.map((call) => {
        const current = currentById.get(call.id);
        return (
          <PreviewBlock
            key={call.id}
            call={current ?? call}
            reduced={reduced}
            maxDepth={maxDepth}
            status={current?.status ?? null}
            visible={current !== undefined}
          />
        );
      })}

      <Grid
        position={[0, -2.45, 0]}
        args={[30, 30]}
        cellSize={0.55}
        cellThickness={0.55}
        cellColor="#e5e9fb"
        sectionSize={2.75}
        sectionThickness={0.8}
        sectionColor="#d7ddf8"
        fadeDistance={24}
        fadeStrength={1.4}
        infiniteGrid
      />
      <ContactShadows
        position={[0, -2.44, 0]}
        opacity={0.22}
        scale={12}
        blur={2.6}
        far={6}
        color="#7c88cf"
      />
    </>
  );
}

/** Light, smoothly animated 3D preview of the factorial lesson for the Home page. */
export default function HomePreviewCanvas(props: PreviewProps) {
  return (
    <Canvas
      onCreated={() => props.onReady(true)}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 2, 10], fov: 32, near: 0.1, far: 60 }}
      aria-label="Animated 3D preview of the factorial recursion lesson"
    >
      <PreviewContent {...props} />
    </Canvas>
  );
}
