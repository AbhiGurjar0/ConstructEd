"use client";

import { useSyncExternalStore } from "react";
import { parseProfile, profileSchema, type Profile } from "@/lib/profile";

const key = "concept3d:profile";

function snapshot() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

export function useProfile() {
  return parseProfile(useSyncExternalStore(subscribe, snapshot, () => null));
}

// Read the latest value so saving a bio doesn't undo a bookmark from another tab.
export function updateProfile(change: (profile: Profile) => Profile): boolean {
  try {
    const updated = profileSchema.parse(change(parseProfile(snapshot())));
    localStorage.setItem(key, JSON.stringify(updated));
    window.dispatchEvent(new Event(key));
    return true;
  } catch {
    return false;
  }
}
