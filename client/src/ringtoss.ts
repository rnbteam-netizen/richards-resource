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
// timing. A person farther away is smaller, the ring flies longer,
// and the window to hit them is smaller. That is the distance.
//
// This file is the pure game math, with no React in it, so the
// rules can be tested on their own (tests/ring-toss.test.mjs).
// Positions are in percent of the lake: x 0–100 left to right,
// y 0–100 top to bottom.

export const RING_TOSS_POINTS = 100;
export const RING_TOSS_DAILY_CAP = 8;

export type RingTossDistance = "near" | "mid" | "far";

/** What is in the water with the people, if anything (Richard,
 *  2026-12-05): level 1 is just one person out there in the
 *  water, swimming along and having trouble; level 2 is two
 *  people in a canoe and the canoe tips over, and the canoe
 *  floats away from them; level 3 is three people in a rowboat
 *  and the rowboat starts filling up with water and sinking.
 *  Simple, clear graphics — fun and hopeful, not dark. */
export type RingTossBoat = "none" | "canoe" | "rowboat";

export type RingTossLevel = {
  level: number;
  /** How many people are in the water this level. */
  people: number;
  /** How fast each person drifts, in percent of the lake per second. */
  speed: number;
  /** How far away they are — nearer is bigger and easier to hit. */
  distance: RingTossDistance;
  /** How many rings you get this level — fewer as it gets harder. */
  rings: number;
  /** Hit window, in percent of the lake width. Smaller is harder. */
  hitRadius: number;
  /** How long a thrown ring takes to fly, in milliseconds. */
  flightMs: number;
  /** Which row of the lake the people swim in (percent from the top). */
  swimmerY: number;
  /** The boat in the water with them, tipped over — if any. */
  boat: RingTossBoat;
};

/** Difficulty increases every level: faster, farther, more people, fewer rings.
 *  Level 1 is 1 person to save, level 2 is 2 people, level 3 is 3 people,
 *  and so on — you have to complete the mission to advance to the next
 *  one. People top out at 5 in the water at once (a phone lake only
 *  holds so many), but the speed keeps rising and the rings stay few,
 *  so it keeps getting harder after that too. */
export function levelConfig(level: number): RingTossLevel {
  const l = Math.max(1, Math.floor(level));
  const distance: RingTossDistance = l <= 1 ? "near" : l === 2 ? "mid" : "far";
  return {
    level: l,
    people: Math.min(l, 5),
    speed: 5 + l * 2.5,
    distance,
    rings: Math.max(3, 6 - l),
    hitRadius: distance === "near" ? 9 : distance === "mid" ? 7 : 5,
    flightMs: distance === "near" ? 450 : distance === "mid" ? 650 : 850,
    swimmerY: distance === "near" ? 72 : distance === "mid" ? 58 : 44,
    boat: l <= 1 ? "none" : l === 2 ? "canoe" : "rowboat",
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

/** The canoe, floating away from the people after it tipped
 *  over: it drifts steadily in one direction, in percent of the
 *  lake per second, until it reaches the far bank (90%) and
 *  rests there. It never comes back — that is the point, the
 *  people are on their own in the water until you toss a ring. */
export function canoeDriftX(x: number, seconds: number): number {
  return Math.min(90, x + 3 * seconds);
}

/** The rowboat, filling up with water and sinking: how far down
 *  it has sunk, 0 (afloat) to 1 (sunk as far as it goes — about
 *  half under, still visible, never gone). It sinks slowly, about
 *  a minute to go all the way, so the level is never lost to the
 *  sinking itself — the sinking is the story, not a timer. */
export function rowboatSink(seconds: number): number {
  return Math.min(1, seconds / 60);
}

/** Did the ring land on the person? Timing (when you tapped),
 *  aim (where you tapped) and distance (how big the window is
 *  and how long the ring flies) all count — a tap right on a
 *  swimmer who has already drifted away still misses. */
export function tossHits(t: RingTossThrow): boolean {
  const landingX = swimmerAtLanding(t.swimmerX, t.level.speed, t.direction, t.level.flightMs);
  const dx = t.aimX - landingX;
  // The swimmer's figure starts at swimmerY and hangs about 8
  // percent below it, so the middle of the person — the part you
  // actually aim at — is a few percent lower than swimmerY.
  const dy = t.aimY - (t.level.swimmerY + 4);
  // The lake is wider than it is tall, so a percent up or down
  // counts a little more than a percent left or right.
  return Math.hypot(dx, dy * 1.6) <= t.level.hitRadius;
}
