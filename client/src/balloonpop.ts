// Balloon Pop — the Arcade's second game (Richard, 2026-12-05).
// Just for fun: balloons float on the screen, and you tap them
// to pop them. Tap, mouse, or keyboard — a cursor works too,
// for laptop players who do not like touching the screen.
// No hidden message under the balloons — just for fun.
//
// How a screen works, in plain words: one second per balloon
// (Richard, 2026-12-05, voice call: "You get one second per
// balloon. Period."). Screen 1 is 5 balloons, so 5 seconds;
// screen 2 is 8 balloons, so 8 seconds; then 12, 18, and 30
// seconds for screens 3, 4 and 5. Pop them all before the time
// runs out and you get a bonus for finishing the screen, then
// the next screen has more balloons. If the time runs out first,
// you keep the points for the balloons you did pop, but you do
// NOT get the finishing bonus for that screen.
//
// This file is the pure game math, with no React in it, so the
// rules can be tested on their own (tests/balloon-pop.test.mjs).
// Positions are in percent of the play area: x 0–100 left to
// right, y 0–100 top to bottom.

export const BALLOON_POP_POINTS = 10;
export const BALLOON_POP_BONUS_POINTS = 50;
/** One second per balloon (Richard, 2026-12-05, voice call). */
export const BALLOON_POP_SECONDS_PER_BALLOON = 1;
/** Daily caps, per action, like Ring Toss's 8-a-day cap: the
 *  server enforces them, so a pop or a bonus after the cap still
 *  pops the balloon in the game, it just pays no more points
 *  that day. 40 pops a day is 400 max, 4 bonuses a day is 200
 *  max — 600 max a day from Balloon Pop in all. The caps are per
 *  game/action, not a total-points cap, so playing Ring Toss
 *  first never blocks Balloon Pop, and neither blocks CPR later. */
export const BALLOON_POP_DAILY_CAP_POPS = 40;
export const BALLOON_POP_DAILY_CAP_BONUSES = 4;

/** How many balloons are on each screen (Richard, 2026-12-05):
 *  screen 1 is 5, screen 2 is 8, screen 3 is 12, screen 4 is
 *  18, screen 5 is 30 — and screen 5 is the last screen. There
 *  is no screen 6: finishing screen 5 finishes the whole run,
 *  and the game offers "play again — start over at screen 1". */
export const BALLOON_POP_SCREENS = [5, 8, 12, 18, 30] as const;
export const BALLOON_POP_LAST_SCREEN = BALLOON_POP_SCREENS.length;

export function screenBalloonCount(screen: number): number {
  const s = Math.max(1, Math.min(BALLOON_POP_LAST_SCREEN, Math.floor(screen)));
  return BALLOON_POP_SCREENS[s - 1] ?? 5;
}

/** Is this the last screen? Screen 5 (30 balloons) is. */
export function isLastScreen(screen: number): boolean {
  return Math.floor(screen) >= BALLOON_POP_LAST_SCREEN;
}

/** Points for popping balloons: +10 a balloon (Richard,
 *  2026-12-05). */
export function popPoints(popped: number): number {
  return Math.max(0, Math.floor(popped)) * BALLOON_POP_POINTS;
}

/** Points for a whole screen, finished in time: the balloons
 *  plus the +50 finishing bonus (Richard, 2026-12-05: "if they
 *  finish that screen let's give them a little bonus there
 *  like 50"). Screen 1 is 5 × 10 + 50 = 100 in all. */
export function screenTotalPoints(balloonCount: number): number {
  return balloonCount * BALLOON_POP_POINTS + BALLOON_POP_BONUS_POINTS;
}

/** Did they finish the screen? Every balloon popped. */
export function isScreenComplete(popped: number, balloonCount: number): boolean {
  return popped >= balloonCount;
}

/** How many seconds a screen lasts: one second per balloon. */
export function screenSeconds(balloonCount: number): number {
  return Math.max(1, Math.floor(balloonCount)) * BALLOON_POP_SECONDS_PER_BALLOON;
}

/** How much time is left on this screen, in whole seconds,
 *  from how many seconds have passed since it started. */
export function timeLeftSeconds(elapsedSeconds: number, balloonCount: number): number {
  return Math.max(0, screenSeconds(balloonCount) - Math.floor(elapsedSeconds));
}

/** Has the time run out? If it has, and the screen is not
 *  finished, there is no +50 bonus — only the +10 per balloon
 *  already popped (Richard, 2026-12-05). */
export function isTimedOut(elapsedSeconds: number, balloonCount: number): boolean {
  return elapsedSeconds >= screenSeconds(balloonCount);
}

export type Balloon = {
  id: number;
  /** Percent across the play area. */
  x: number;
  /** Percent down the play area. */
  y: number;
  /** Balloon colour, from the app's sunrise / spring-flowers palette. */
  color: string;
  /** Layer, front to back: a higher z is in front of a lower z.
   *  Balloons are drawn in z order, so a later balloon can hide
   *  part of an earlier one — layered, offset, one in front of
   *  the other, like real balloons (Richard, 2026-12-05). */
  z: number;
};

