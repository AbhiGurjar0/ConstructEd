"use client";

import dynamic from "next/dynamic";

/**
 * Client-only wrapper so the WebGL canvas is never server-rendered.
 * All pages will reuse this once the player exists.
 */
const Scene = dynamic(() => import("./Scene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading" role="status">
      Loading 3D scene…
    </div>
  ),
});

export default function SceneView() {
  return (
    <div className="scene-view">
      <Scene />
    </div>
  );
}
