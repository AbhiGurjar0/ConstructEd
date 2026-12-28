"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { groupLessonsByCategory, type LessonSummary } from "@/lib/lesson/summary";
import { useCompletedTopics } from "@/lib/progress";
import LessonThumbnail from "./LessonThumbnail";
import { thumbKindFor } from "./thumb-kind";

const DIFFICULTY_OPTIONS = ["all", "beginner", "intermediate", "advanced"] as const;

/** Topic library: cards grouped by category with filters, 3D thumbnails and completed marks. */
export default function LibraryView({ lessons }: { lessons: LessonSummary[] }) {
  const completed = useCompletedTopics();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState<string>("all");

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(lessons.map((lesson) => lesson.category)))],
    [lessons],
  );

  const searchText = query.trim().toLowerCase().replaceAll("-", " ");
  const filtered = useMemo(
    () =>
      lessons.filter(
        (lesson) =>
          [lesson.title, lesson.topic, lesson.category, ...lesson.keywords].some(text =>
            text.toLowerCase().replaceAll("-", " ").includes(searchText)) &&
          (category === "all" || lesson.category === category) &&
          (difficulty === "all" || lesson.difficulty === difficulty),
      ),
    [lessons, category, difficulty, searchText],
  );

  const groups = useMemo(() => groupLessonsByCategory(filtered), [filtered]);

  return (
    <main className="library-body">
      <header className="library-heading">
        <h1>Topic library</h1>
        <p>
          {filtered.length === lessons.length ? lessons.length : `${filtered.length} of ${lessons.length}`} lessons · {lessons.filter((item) => completed.includes(item.topic)).length} completed
        </p>
      </header>

      <div className="filter-row" role="group" aria-label="Filters">
        <input
          className="input-field library-search"
          type="search"
          aria-label="Search lessons"
          placeholder="Search lessons or keywords"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        <div className="filter-group">
          <span className="control-label">Category</span>
          <div className="segmented">
            {categories.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
              >
                {value === "all" ? "All" : value.replaceAll("-", " ")}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <span className="control-label">Difficulty</span>
          <div className="segmented">
            {DIFFICULTY_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={difficulty === value}
                onClick={() => setDifficulty(value)}
              >
                {value === "all" ? "All" : value.replaceAll("-", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="empty-note">No lessons match these filters.</p>
      ) : null}

      <div className="library-groups">
        {groups.map((group) => (
          <section key={group.category} className="library-group" aria-label={group.category}>
            <h2>{group.category.replaceAll("-", " ")}</h2>
            <div className="card-grid">
              {group.lessons.map((lesson) => {
                const done = completed.includes(lesson.topic);
                return (
                  <article key={lesson.topic} className="lesson-card">
                    <LessonThumbnail
                      kind={thumbKindFor(lesson.components)}
                      view={lesson.view}
                      example={lesson.example}
                    />
                    <div className="lesson-card-body">
                      <div className="lesson-card-tags">
                        <span className="tag">{lesson.difficulty}</span>
                        {lesson.reviewStatus === "ai-generated" ? (
                          <span className="tag tag-ai">AI-generated</span>
                        ) : null}
                        {done ? <span className="tag tag-done">✓ Completed</span> : null}
                      </div>
                      <h3>
                        <Link href={`/explain/${lesson.topic}`}>{lesson.title}</Link>
                      </h3>
                      <p className="lesson-card-summary">{lesson.summary}</p>
                      <p className="lesson-meta">
                        {lesson.chapterCount} chapters · {lesson.stepCount} steps
                      </p>
                      <div className="lesson-actions">
                        <Link
                          href={`/explain/${lesson.topic}`}
                          className="btn btn-primary btn-small btn-link"
                        >
                          Explain
                        </Link>
                        <Link
                          href={`/simulate/${lesson.topic}`}
                          className="btn btn-small btn-link"
                        >
                          Simulate
                        </Link>
                        <Link
                          href={`/practice/${lesson.topic}`}
                          className="btn btn-small btn-link"
                        >
                          Practice
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
