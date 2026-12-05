// CPR — the Arcade's third game (Richard, 2026-12-05).
// Just for fun, and it might save somebody's life someday:
// learn hands-only CPR by doing it — call 911 first, pick
// the right hand position, then push hard and fast in the
// centre of the chest for 30 seconds, 100 to 120 times a
// minute, 2 inches deep. A bell when you get it right, a
// nice humming sound while you keep it right, and a gonk
// when you go too slow or too fast.
//
// This file is the pure game math, with no React in it, so
// the rules can be tested on their own (tests/cpr.test.mjs).
// A phone cannot measure real force, so depth is a proxy:
// a tap's force, if the phone reports one, and how long
// the tap is held — a firm, held tap reads deeper than a
// light flick. The game says so plainly: it is practice,
// not a measurement, and it is not medical training.

export const CPR_POINTS = 500;
export const CPR_DURATION_SECONDS = 30;
export const CPR_RATE_MIN_PER_MINUTE = 100;
export const CPR_RATE_MAX_PER_MINUTE = 120;
/** The relaxed game range for the hum / gonk, 90 to 130
 *  a minute — the guidelines above stay 100 to 120, and
 *  are not changed here (Richard, 2026-12-05: any CPR is
 *  better than none, we want folks to succeed). */
export const CPR_GAME_RATE_MIN_PER_MINUTE = 90;
export const CPR_GAME_RATE_MAX_PER_MINUTE = 130;
export const CPR_DEPTH_MIN_INCHES = 2;
export const CPR_DEPTH_MAX_INCHES = 2.4;
/** Daily cap, per game, like Ring Toss / Balloon Pop: the
 *  server enforces it, so a win after the cap still counts
 *  in the game, it just pays no more points that day. 2 wins
 *  a day is 1,000 max — enough to practise again, not
 *  enough to skew the total badly (Richard, 2026-12-05:
 *  points are not mission critical). Hitting the Ring Toss
 *  or Balloon Pop cap never blocks CPR, and CPR never
 *  blocks them — the caps are per action, not a total. */
export const CPR_DAILY_CAP_WINS = 2;

/** One compression a minute is 600 ms apart; 120 a minute
 *  is 500 ms apart. Those are the guideline intervals.
 *  The game itself hums over a relaxed range, 90 to 130
 *  a minute: 90 a minute is about 667 ms apart, 130 a
 *  minute about 462 ms apart. A tap in that wider window
 *  hums; only a tap outside it gonks. */
export const CPR_INTERVAL_MIN_MS = 500;
export const CPR_INTERVAL_MAX_MS = 600;
export const CPR_GAME_INTERVAL_MIN_MS = 462;
export const CPR_GAME_INTERVAL_MAX_MS = 667;

export type CprHandOption = {
  id: "center" | "stomach" | "side";
  label: string;
  description: string;
  correct: boolean;
};

/** The hand-position choice at the beginning: three
 *  pictures of different hand positions, pick the correct
 *  one. Correct, from the Red Cross / AHA: heel of one
 *  hand in the centre of the chest, the other hand on top,
 *  fingers laced and off the chest, elbows locked,
 *  shoulders over the hands. The wrong ones are the
 *  mistakes people actually make: hands on the stomach,
 *  too low; and hands side by side, fingers spread on the
 *  chest, elbows bent, shoulders back. */
export const CPR_HAND_OPTIONS: CprHandOption[] = [
  {
    id: "center",
    label: "Heel of one hand in the centre of the chest",
    description: "Other hand on top, fingers laced and off the chest, elbows locked, shoulders over your hands.",
    correct: true,
  },
  {
    id: "stomach",
    label: "Hands on the stomach",
    description: "Both hands low, on the belly, below the chest.",
    correct: false,
  },
  {
    id: "side",
    label: "Hands side by side, fingers spread",
    description: "Hands next to each other on the chest, fingers spread, elbows bent, shoulders back.",
    correct: false,
  },
];

export function correctHandOption(): CprHandOption {
  return CPR_HAND_OPTIONS.find((o) => o.correct) ?? CPR_HAND_OPTIONS[0]!;
}

export function isCorrectHand(id: string): boolean {
  return CPR_HAND_OPTIONS.some((o) => o.id === id && o.correct);
}

/** How fast is this gap between two taps, in compressions
 *  a minute? */
export function ratePerMinute(intervalMs: number): number {
  if (!intervalMs || intervalMs <= 0) return 0;
  return 60000 / intervalMs;
}

export type CprPace = "right" | "tooSlow" | "tooFast";

export function classifyPace(intervalMs: number): CprPace {
  // The game range, relaxed to 90 to 130 a minute — the
  // guidelines stay 100 to 120, and classifyPace is the
  // hum / gonk call, not the guideline.
  if (intervalMs < CPR_GAME_INTERVAL_MIN_MS) return "tooFast";
  if (intervalMs > CPR_GAME_INTERVAL_MAX_MS) return "tooSlow";
  return "right";
}

/** Depth, in inches, as a proxy — a phone cannot measure
 *  real force. If the phone reports a touch force (0 to 1),
 *  that leads: a firm press reads deeper. Otherwise how
 *  long the tap is held: a light flick is shallow, a firm
 *  held tap is deep. 2 to 2.4 inches is the green zone. */
export function estimateDepthInches(input: { durationMs?: number; force?: number | null }): number {
  if (input.force !== null && input.force !== undefined && input.force > 0) {
    // Force 0.5 to 0.7 reads 2 to 2.4 inches; lighter is
    // shallower, harder is deeper.
    return Math.round((1 + input.force * 2) * 10) / 10;
  }
  const durationMs = input.durationMs ?? 0;
  if (durationMs < 80) return 1.2;
  if (durationMs < 160) return 2.2;
  if (durationMs < 320) return 2.4;
  return 2.8;
}

export function isDepthRight(depthInches: number): boolean {
  return depthInches >= CPR_DEPTH_MIN_INCHES && depthInches <= CPR_DEPTH_MAX_INCHES;
}

/** Was this compression right — pace and depth both? */
export function isCompressionRight(input: { intervalMs: number; durationMs?: number; force?: number | null }): boolean {
  return classifyPace(input.intervalMs) === "right" && isDepthRight(estimateDepthInches(input));
}

/** Winning: 30 seconds of steady, correct compressions.
 *  At the relaxed game range, 90 to 130 a minute, 30
 *  seconds is 45 to 65 taps — so a win still needs at
 *  least 40 correct taps, and at least 70% of the taps
 *  correct. The win rule is unchanged; the relaxed range
 *  just means more taps count as correct, so more runs
 *  win. A few gonk taps do not ruin the run, and a run
 *  of mostly gonks does not win. */
export const CPR_WIN_MIN_CORRECT = 40;
export const CPR_WIN_MIN_ACCURACY = 0.7;

export function didWinCpr(correct: number, total: number): boolean {
  if (total <= 0) return false;
  return correct >= CPR_WIN_MIN_CORRECT && correct / total >= CPR_WIN_MIN_ACCURACY;
}

/** How much time is left in the 30 seconds, in whole
 *  seconds, from how many seconds have passed. */
export function cprTimeLeftSeconds(elapsedSeconds: number): number {
  return Math.max(0, CPR_DURATION_SECONDS - Math.floor(elapsedSeconds));
}

export function isCprTimeUp(elapsedSeconds: number): boolean {
  return elapsedSeconds >= CPR_DURATION_SECONDS;
}
