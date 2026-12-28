import LibraryView from "@/components/library/LibraryView";
import { listLessonSummaries } from "@/lib/lesson/catalog";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/library",
  "Lesson Library",
  "Browse interactive 3D lessons on data structures and algorithms. Explore a concept, run a simulation and test your understanding.",
);

export default function LibraryPage() {
  const lessons = listLessonSummaries();
  return <LibraryView lessons={lessons} />;
}
