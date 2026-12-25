import { useSyncExternalStore } from "react";

/**
 * Tiny local progress store (localStorage) for the Library "completed" mark.
 * Accounts and server-side progress arrive in Version 2; for now this lives in the browser.
 */

const STORAGE_KEY = "concept3d:completed";
const CHANGE_EVENT = "concept3d:progress";

const EMPTY: string[] = [];
let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY;

function parseList(raw: string | null): string[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return EMPTY;
  }
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getCompletedTopics(): string[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parseList(raw);
  }
  return cachedList;
}

export function markCompleted(topic: string): void {
  if (typeof window === "undefined") return;
  const current = getCompletedTopics();
  if (current.includes(topic)) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...current, topic]));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Private mode or storage full: completion stays session-only, nothing breaks.
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getServerSnapshot(): string[] {
  return EMPTY;
}

/** React hook: list of completed topic ids, updated when markCompleted runs. */
export function useCompletedTopics(): string[] {
  return useSyncExternalStore(subscribe, getCompletedTopics, getServerSnapshot);
}
