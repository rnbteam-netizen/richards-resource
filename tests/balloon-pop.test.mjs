// Arcade Balloon Pop (Richard, 2026-12-05): balloons float
// on the screen, tap them to pop them. One second per balloon
// (Richard, 2026-12-05, voice call: "You get one second per
// balloon. Period.") — screen 1 is 5 balloons, so 5 seconds;
// screen 2 is 8 balloons, so 8 seconds; then 12, 18, and 30
// seconds for screens 3, 4 and 5, and screen 5 (30 balloons)
// is the last screen. +10 points per balloon, +50 bonus for
// finishing a screen in time; if the time runs out first, no
// +50 bonus — only the points for the balloons already popped.
// Play again / start over after a timeout and after finishing
// a run.
// Runs against the real game logic in client/src/balloonpop.ts —
// Node 24 strips the types on import, so this is the actual code,
// not a mirror.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  balloonPositions,
  balloonsOverlap,
  hitTap,
  isBalloonHit,
  isLastScreen,
  isScreenComplete,
  isTimedOut,
  popPoints,
  screenBalloonCount,
  screenSeconds,
  screenTotalPoints,
  timeLeftSeconds,
  BALLOON_POP_POINTS,
  BALLOON_POP_BONUS_POINTS,
  BALLOON_POP_SECONDS_PER_BALLOON,
  BALLOON_POP_DAILY_CAP_POPS,
  BALLOON_POP_DAILY_CAP_BONUSES,
} from "../client/src/balloonpop.ts";

test("screens: 5, then 8, then 12, then 18, then 30 — and screen 5 is the last", () => {
  assert.equal(screenBalloonCount(1), 5);
  assert.equal(screenBalloonCount(2), 8);
  assert.equal(screenBalloonCount(3), 12);
  assert.equal(screenBalloonCount(4), 18);
  assert.equal(screenBalloonCount(5), 30);
  // No screen 6: the count stays at 30, the last screen.
  assert.equal(screenBalloonCount(6), 30);
  assert.equal(isLastScreen(4), false);
  assert.equal(isLastScreen(5), true);
  assert.equal(isLastScreen(6), true);
  // Screen totals, finished in time: balloons + the 50 bonus.
  assert.equal(screenTotalPoints(18), 230);
  assert.equal(screenTotalPoints(30), 350);
});

test("time: one second per balloon — 5, 8, 12, 18, then 30 seconds a screen", () => {
  assert.equal(BALLOON_POP_SECONDS_PER_BALLOON, 1);
  assert.equal(screenSeconds(5), 5);
  assert.equal(screenSeconds(8), 8);
  assert.equal(screenSeconds(12), 12);
  assert.equal(screenSeconds(18), 18);
  assert.equal(screenSeconds(30), 30);
  assert.equal(timeLeftSeconds(0, 5), 5);
  assert.equal(timeLeftSeconds(2, 5), 3);
  assert.equal(timeLeftSeconds(4, 5), 1);
  assert.equal(timeLeftSeconds(5, 5), 0);
  assert.equal(timeLeftSeconds(99, 5), 0);
  assert.equal(timeLeftSeconds(0, 30), 30);
  assert.equal(timeLeftSeconds(29, 30), 1);
  assert.equal(timeLeftSeconds(30, 30), 0);
  assert.equal(isTimedOut(4, 5), false);
  assert.equal(isTimedOut(5, 5), true);
  assert.equal(isTimedOut(6, 5), true);
  assert.equal(isTimedOut(29, 30), false);
  assert.equal(isTimedOut(30, 30), true);
});

test("points: +10 a balloon, +50 for finishing a screen in time", () => {
  assert.equal(BALLOON_POP_POINTS, 10);
  assert.equal(BALLOON_POP_BONUS_POINTS, 50);
  assert.equal(popPoints(0), 0);
  assert.equal(popPoints(5), 50);
  assert.equal(popPoints(8), 80);
  assert.equal(popPoints(18), 180);
  assert.equal(popPoints(30), 300);
  // Screen 1 pays 100 in all: 5 balloons (50) + the 50 bonus.
  assert.equal(screenTotalPoints(5), 100);
  assert.equal(screenTotalPoints(8), 130);
  assert.equal(screenTotalPoints(12), 170);
});

test("a screen is finished only when every balloon is popped", () => {
  assert.equal(isScreenComplete(5, 5), true);
  assert.equal(isScreenComplete(4, 5), false);
  assert.equal(isScreenComplete(0, 5), false);
  assert.equal(isScreenComplete(12, 12), true);
});

test("timeout: no bonus — only the points for the balloons already popped", () => {
  // Popped 4 of 5 when the 5 seconds ran out: 4 x 10 = 40,
  // and no +50 bonus, because the screen was not finished.
  const popped = 4;
  const count = 5;
  assert.equal(isTimedOut(5, count), true);
  assert.equal(isScreenComplete(popped, count), false);
  assert.equal(popPoints(popped), 40);
  // Finished in time, the same 5 balloons pay the bonus too.
  assert.equal(isScreenComplete(5, 5), true);
  assert.equal(screenTotalPoints(5), popPoints(5) + BALLOON_POP_BONUS_POINTS);
});