/** The 3D rule (Richard, 2026-12-05): "you have to pop a
 *  balloon as if it were three dimensional … if it's hidden
 *  you can't pop it if it's hiding behind another balloon."
 *
 *  Implemented rule — only the visible part counts: a tap pops
 *  a balloon only if that point is inside the balloon's own
 *  ellipse AND no unpopped balloon in front of it covers that
 *  same point. Tapping a hidden balloon's covered part pops
 *  the front balloon instead; tapping its visible crescent
 *  pops it; once the front balloon is popped, the one behind
 *  it is uncovered and can be popped at that same point.
 *  A balloon does not have to be fully uncovered to be
 *  poppable — its visible part is enough, which is how a real
 *  layered bunch of balloons works.
 *
 *  The ellipse is the balloon itself, not its rectangular
 *  button box: the picture is 56 px wide and 76 px tall in a
 *  play area about 340 px tall, so half-width is about 7% of
 *  the width and half-height about 10% of the height. A tap
 *  in the corner of the box, outside the round balloon, pops
 *  nothing. */
export const BALLOON_RX_PERCENT = 7;
export const BALLOON_RY_PERCENT = 10;

/** Is this point (percent across/down the play area) inside
 *  this balloon's ellipse? */
export function isBalloonHit(balloon: Balloon, x: number, y: number): boolean {
  const dx = (x - balloon.x) / BALLOON_RX_PERCENT;
  const dy = (y - balloon.y) / BALLOON_RY_PERCENT;
  return dx * dx + dy * dy <= 1;
}

/** Which balloon, if any, does a tap at (x, y) pop? Front to
 *  back: among the unpopped balloons whose ellipse contains
 *  the point, the one with the highest z (the frontmost) wins
 *  and is the only one that pops. Returns its id, or null if
 *  the tap hits no balloon — including a tap on a hidden
 *  balloon's covered part, which pops the front balloon
 *  instead, never the hidden one. */
export function hitTap(
  balloons: Balloon[],
  popped: ReadonlySet<number> | number[],
  x: number,
  y: number,
): number | null {
  const poppedSet = popped instanceof Set ? popped : new Set(popped);
  let best: Balloon | null = null;
  for (const b of balloons) {
    if (poppedSet.has(b.id)) continue;
    if (!isBalloonHit(b, x, y)) continue;
    if (best === null || (b.z ?? b.id) > (best.z ?? best.id)) best = b;
  }
  return best === null ? null : best.id;
}

/** Do two balloons overlap at all (their ellipses touch)?
 *  Used only to check that a screen really has layered
 *  balloons, one in front of the other. */
export function balloonsOverlap(a: Balloon, b: Balloon): boolean {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return dx < BALLOON_RX_PERCENT * 2 && dy < BALLOON_RY_PERCENT * 2;
}

export const BALLOON_COLORS = [
  "#c95a8a", // pink, like the Cozy Room
  "#5b9bbf", // lake blue
  "#6aa84f", // leaf green
  "#d99a4e", // warm orange
  "#9a5a90", // gazebo purple
  "#e8b64c", // sunrise yellow
  "#e07856", // coral
] as const;

/** A small seeded shuffle, so a screen's balloons land in
 *  different places each time but the positions can still be
 *  tested: every balloon stays inside the play area, spread
 *  out instead of piled in one corner. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function balloonPositions(count: number, screen: number): Balloon[] {
  const rand = seededRandom(screen * 7919 + count * 104729 + Date.now() % 100000);
  const balloons: Balloon[] = [];
  for (let i = 0; i < count; i++) {
    // Spread them across a rough grid first, then jitter them,
    // so they never all land on top of each other.
    const cols = Math.ceil(Math.sqrt(count * 1.6));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const rows = Math.ceil(count / cols);
    let x = Math.min(90, Math.max(10, ((col + 0.5) / cols) * 100 + (rand() - 0.5) * 12));
    let y = Math.min(86, Math.max(14, ((row + 0.5) / rows) * 100 + (rand() - 0.5) * 12));
    // Layered, offset, one in front of the other (Richard,
    // 2026-12-05: "it's okay if the balloons are layered one
    // in front of the other kind of offset"): every fourth
    // balloon after the first is tucked just in front of the
    // one before it, offset by a few percent, so it partly
    // hides the one behind it — pop the front one first, then
    // the one behind it shows. Its z is higher than the one
    // behind it, so it is the front balloon of that pair; the
    // earlier balloon is the hidden one until the front one
    // is popped.
    if (i > 0 && i % 4 === 0) {
      const prev = balloons[i - 1];
      if (prev) {
        x = Math.min(90, Math.max(10, prev.x + 6));
        y = Math.min(86, Math.max(14, prev.y + 5));
      }
    }
    balloons.push({
      id: i,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      color: BALLOON_COLORS[i % BALLOON_COLORS.length] ?? "#c95a8a",
      z: i,
    });
  }
  return balloons;
}
