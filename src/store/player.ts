import { create } from "zustand";
import type { InputValue, Lesson } from "@/lib/lesson/schema";

export type { InputValue };

export const SPEEDS = [0.5, 1, 2] as const;
export type PlaybackSpeed = (typeof SPEEDS)[number];

type PlayerState = {
  topic: string | null;
  totalSteps: number;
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
  stepIndex: 0,
  playing: false,
  speed: 1,
  inputValue: 0,
  follow: false,
  selectedCallId: null,
  cameraResetCount: 0,

  loadLesson: (lesson) =>
    set({
      topic: lesson.topic,
      totalSteps: lesson.trace.length,
      stepIndex: 0,
      playing: false,
      inputValue: lesson.input?.default ?? 0,
      follow: false,
      selectedCallId: null,
    }),

  play: () => {
    const { stepIndex, totalSteps } = get();
    set({ playing: true, stepIndex: stepIndex >= totalSteps - 1 ? 0 : stepIndex });
  },

  pause: () => set({ playing: false }),

  togglePlay: () => {
    if (get().playing) {
      set({ playing: false });
    } else {
      get().play();
    }
  },

  next: () => {
    const { stepIndex, totalSteps } = get();
    if (stepIndex >= totalSteps - 1) {
      set({ playing: false });
      return;
    }
    set({ stepIndex: stepIndex + 1 });
  },

  previous: () => {
    const { stepIndex } = get();
    if (stepIndex <= 0) return;
    set({ stepIndex: stepIndex - 1 });
  },

  goTo: (index) => {
    const { totalSteps } = get();
    const clamped = Math.min(Math.max(Math.trunc(index), 0), totalSteps - 1);
    set({ stepIndex: clamped });
  },

  restart: () => set({ stepIndex: 0, playing: false, selectedCallId: null }),

  setSpeed: (speed) => set({ speed }),

  setInputValue: (inputValue) => set({ inputValue }),

  toggleFollow: () => set({ follow: !get().follow }),

  selectCall: (selectedCallId) => set({ selectedCallId }),

  resetCamera: () => set({ cameraResetCount: get().cameraResetCount + 1 }),
}));
