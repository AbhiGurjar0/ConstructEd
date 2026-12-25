"use client";

import dynamic from "next/dynamic";
import type { ThumbKind } from "./thumb-kind";

const ThumbnailScene = dynamic(() => import("./ThumbnailScene"), {
  ssr: false,
  loading: () => <div className="thumb-loading" aria-hidden="true" />,
});

export default function LessonThumbnail({ kind }: { kind: ThumbKind }) {
  return (
    <div className="lesson-thumb" aria-hidden="true">
      <ThumbnailScene kind={kind} />
    </div>
  );
}
