import { getPageLesson, lessonMetadata } from "@/lib/metadata";
import PracticePlayer from "@/components/practice/PracticePlayer";
import { listLessonTopics } from "@/lib/lesson/load";

type PageProps = {
  params: Promise<{ topic: string }>;
};

/** Lesson pages are prerendered from content/; wait for the lesson before rendering. */
export const instant = false;

export function generateStaticParams() {
  return listLessonTopics().map((topic) => ({ topic }));
}

export async function generateMetadata({ params }: PageProps) {
  return lessonMetadata((await params).topic, "Practice");
}

export default async function PracticePage({ params }: PageProps) {
  const { topic } = await params;
  const lesson = getPageLesson(topic);
  return <PracticePlayer key={lesson.topic} lesson={lesson} />;
}
