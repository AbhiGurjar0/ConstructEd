import Link from "next/link";
import type { Lesson } from "@/lib/lesson/schema";

const pages = ["Explain", "Simulate", "Practice"] as const;

type Props = {
  lesson: Lesson;
  current: (typeof pages)[number];
  detail: string;
};

export default function LessonHeader({ lesson, current, detail }: Props) {
  return (
    <header className="sim-header">
      <Link href="/library" className="btn btn-link lesson-back">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 12H4m7-7-7 7 7 7" />
        </svg>
        Back to Library
      </Link>
      <div className="sim-heading">
        <h1>{lesson.title}</h1>
        <p>
          {detail}
          <span className={`status-badge status-${lesson.reviewStatus}`}>
            {lesson.reviewStatus}
          </span>
        </p>
      </div>
      <nav className="header-links" aria-label="Lesson pages">
        {pages.map((page) => (
          <Link
            key={page}
            href={`/${page.toLowerCase()}/${lesson.topic}`}
            aria-current={page === current ? "page" : undefined}
          >
            {page}
          </Link>
        ))}
      </nav>
    </header>
  );
}
