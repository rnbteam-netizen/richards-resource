// Ring Toss — the Arcade game (Richard, 2026-12-05).
// Just for fun: a person in the lake needs a ring, and you toss
// them one from the bank. Tap only, phone only, nothing complicated.
// Success takes all three things Richard named: timing, aim, and
// distance. No choppy water — Richard said that seems kind of hard
// to simulate, so it is skipped on purpose.
//
// How a toss works, in plain words: you tap on the lake where you
// want the ring to land. That is the aim. The ring takes a moment
// to fly there, and the person keeps moving while it flies — so
// you have to lead them, and tap at the right moment. That is the
// timing. A person farther away is smaller and the ring flies
// longer — that is the distance. The window to hit them does NOT
// get smaller as you go up: Richard found level 2+ too picky
// (2026-12-05), so the window is bigger on level 2 and up, to
// make up for the faster drift and longer flight.
//
// The person is IN the water (Richard, 2026-12-05, voice call):
// the swimmer's figure is centred on swimmerY, in the water,
// not running along the bottom with the lake behind them. The
// hit test is centred on the same spot you see — the middle of
// the person — so a tap right on the person you can see saves
// them, including a tap on their head or raised arms.
//
// This file is the pure game math, with no React in it, so the
// rules can be tested on their own (tests/ring-toss.test.mjs).
// Positions are in percent of the lake: x 0–100 left to right,
// y 0–100 top to bottom.

export const RING_TOSS_POINTS = 100;
export const RING_TOSS_DAILY_CAP = 8;

export type RingTossDistance = "near" | "mid" | "far";

export type RingTossLevel = {
  level: number;
  /** How many people are in the water this level. */
  people: number;
  /** How fast each person drifts, in percent of the lake per second. */
  speed: number;
  /** How far away they are — nearer is bigger and easier to hit. */
  distance: RingTossDistance;
  /** How many rings you get this level. Levels 1–3 get fewer
   *  as it gets harder (5, 4, 3). From level 4 on there is one
   *  ring per person to save (4, 5, then 5 — people top out at
   *  5), so a level is always finishable, just with no ring to
   *  spare: miss one and someone is still in the water. */
  rings: number;
  /** Hit window, in percent of the lake width. Level 1 is 9,
   *  exactly as before (Richard confirmed 2026-12-05: level 1
   *  stays as it is). Level 2 and up are BIGGER on purpose:
   *  11 on level 2 (was 7, about half as big again) and 10 on
   *  level 3 and up (was 5, double) — Richard found level 2+
   *  a wee bit too picky for accuracy, so a ring landing close
   *  to the person now counts as a save. The levels still get
   *  harder — faster drift, farther away, more people, fewer
   *  rings — but not by shrinking the window any more. */
  hitRadius: number;
  /** How long a thrown ring takes to fly, in milliseconds. */
  flightMs: number;
  /** Which row of the lake the people swim in (percent from the
   *  top) — the CENTRE of the person, in the water. Near is
   *  lower (closer), far is higher up the lake. */
  swimmerY: number;
};

/** Difficulty increases every level: faster, farther, more people, fewer rings.
 *  Level 1 is 1 person to save, level 2 is 2 people, level 3 is 3 people,
 *  and so on — you have to complete the mission to advance to the next
 *  one. People top out at 5 in the water at once (a phone lake only
 *  holds so many), and rings top out at 5 too — one ring per person
 *  from level 4 on (Richard, 2026-12-05: "maybe we should have four
 *  rings in level four"). Before that fix, rings were Math.max(3,
 *  6 - level), so level 4 had 4 people but only 3 rings and could
 *  never be finished. The speed keeps rising, so it keeps getting
 *  harder after that too. The hit window does NOT
 *  shrink any more: level 1 stays at 9, level 2 is 11 and level 3+
 *  is 10 (Richard, 2026-12-05: level 2+ was a wee bit too picky,
 *  make it easier — a ring landing close to the person counts).
 *  No boats (Richard, 2026-12-05, voice call): level 2 is just two people in the
 *  water, level 3 is three people in the water — no canoe, no
 *  rowboat, keep it simple. */
export function levelConfig(level: number): RingTossLevel {
  const l = Math.max(1, Math.floor(level));
  const distance: RingTossDistance = l <= 1 ? "near" : l === 2 ? "mid" : "far";
  const people = Math.min(l, 5);
  return {
    level: l,
    people,
    speed: 5 + l * 2.5,
    distance,
    rings: l <= 3 ? 6 - l : people,
    hitRadius: distance === "near" ? 9 : distance === "mid" ? 11 : 10,
    flightMs: distance === "near" ? 450 : distance === "mid" ? 650 : 850,
    swimmerY: distance === "near" ? 62 : distance === "mid" ? 52 : 42,
  };
}

/** Points for finishing a whole mission (a whole level): a flat
 *  +100 for getting to the next level (Richard, 2026-12-05:
 *  "100 when they save a person and that gets them to the next
 *  level, they get 100 points for getting the next level too").
 *  Together with +100 per rescue, level 1 pays 200, level 2
 *  pays 300, level 3 pays 400, and so on. The server still caps
 *  ring-toss points at 8 scored awards a day, like the Happy
 *  Button — 800 max a day — so a rescue or bonus after the cap
 *  still counts in the game, it just pays no more points that day. */
export function missionBonusPoints(_level: RingTossLevel): number {
  return RING_TOSS_POINTS;
}

/** Where a swimmer will be when the ring lands, drifting and
 *  turning back at the banks (x stays between 6 and 94). */
export function swimmerAtLanding(
  x: number,
  speedPerSecond: number,
  direction: 1 | -1,
  flightMs: number,
): number {
  let next = x + direction * speedPerSecond * (flightMs / 1000);
  // Bounce off the banks, the same way the live game turns them.
  while (next < 6 || next > 94) {
    if (next < 6) next = 12 - next;
    if (next > 94) next = 188 - next;
  }
  return next;
}

export type RingTossThrow = {
  /** Where the player tapped, percent of the lake (x 0–100, y 0–100). */
  aimX: number;
  aimY: number;
  /** Where the swimmer is right now, and which way they are drifting. */
  swimmerX: number;
  direction: 1 | -1;
  level: RingTossLevel;
};

/** Did the ring land on the person? Timing (when you tapped),
 *  aim (where you tapped) and distance (how big the window is
 *  and how long the ring flies) all count — a tap right on a
 *  swimmer who has already drifted away still misses.
 *
 *  The hit window is an ellipse centred on the person you can
 *  see (swimmerY, the centre of their figure): wide enough
 *  across, and tall enough up and down, to cover their head,
 *  raised arms and shoulders — the whole figure, not just its
 *  middle. That was the bug Richard found (2026-12-05): the
 *  old window was centred above the figure you actually saw,
 *  and too short, so a tap right on the person missed. On
 *  level 2 and up the window is wider still (11 / 10, not
 *  7 / 5) — a ring landing close to the person counts as a
 *  save, because Richard found level 2+ a wee bit too picky. */
export function tossHits(t: RingTossThrow): boolean {
  const landingX = swimmerAtLanding(t.swimmerX, t.level.speed, t.direction, t.level.flightMs);
  const dx = t.aimX - landingX;
  const dy = t.aimY - t.level.swimmerY;
  const rx = t.level.hitRadius;
  const ry = t.level.hitRadius * 1.6;
  return (dx / rx) * (dx / rx) + (dy / ry) * (dy / ry) <= 1;
}
