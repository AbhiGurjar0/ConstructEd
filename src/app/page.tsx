import HomeSearch from "@/components/home/HomeSearch";
import SceneView from "@/components/three/SceneView";
import { listLessonSummaries } from "@/lib/lesson/catalog";

export default function HomePage() {
  const lessons = listLessonSummaries();

  return (
    <main className="home">
      <SceneView />

      <div className="hero">
        <span className="brand">
          <span className="brand-mark" aria-hidden="true" />
          Concept3D
        </span>

        <div className="hero-copy">
          <span className="stage-badge">Step A5 · Pages</span>
          <h1>See any concept in 3D.</h1>
          <p>
            Type a concept or pick a topic, read a short 3D explanation, then run
            it step by step and test yourself.
          </p>
          <HomeSearch lessons={lessons} />
        </div>

        <div className="hint" aria-label="Camera controls">
          <span>Drag to rotate</span>
          <span>Scroll or pinch to zoom</span>
          <span>Right-drag to pan</span>
        </div>
      </div>
    </main>
  );
}
