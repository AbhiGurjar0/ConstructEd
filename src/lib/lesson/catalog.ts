import { buildWalkthrough } from "../player/walkthrough";
import { listLessonTopics, loadLesson } from "./load";
import type { LessonSummary } from "./summary";

export type { CategoryGroup, LessonSummary } from "./summary";
export { groupLessonsByCategory } from "./summary";

/** All valid lessons on disk, as lightweight cards for Home and the Library. */
export function listLessonSummaries(): LessonSummary[] {
  const summaries: LessonSummary[] = [];
  for (const topic of listLessonTopics()) {
    const result = loadLesson(topic);
    if (!result.ok) continue;
    const lesson = result.lesson;
    summaries.push({
      topic: lesson.topic,
      title: lesson.title,
      summary: lesson.summary ?? "",
      category: lesson.category,
      difficulty: lesson.difficulty,
      reviewStatus: lesson.reviewStatus,
      components: lesson.components,
      keywords: lesson.keywords ?? [],
      chapterCount: lesson.chapters.length,
      view: lesson.data?.view,
      example: Array.isArray(lesson.input?.default) ? lesson.input.default : undefined,
      stepCount: buildWalkthrough(lesson).length,
    });
  }
  return summaries.sort(
    (a, b) => Number(a.difficulty === "advanced") - Number(b.difficulty === "advanced") ||
      a.category.localeCompare(b.category) || a.title.localeCompare(b.title),
  );
}
