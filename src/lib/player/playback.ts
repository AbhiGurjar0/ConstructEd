import type { PlayerStep } from "./walkthrough";

export function stepDuration(step: PlayerStep | undefined, guided: boolean): number {
  // Show the definition briefly before the first call. Keep the reading
  // interval for the walkthrough so each explanation can be read in full.
  if (!guided || (step?.type === "code" && step.effect?.kind === "define")) return 1500;
  return 9000;
}

/** One deadline drives the countdown and the advance. On pause or a change
 * of speed, return the unplayed time in normal-speed milliseconds. */
export function startCountdown(
  remaining: number, speed: number, tick: (seconds: number) => void, advance: () => void,
) {
  const deadline = performance.now() + remaining / speed;
  let timer: ReturnType<typeof setTimeout>;
  function update() {
    const left = deadline - performance.now();
    if (left <= 0) {
      advance();
      return;
    }
    const seconds = Math.ceil(left / 1000);
    tick(seconds);
    timer = setTimeout(update, Math.ceil(left - (seconds - 1) * 1000));
  }
  timer = setTimeout(update, 0);
  return () => {
    clearTimeout(timer);
    return Math.max(0, deadline - performance.now()) * speed;
  };
}
