import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePlayerStore } from "@/store/player";
import { loadLesson } from "../lesson/load";
import { startCountdown, stepDuration } from "./playback";

const player = usePlayerStore.getState;

describe("Simulate playback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const lesson = loadLesson("longest-increasing-subsequence");
    if (!lesson.ok) throw new Error(lesson.errors.join(", "));
    player().loadLesson(lesson.lesson);
    player().setSpeed(.5);
  });

  afterEach(() => {
    vi.useRealTimers();
    usePlayerStore.setState(usePlayerStore.getInitialState(), true);
  });

  it("stops on arrival at step 44 and replays the same input and speed immediately", () => {
    const { timeline, inputValue } = player();
    expect(timeline).toHaveLength(44);
    player().goTo(42);
    player().play();
    player().next();
    expect(player()).toMatchObject({ stepIndex: 43, playing: false });
    player().togglePlay();
    expect(player()).toMatchObject({ stepIndex: 0, playing: true, speed: .5, inputValue });
    expect(player().timeline).toBe(timeline);
    player().goTo(43);
    expect(player().playing).toBe(false);
    player().previous();
    player().play();
    expect(player()).toMatchObject({ stepIndex: 42, playing: true });
  });

  it("counts down the short opening and reaches the array in three seconds at half speed", () => {
    const { timeline, speed, next } = player();
    const tick = vi.fn();
    player().play();
    startCountdown(stepDuration(timeline[0], true), speed, tick, next);
    vi.advanceTimersByTime(2999);
    expect(tick.mock.calls).toEqual([[3], [2], [1]]);
    expect(player().stepIndex).toBe(0);
    vi.advanceTimersByTime(1);
    expect(player().stepIndex).toBe(1);
    expect(stepDuration(timeline[1], true)).toBe(9000);
    expect(stepDuration(timeline[1], false)).toBe(1500);
  });

  it("resumes only the time left after pausing or changing speed", () => {
    const advance = vi.fn();
    const stop = startCountdown(9000, .5, vi.fn(), advance);
    vi.advanceTimersByTime(6000);
    const remaining = stop();
    expect(remaining).toBe(6000);
    vi.advanceTimersByTime(20000);
    expect(advance).not.toHaveBeenCalled();
    startCountdown(remaining, 2, vi.fn(), advance);
    vi.advanceTimersByTime(2999);
    expect(advance).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(advance).toHaveBeenCalledTimes(1);
  });
});
