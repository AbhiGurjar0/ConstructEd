import { buildWalkthrough, type PlayerStep } from "@/lib/player/walkthrough";
import { create } from "zustand";
import type { InputValue, Lesson } from "@/lib/lesson/schema";

export type { InputValue };

export const SPEEDS = [0.5, 1, 2] as const;
export type PlaybackSpeed = (typeof SPEEDS)[number];

type PlayerState = {
  topic: string | null;
  totalSteps: number;
  timeline: PlayerStep[];
  stepIndex: number;
  playing: boolean;
  speed: PlaybackSpeed;
  inputValue: InputValue;
  follow: boolean;
  selectedCallId: number | null;
  cameraResetCount: number;
  loadLesson: (lesson: Lesson) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  goTo: (index: number) => void;
  restart: () => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  setInputValue: (value: InputValue) => void;
  toggleFollow: () => void;
  selectCall: (id: number | null) => void;
  resetCamera: () => void;
};

/**
 * Player memory. Everything can be derived from `stepIndex` + the lesson, so
 * pause / step back are only a change of this number.
 */
export const usePlayerStore = create<PlayerState>((set, get) => ({
  topic: null,
  totalSteps: 1,
  timeline: [],
  stepIndex: 0,
  playing: false,
  speed: 1,
  inputValue: 0,
  follow: false,
  selectedCallId: null,
  cameraResetCount: 0,

  loadLesson: (lesson) => {
    const timeline = buildWalkthrough(lesson);
    set({
      topic: lesson.topic,
      timeline,
      totalSteps: timeline.length,
      stepIndex: 0,
      playing: false,
      inputValue: lesson.input?.default ?? 0,
      follow: false,
      selectedCallId: null,
    });
  },

  play: () => {
    const { stepIndex, totalSteps } = get();
    if (totalSteps <= 1) return;
    if (stepIndex >= totalSteps - 1) {
      set({ playing: true, stepIndex: 0, selectedCallId: null });
    } else {
      set({ playing: true });
    }
  },

  pause: () => set({ playing: false }),

  togglePlay: () => {
    if (get().playing) {
      set({ playing: false });
    } else {
      get().play();
    }
  },

  next: () => get().goTo(get().stepIndex + 1),

  previous: () => get().goTo(get().stepIndex - 1),

  goTo: (index) => {
    const { totalSteps } = get();
    const clamped = Math.min(Math.max(Math.trunc(index), 0), totalSteps - 1);
    set({ stepIndex: clamped, playing: get().playing && clamped < totalSteps - 1 });
  },

  restart: () => set({ stepIndex: 0, playing: false, selectedCallId: null }),

  setSpeed: (speed) => set({ speed }),

  setInputValue: (inputValue) => set({ inputValue }),

  toggleFollow: () => set({ follow: !get().follow }),

  selectCall: (selectedCallId) => set({ selectedCallId }),

  resetCamera: () => set({ cameraResetCount: get().cameraResetCount + 1 }),
}));
