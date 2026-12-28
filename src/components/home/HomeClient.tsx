"use client";

import HomePreview from "./HomePreview";
import HomeSearch from "./HomeSearch";
import type { Lesson } from "@/lib/lesson/schema";
import type { LessonSummary } from "@/lib/lesson/summary";

/** Light Home page: headline + existing search/chips on the left, live 3D lesson preview on the right. */
export default function HomeClient({
  lessons,
  demoLesson,
}: {
  lessons: LessonSummary[];
  demoLesson: Lesson;
}) {
  return (
    <main className="home-v2-body">
      <section className="home-v2-copy">
        <h1>
          See your
          <br />
          code think.
        </h1>
        <p className="home-v2-lede">
          Type a concept. Watch it happen in 3D, one step at a time. Then test if you really
          got it.
        </p>
        <HomeSearch lessons={lessons} />
      </section>

      <section className="home-v2-preview" aria-label="Factorial lesson preview">
        <HomePreview lesson={demoLesson} />
      </section>
    </main>
  );
}
