// Arcade Ring Toss (Richard, 2026-12-05): someone is in the
// lake and needs a ring — tap the lake, toss the ring, save them.
// Level 1 is one person in the water, level 2 is two people in
// the water, level 3 is three people in the water — no boats
// (Richard, 2026-12-05, voice call: no canoe, no rowboat, keep
// it simple). Difficulty rises every level: people move faster,
// are farther away, there are more of them to save, and there
// are fewer rings. Success is timing, aim, and distance.
// The person is IN the water: their figure is centred on
// swimmerY, in the water — and the hit window is centred on
// the same spot you see, so a tap right on the person saves
// them (Richard found the old game never saved anyone, even
// lined up in the bullseye — the old window was centred above
// the figure you actually saw, and too short).
// Runs against the real game logic in client/src/ringtoss.ts —
// Node 24 strips the types on import, so this is the actual code,
// not a mirror (the slot-math test mirrors because its logic lives
// inside the 9,000-line App.tsx).
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelConfig, missionBonusPoints, swimmerAtLanding, tossHits, RING_TOSS_POINTS, RING_TOSS_DAILY_CAP } from "../client/src/ringtoss.ts";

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

test("no boats: every level is just people in the water", () => {
  for (const level of [1, 2, 3, 4]) {
    const cfg = levelConfig(level);
    assert.ok(!("boat" in cfg), `level ${level} must have no boat at all`);
  }
});

test("the person is in the water: swimmerY is in the water band, not the bottom of the screen", () => {
  for (const level of [1, 2, 3]) {
    const cfg = levelConfig(level);
    // The lake's water is the middle of the picture — well above
    // the bottom edge, where the old game put the person, and
    // below the sky at the top.
    assert.ok(cfg.swimmerY >= 35 && cfg.swimmerY <= 70, `level ${level} swimmerY ${cfg.swimmerY} must be in the water, not at the bottom`);
  }
});

test("a tap right on a still swimmer hits; a tap far away misses", () => {
  const cfg = levelConfig(1);
  const onTarget = { aimX: 50, aimY: cfg.swimmerY, swimmerX: 50, direction: 1, level: cfg };
  assert.equal(tossHits(onTarget), true);
  assert.equal(tossHits({ ...onTarget, aimX: 90 }), false);
  assert.equal(tossHits({ ...onTarget, aimY: 5 }), false);
});

test("a tap directly on a moving person saves them — lead them, and the ring lands on them", () => {
  const cfg = levelConfig(1);
  // Where the person will be when the ring lands — the tap
  // Richard lines up in the bullseye: right on the person,
  // leading them a little while the ring flies.
  const landingX = swimmerAtLanding(50, cfg.speed, 1, cfg.flightMs);
  assert.equal(
    tossHits({ aimX: landingX, aimY: cfg.swimmerY, swimmerX: 50, direction: 1, level: cfg }),
    true,
    "a tap on the person, at the spot they drift to, must save them",
  );
  // The same on level 2, with two people in the water.
  const cfg2 = levelConfig(2);
  const landing2 = swimmerAtLanding(30, cfg2.speed, -1, cfg2.flightMs);
  assert.equal(
    tossHits({ aimX: landing2, aimY: cfg2.swimmerY, swimmerX: 30, direction: -1, level: cfg2 }),
    true,
  );
});

test("a tap on the person's head or feet still hits — the window covers the whole figure you see", () => {
  const cfg = levelConfig(1);
  const landingX = swimmerAtLanding(50, cfg.speed, 1, cfg.flightMs);
  assert.equal(
    tossHits({ aimX: landingX, aimY: cfg.swimmerY - 8, swimmerX: 50, direction: 1, level: cfg }),
    true,
    "a tap on their head, arms up, must save them",
  );
  assert.equal(
    tossHits({ aimX: landingX, aimY: cfg.swimmerY + 10, swimmerX: 50, direction: 1, level: cfg }),
    true,
    "a tap on their shoulders, in the water, must save them",
  );
});

test("timing counts: a swimmer who drifted away by landing time is missed", () => {
  const cfg = levelConfig(1);
  // Tap where they are now — they are still there when the ring lands.
  assert.equal(tossHits({ aimX: 50, aimY: cfg.swimmerY, swimmerX: 50, direction: 1, level: cfg }), true);
  // Tap where they were, after they have moved on — the ring lands
  // where they used to be.
  assert.equal(tossHits({ aimX: 50, aimY: cfg.swimmerY, swimmerX: 80, direction: 1, level: cfg }), false);
});

test("distance counts: the same near-miss is a hit up close, a miss far away", () => {
  const near = levelConfig(1);
  const far = levelConfig(3);
  // Aim 5 points off, at the swimmer's height: inside level 1's
  // window, outside level 3's smaller window (and the farther
  // swimmer has drifted further while the ring flew).
  assert.equal(tossHits({ aimX: 55, aimY: near.swimmerY, swimmerX: 50, direction: 1, level: near }), true);
  assert.equal(tossHits({ aimX: 55, aimY: far.swimmerY, swimmerX: 50, direction: 1, level: far }), false);
});

test("swimmers bounce off the banks instead of leaving the lake", () => {
  // 1,000 ms at level 1 speed (7.5%/s): 93 + 7.5 = 100.5, bounces
  // to 188 − 100.5 = 87.5; 7 − 7.5 = −0.5, bounces to 12.5.
  assert.equal(swimmerAtLanding(93, 7.5, 1, 1000), 87.5);
  assert.equal(swimmerAtLanding(7, 7.5, -1, 1000), 12.5);
  assert.equal(swimmerAtLanding(50, 7.5, 1, 1000), 57.5);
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
