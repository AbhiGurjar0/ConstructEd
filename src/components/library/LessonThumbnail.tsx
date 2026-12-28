"use client";

import dynamic from "next/dynamic";
import type { ArrayView } from "@/lib/lesson/schema";
import type { ThumbKind } from "./thumb-kind";
import ViewThumb from "./thumb-art";

const ThumbnailScene = dynamic(() => import("./ThumbnailScene"), {
  ssr: false,
  loading: () => <div className="thumb-loading" aria-hidden="true" />,
});

// Advanced lessons draw a small 2D picture of their own algorithm view instead
// of opening a WebGL canvas for every card.
export default function LessonThumbnail({ kind, view, example }: {
  kind: ThumbKind;
  view?: ArrayView;
  example?: number[];
}) {
  if (view) return <ViewThumb view={view} example={example} />;
  return (
    <div className="lesson-thumb" aria-hidden="true">
      <ThumbnailScene kind={kind} />
    </div>
  );
}
