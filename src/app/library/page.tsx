import LibraryView from "@/components/library/LibraryView";
import { listLessonSummaries } from "@/lib/lesson/catalog";

export default function LibraryPage() {
  const lessons = listLessonSummaries();
  return <LibraryView lessons={lessons} />;
}
