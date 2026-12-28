"use client";

import Link from "next/link";
import { useState } from "react";
import { thumbKindFor } from "@/components/library/thumb-kind";
import type { LessonSummary } from "@/lib/lesson/summary";
import { useCompletedTopics } from "@/lib/progress";
import { lessonProgress } from "@/lib/profile";
import { Avatar, CoverArt, Icon, LessonArt } from "./ProfileArt";
import ProfileEditor from "./ProfileEditor";
import { updateProfile, useProfile } from "./useProfile";
import styles from "./profile.module.css";

const filters = ["All", "Saved", "Completed"] as const;

export default function ProfileView({ lessons }: { lessons: LessonSummary[] }) {
  const profile = useProfile();
  const completed = useCompletedTopics();
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [failed, setFailed] = useState(false);
  const { finished, savedLessons, next } = lessonProgress(lessons, completed, profile.saved);
  const visible = { All: lessons, Saved: savedLessons, Completed: finished }[filter];
  const percent = lessons.length ? Math.round(finished.length / lessons.length * 100) : 0;

  function toggleBookmark(topic: string) {
    const saved = updateProfile((current) => ({
      ...current,
      saved: current.saved.includes(topic)
        ? current.saved.filter((item) => item !== topic)
        : [...current.saved, topic],
    }));
    setFailed(!saved);
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <CoverArt />
        <Avatar color={profile.color} />
        <div className={styles.identity}>
          <span className={styles.eyebrow}>My profile</span>
          <h1>{profile.name}</h1>
          {profile.bio && <p>{profile.bio}</p>}
          <button className="btn" onClick={() => setEditing(true)}>
            <Icon name="edit" /> Edit profile
          </button>
        </div>
      </header>

      <div className={styles.columns}>
        <section className={styles.panel} aria-label="My lessons">
          <div className={styles.line}>
            <h2>My lessons</h2>
            <Link href="/library">Browse library <Icon name="arrow" /></Link>
          </div>
          <div className={styles.filters} role="group" aria-label="Filter lessons">
            {filters.map((label) => (
              <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
                {label}
              </button>
            ))}
          </div>
          {failed && <p role="alert" className="input-error">Allow browser storage to save lessons.</p>}
          <ul className={styles.list}>
            {visible.map((lesson) => {
              const saved = profile.saved.includes(lesson.topic);
              const done = completed.includes(lesson.topic);
              return (
                <li key={lesson.topic}>
                  <Link href={`/explain/${lesson.topic}`}>
                    <LessonArt kind={thumbKindFor(lesson.components)} />
                    <span className={styles.lesson}>
                      <strong>{lesson.title}</strong>
                      <span>{lesson.chapterCount} chapters · {lesson.stepCount} steps</span>
                      {lesson.reviewStatus === "ai-generated" && <span className="tag tag-ai">AI-generated</span>}
                      {done && <span className={styles.complete}><Icon name="check" /> Completed</span>}
                    </span>
                    <Icon name="next" />
                  </Link>
                  <button className={styles.iconButton} aria-pressed={saved}
                    aria-label={`Save ${lesson.title}`} onClick={() => toggleBookmark(lesson.topic)}>
                    <Icon name="save" filled={saved} />
                  </button>
                </li>
              );
            })}
          </ul>
          {!visible.length && (
            <div className={styles.empty} role="status">
              <p>{filter === "Saved" ? "Use the bookmark beside a lesson to save it here."
                : filter === "Completed" ? "Finish a simulation or practice session to see it here."
                : "No lessons are available yet."}</p>
              {filter !== "All" && <button className="btn" onClick={() => setFilter("All")}>View all lessons</button>}
            </div>
          )}
        </section>

        <aside className={styles.panel} aria-label="Learning progress">
          <h2>Learning progress</h2>
          <div className={styles.progress}>
            <div className={styles.ring}>
              <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
                <circle cx="50" cy="50" r="44" stroke="#e9edfc" strokeWidth="10" />
                {percent > 0 && <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="10"
                  strokeLinecap="round" pathLength="100" strokeDasharray={`${percent} 100`} />}
              </svg>
              <strong>{percent}%</strong>
            </div>
            <p><strong>{finished.length} of {lessons.length}</strong>Lessons completed</p>
          </div>
          <div className={styles.suggestion}>
            <span className={styles.eyebrow}>{next ? "Up next" : "My library"}</span>
            <h3>{next?.title ?? (lessons.length ? "Every lesson complete!" : "Find a lesson")}</h3>
            {next?.reviewStatus === "ai-generated" && <span className="tag tag-ai">AI-generated</span>}
            <p>{next?.summary || (lessons.length ? "Revisit a topic to practice what you learned." : "Search for a concept to get started.")}</p>
            <Link className="btn btn-primary" href={next ? `/explain/${next.topic}` : lessons.length ? "/library" : "/"}>
              {next ? "Start lesson" : lessons.length ? "Browse library" : "Find a topic"} <Icon name="arrow" />
            </Link>
          </div>
        </aside>
      </div>
    
      {editing && <ProfileEditor profile={profile} close={() => setEditing(false)} />}
    </main>
  );
}