test("balloon positions: the right number, all inside the play area", () => {
  for (const screen of [1, 2, 3, 4, 5]) {
    const count = screenBalloonCount(screen);
    const balloons = balloonPositions(count, screen);
    assert.equal(balloons.length, count);
    for (const b of balloons) {
      assert.ok(b.x >= 0 && b.x <= 100, `balloon x ${b.x} must be inside the play area`);
      assert.ok(b.y >= 0 && b.y <= 100, `balloon y ${b.y} must be inside the play area`);
      assert.ok(b.color.length > 0, "every balloon has a colour");
    }
    assert.equal(new Set(balloons.map((b) => b.id)).size, count, "every balloon has its own id");
  }
});

test("3D rule: a hidden balloon cannot be popped — pop the front one first", () => {
  // Two balloons, layered and offset: balloon 0 behind, balloon 1
  // in front of it, overlapping. A tap in the overlap pops the
  // front one only — never the hidden one behind it.
  const balloons = [
    { id: 0, x: 50, y: 50, color: "#c95a8a", z: 0 },
    { id: 1, x: 54, y: 53, color: "#5b9bbf", z: 1 },
  ];
  assert.equal(balloonsOverlap(balloons[0], balloons[1]), true);
  // The overlap point (52, 51) is inside both ellipses.
  assert.equal(isBalloonHit(balloons[0], 52, 51), true);
  assert.equal(isBalloonHit(balloons[1], 52, 51), true);
  assert.equal(hitTap(balloons, new Set(), 52, 51), 1, "the front balloon pops, not the hidden one");
  // The back balloon's visible crescent — inside its ellipse,
  // outside the front balloon's — does pop it.
  assert.equal(isBalloonHit(balloons[0], 44, 50), true);
  assert.equal(isBalloonHit(balloons[1], 44, 50), false);
  assert.equal(hitTap(balloons, new Set(), 44, 50), 0, "its visible part pops it");
  // Once the front balloon is popped, the same overlap point
  // now pops the balloon behind it — it has become visible.
  assert.equal(hitTap(balloons, new Set([1]), 52, 51), 0, "behind it shows once the front one is popped");
  // A popped balloon cannot be popped again, and a tap on
  // empty sky pops nothing.
  assert.equal(hitTap(balloons, new Set([0]), 50, 50), 1, "the front one is still there to pop");
  assert.equal(hitTap(balloons, new Set([0, 1]), 52, 51), null);
  assert.equal(hitTap(balloons, new Set(), 5, 5), null);
});

test("3D rule: only the balloon itself counts, not its rectangular box", () => {
  // One balloon at (50, 50). The point (56, 58) is inside the
  // 56-by-76 box around it, but outside the round balloon.
  const balloons = [{ id: 0, x: 50, y: 50, color: "#c95a8a", z: 0 }];
  assert.equal(isBalloonHit(balloons[0], 56, 58), false);
  assert.equal(hitTap(balloons, new Set(), 56, 58), null, "a tap in the box corner pops nothing");
  assert.equal(isBalloonHit(balloons[0], 50, 50), true);
  assert.equal(hitTap(balloons, new Set(), 50, 50), 0);
});

test("balloon positions: layered, offset pairs really happen on every screen", () => {
  for (const screen of [1, 2, 3, 4, 5]) {
    const balloons = balloonPositions(screenBalloonCount(screen), screen);
    // Every balloon has its own layer, front to back.
    assert.deepEqual(
      balloons.map((b) => b.z),
      balloons.map((b) => b.id),
      "z is the balloon's own layer, higher is in front",
    );
    // At least one pair is layered, one in front of the other.
    let layered = false;
    for (let i = 0; i < balloons.length; i++) {
      for (let j = i + 1; j < balloons.length; j++) {
        if (balloonsOverlap(balloons[i], balloons[j])) layered = true;
      }
    }
    assert.equal(layered, true, `screen ${screen} must have at least one layered pair`);
  }
});

test("daily caps: 40 pops and 4 bonuses a day, 600 max, per game — not a total cap", () => {
  assert.equal(BALLOON_POP_DAILY_CAP_POPS, 40);
  assert.equal(BALLOON_POP_DAILY_CAP_BONUSES, 4);
  // 40 pops at 10 points each is 400 max, 4 bonuses at 50 each is 200 max.
  assert.equal(BALLOON_POP_DAILY_CAP_POPS * BALLOON_POP_POINTS, 400);
  assert.equal(BALLOON_POP_DAILY_CAP_BONUSES * BALLOON_POP_BONUS_POINTS, 200);
  assert.equal(
    BALLOON_POP_DAILY_CAP_POPS * BALLOON_POP_POINTS +
      BALLOON_POP_DAILY_CAP_BONUSES * BALLOON_POP_BONUS_POINTS,
    600,
  );
  // Screens 1–3 finished in time use 5 + 8 + 12 = 25 pops and
  // 3 bonuses — inside both caps, so a full run of the first
  // three screens pays in full.
  assert.ok(5 + 8 + 12 <= BALLOON_POP_DAILY_CAP_POPS, "screens 1–3 fit inside the pop cap");
  assert.ok(3 <= BALLOON_POP_DAILY_CAP_BONUSES, "screens 1–3 fit inside the bonus cap");
  // Honest note: a whole five-screen run uses 5 + 8 + 12 + 18
  // + 30 = 73 pops and 5 bonuses, which is more than the caps
  // (40 pops, 4 bonuses) — the caps were not changed for this
  // sequence change, so later screens in a long run may pay 0
  // after the cap, though the balloons still pop and the game
  // still works. That is the same cap behaviour as before.
  assert.equal(5 + 8 + 12 + 18 + 30, 73);
});
