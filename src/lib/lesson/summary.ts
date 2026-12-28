import type { ArrayView, ComponentId, Difficulty, ReviewStatus } from "./schema";

/** Pure summary type + helpers safe for both server and client code. */
export type LessonSummary = {
  topic: string;
  title: string;
  summary: string;
  category: string;
  difficulty: Difficulty;
  reviewStatus: ReviewStatus;
  components: ComponentId[];
  keywords: string[];
  chapterCount: number;
  stepCount: number;
  view?: ArrayView;
  example?: number[];
};

export type CategoryGroup = { category: string; lessons: LessonSummary[] };

export function groupLessonsByCategory(lessons: LessonSummary[]): CategoryGroup[] {
  const groups = new Map<string, LessonSummary[]>();
  for (const lesson of lessons) {
    const list = groups.get(lesson.category) ?? [];
    list.push(lesson);
    groups.set(lesson.category, list);
  }
  return [...groups.entries()].map(([category, items]) => ({ category, lessons: items }));
}
