// Arcade Ring Toss (Richard, 2026-12-05): someone is in the
// lake and needs a ring — tap the lake, toss the ring, save them.
// Level 1 is one person swimming along and having trouble; level 2
// is two people in a canoe that tipped over, and the canoe floats
// away from them; level 3 is three people in a rowboat filling up
// with water and sinking. Difficulty rises every level: people move
// faster, are farther away, there are more of them to save, and
// there are fewer rings. Success is timing, aim, and distance.
// Runs against the real game logic in client/src/ringtoss.ts —
// Node 24 strips the types on import, so this is the actual code,
// not a mirror (the slot-math test mirrors because its logic lives
// inside the 9,000-line App.tsx).
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelConfig, missionBonusPoints, swimmerAtLanding, tossHits, canoeDriftX, rowboatSink, RING_TOSS_POINTS, RING_TOSS_DAILY_CAP } from "../client/src/ringtoss.ts";

test("levels grow: more people, faster, farther, fewer rings", () => {
  const l1 = levelConfig(1);
  const l2 = levelConfig(2);
  const l3 = levelConfig(3);
  const l4 = levelConfig(4);
  assert.equal(l1.people, 1);
  assert.equal(l2.people, 2);
  assert.equal(l3.people, 3);
  assert.equal(l4.people, 4);
  assert.ok(l1.speed < l2.speed && l2.speed < l3.speed && l3.speed < l4.speed, "swimmers get faster every level");
  assert.ok(l1.swimmerY > l2.swimmerY && l2.swimmerY > l3.swimmerY, "people get farther away every level");
  assert.ok(l1.rings > l2.rings && l2.rings > l3.rings, "rings get fewer every level");
  assert.ok(l1.hitRadius > l2.hitRadius && l2.hitRadius > l3.hitRadius, "the ring's window gets smaller every level");
  assert.ok(l1.flightMs < l2.flightMs && l2.flightMs < l3.flightMs, "the ring takes longer to reach farther people");
});

test("the boats match Richard's levels: none, canoe, rowboat", () => {
  assert.equal(levelConfig(1).boat, "none");
  assert.equal(levelConfig(2).boat, "canoe");
  assert.equal(levelConfig(3).boat, "rowboat");
  assert.equal(levelConfig(4).boat, "rowboat");
});

test("a tap right on a still swimmer hits; a tap far away misses", () => {
  const cfg = levelConfig(1);
  const onTarget = { aimX: 50, aimY: cfg.swimmerY + 4, swimmerX: 50, direction: 1, level: cfg };
  assert.equal(tossHits(onTarget), true);
  assert.equal(tossHits({ ...onTarget, aimX: 90 }), false);
  assert.equal(tossHits({ ...onTarget, aimY: 5 }), false);
});

test("timing counts: a swimmer who drifted away by landing time is missed", () => {
  const cfg = levelConfig(1);
  // Tap where they are now — they are still there when the ring lands.
  assert.equal(tossHits({ aimX: 50, aimY: cfg.swimmerY + 4, swimmerX: 50, direction: 1, level: cfg }), true);
  // Tap where they were, after they have moved on — the ring lands
  // where they used to be.
  assert.equal(tossHits({ aimX: 50, aimY: cfg.swimmerY + 4, swimmerX: 80, direction: 1, level: cfg }), false);
});

test("distance counts: the same near-miss is a hit up close, a miss far away", () => {
  const near = levelConfig(1);
  const far = levelConfig(3);
  // Aim 5 points off, at the swimmer's height: inside level 1's
  // window, outside level 3's smaller window (and the farther
  // swimmer has drifted further while the ring flew).
  assert.equal(tossHits({ aimX: 55, aimY: near.swimmerY + 4, swimmerX: 50, direction: 1, level: near }), true);
  assert.equal(tossHits({ aimX: 55, aimY: far.swimmerY + 4, swimmerX: 50, direction: 1, level: far }), false);
});

test("swimmers bounce off the banks instead of leaving the lake", () => {
  // 1,000 ms at level 1 speed (7.5%/s): 93 + 7.5 = 100.5, bounces
  // to 188 − 100.5 = 87.5; 7 − 7.5 = −0.5, bounces to 12.5.
  assert.equal(swimmerAtLanding(93, 7.5, 1, 1000), 87.5);
  assert.equal(swimmerAtLanding(7, 7.5, -1, 1000), 12.5);
  assert.equal(swimmerAtLanding(50, 7.5, 1, 1000), 57.5);
});

test("the canoe floats away from the people and rests at the far bank", () => {
  assert.equal(canoeDriftX(50, 0), 50);
  assert.ok(canoeDriftX(50, 5) > 50, "it has drifted away after 5 seconds");
  assert.equal(canoeDriftX(50, 100), 90);
  assert.equal(canoeDriftX(90, 10), 90);
});

test("the rowboat fills up and sinks — slowly, and never out of sight", () => {
  assert.equal(rowboatSink(0), 0);
  assert.ok(rowboatSink(30) > 0 && rowboatSink(30) < 1, "halfway sunk at 30 seconds");
  assert.equal(rowboatSink(60), 1);
  assert.equal(rowboatSink(300), 1);
});

test("mission bonus: a flat +100 for finishing a level and getting to the next one", () => {
  assert.equal(missionBonusPoints(levelConfig(1)), 100);
  assert.equal(missionBonusPoints(levelConfig(2)), 100);
  assert.equal(missionBonusPoints(levelConfig(3)), 100);
  assert.equal(missionBonusPoints(levelConfig(4)), 100);
});

test("mission totals: level 1 pays 200, level 2 pays 300, level 3 pays 400", () => {
  // +100 per rescue, plus the flat +100 mission bonus.
  for (const [level, total] of [[1, 200], [2, 300], [3, 400], [4, 500]]) {
    const cfg = levelConfig(level);
    assert.equal(cfg.people * RING_TOSS_POINTS + missionBonusPoints(cfg), total);
  }
});

test("points: +100 a rescue, 8 scored awards a day, like the Happy Button", () => {
  assert.equal(RING_TOSS_POINTS, 100);
  assert.equal(RING_TOSS_DAILY_CAP, 8);
  // 8 scored awards at 100 points each is 800 max a day.
  assert.equal(RING_TOSS_POINTS * RING_TOSS_DAILY_CAP, 800);
});
