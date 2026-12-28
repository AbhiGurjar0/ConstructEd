import { useId } from "react";
import { avatarColors, type Profile } from "@/lib/profile";
import type { ThumbKind } from "@/components/library/thumb-kind";
import styles from "./profile.module.css";

const icons = {
  edit: "M14 5l5 5m-15 5L16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1z",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  next: "m9 6 6 6-6 6",
  save: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z",
  close: "m6 6 12 12M6 18 18 6",
  check: "m4 12 5 5L20 6",
  device: "M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1ZM2 20h20",
};

export function Icon({ name, filled = false }: { name: keyof typeof icons; filled?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

export function Avatar({ color }: { color: Profile["color"] }) {
  const id = useId();
  return (
    <svg className={styles.avatar} viewBox="0 0 120 120" aria-hidden="true" style={{ color: avatarColors[color] }}>
      <defs>
        <linearGradient id={id} x2=".4" y2="1">
          <stop stopColor="#fff" /><stop offset=".65" stopColor="#f6f9ff" />
          <stop offset="1" stopColor="#c7d2fb" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="60" fill="currentColor" />
      <circle cx="46" cy="34" r="66" fill="#fff" opacity=".14" />
      <g transform="rotate(-8 60 60)">
        <path d="M60 42V23" stroke="white" strokeWidth="4" />
        <circle cx="60" cy="21" r="6" fill="#ffd567" />
        <rect x="12" y="54" width="96" height="23" rx="10" fill="#bacafa" />
        <rect x="19" y="34" width="82" height="63" rx="26" fill={`url(#${id})`} />
        <rect x="27" y="44" width="66" height="42" rx="19" fill="#172244" />
        <path d="M32 60Q37 41 76 47Q46 47 32 60" fill="#fff" opacity=".28" />
        <path d="M44 60v8m32-8v8" stroke="#95edff" strokeWidth="7" strokeLinecap="round" />
        <path d="M54 71q6 7 12 0" stroke="#fff" fill="none" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="m95 20 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="white" />
    </svg>
  );
}

export function LessonArt({ kind }: { kind: ThumbKind }) {
  return (
    <svg className={styles[kind]} width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
      {kind === "recursion" ? (
        <>
          <path d="M26 15v10H14v10m12-10h12v10" fill="none" stroke="currentColor" strokeWidth="2.5" />
          {[[20, 8], [8, 31], [32, 31]].map(([x, y]) => (
            <rect key={x} x={x} y={y} width="12" height="12" rx="4" fill="currentColor" />
          ))}
        </>
      ) : kind === "array" ? (
        <>
          <circle cx="22" cy="22" r="12" stroke="currentColor" fill="none" strokeWidth="4" />
          <path d="m31 31 10 10" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <path d="M16 22h12" stroke="currentColor" strokeWidth="3" strokeDasharray="3 1.5" />
        </>
      ) : (
        [0, 1, 2].map((i) => (
          <rect key={i} x={9 + i * 12} y="16" width="10" height="20" rx="4"
            fill="currentColor" opacity={1 - i * 0.24} />
        ))
      )}
    </svg>
  );
}

/** Isometric steps in the profile cover. */
export function CoverArt() {
  return (
    <svg viewBox="0 0 490 260" className={styles.cover} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="step-face" x2=".85" y2=".6">
          <stop stopColor="white" stopOpacity=".55" /><stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="step-edge" x2="0" y2="1">
          <stop stopColor="#2726a9" stopOpacity=".45" /><stop offset="1" stopColor="#252dbb" stopOpacity=".1" />
        </linearGradient>
        <radialGradient id="orb" cx=".32" cy=".22" r=".78">
          <stop stopColor="#fff4c3" /><stop offset=".55" stopColor="#ffd26d" /><stop offset="1" stopColor="#ff9b43" />
        </radialGradient>
        <pattern id="cover-dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#5d68d8" opacity=".26" />
        </pattern>
      </defs>
      <rect x="36" y="9" width="450" height="250" fill="url(#cover-dots)" />
      <circle cx="262" cy="192" r="169" fill="white" opacity=".34" />
      <ellipse cx="238" cy="151" rx="216" ry="62" transform="rotate(-20 238 151)" stroke="white" strokeWidth="2" />
      <circle cx="125" cy="122" r="16" fill="url(#orb)" />
      <circle cx="426" cy="170" r="9" fill="#8696fa" />
      <circle cx="210" cy="56" r="5" fill="#9473f6" />
      <path d="m170 67 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="white" />
      <path d="m394 42 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#5b68ee" />
      {["#4963ed", "#8892fb", "#b4b7ff"].map((color, i) => (
        <g key={color} transform={`translate(${318 - i * 78} ${104 + i * 47})`}>
          <path d="M-78 0H78V200H-78Z" fill={color} />
          <path d="M-78 0H0V200H-78Z" fill="url(#step-face)" />
          <path d="M0 0H78V200H0Z" fill="url(#step-edge)" />
          <path d="M-78 0 0-39 78 0 0 39Z" fill={color} />
          <path d="M-78 0 0-39 78 0 0 39Z" fill="url(#step-face)" stroke="#fff" strokeOpacity=".65" strokeLinejoin="round" />
          <path d="M0 39v126" stroke="white" strokeOpacity=".25" />
        </g>
      ))}
      <ellipse cx="319" cy="105" rx="17" ry="6" fill="#3134ae" opacity=".35" />
      <path d="M318 103V24" stroke="#252c70" strokeWidth="5" strokeLinecap="round" />
      <path d="M320 28c23-13 33 11 58 0l-9 16 9 17c-25 11-35-13-58 0Z" fill="#ffab39" />
      <path d="M320 28c23-13 33 11 58 0l-9 16c-22 7-26-12-49-2Z" fill="#ffd664" />
      <path d="m390 146 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="white" />
    </svg>
  );
}
