// Balloon Pop sounds (Richard, 2026-12-05 — "if we could make
// the balloons pop and the bell just at the end of that round
// of balloons that would be great", confirmed: balloons pop with
// a pop sound each time, and a bell just at the end of that
// round, when you finish the screen). Source-level tests: the
// checks run on the visible game code, not on the code comments
// that record Richard's instruction in his words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const sound = read("client/src/sound.ts");
const balloon = read("client/src/BalloonPopGame.tsx");
const balloonJsx = balloon.slice(balloon.indexOf("export function BalloonPopGame"));
const ring = read("client/src/RingTossGame.tsx");

test("the sound engine offers a distinct pop sound for Balloon Pop", () => {
  assert.ok(
    sound.includes('export type HappySoundKind = "tap" | "bell" | "buzz" | "pop"'),
    "the sound engine must offer a pop kind",
  );
  assert.ok(sound.includes("BALLOON_POP_START_HZ = 900"), "the pop must start high");
  assert.ok(sound.includes("BALLOON_POP_END_HZ = 120"), "the pop must drop fast");
  assert.ok(sound.includes("BALLOON_POP_DURATION_MS = 90"), "the pop must be short — about a tenth of a second");
  assert.ok(sound.includes("BALLOON_POP_GAIN = 0.18"), "the pop must have its own gain");
  assert.ok(sound.includes('if (kind === "pop")'), "playHappySound must handle the pop");
  // Distinct from the tap: the tap is one fixed 660 Hz tone for
  // 350 ms; the pop starts higher and is gone in 90 ms.
  assert.ok(sound.includes("HAPPY_TAP_FREQUENCY_HZ = 660"), "the tap tone must still be 660 Hz");
  assert.ok(sound.includes("HAPPY_TAP_DURATION_MS = 350"), "the tap tone must still be 350 ms");
  assert.ok(!sound.toLowerCase().includes(".mp3"), "no mp3 file for the pop");
  assert.ok(!sound.toLowerCase().includes(".wav"), "no wav file for the pop");
  assert.ok(!sound.includes("<audio"), "no audio element for the pop");
});

test("every balloon pop plays the pop sound, not the tap tone", () => {
  // pop() is the one place a balloon pops — tap, mouse, and
  // keyboard all go through it — so one pop call there covers
  // every way of popping.
  const popStart = balloonJsx.indexOf("const pop = (id: number)");
  assert.ok(popStart !== -1, "pop() must exist");
  const popBody = balloonJsx.slice(popStart, balloonJsx.indexOf("const playAreaRef", popStart));
  assert.ok(popBody.includes('sounds.playHappySound("pop")'), "popping a balloon must play the pop sound");
  assert.ok(!popBody.includes('sounds.playHappySound("tap")'), "popping a balloon must no longer play the tap tone");
});

test("the bell rings only at the end of a finished screen — never on a pop, never on timeout", () => {
  const bellCalls = (balloonJsx.match(/sounds\.playHappySound\("bell"\)/g) ?? []).length;
  assert.equal(bellCalls, 1, "Balloon Pop must ring the bell exactly once in its code");
  const popStart = balloonJsx.indexOf("const pop = (id: number)");
  const popBody = balloonJsx.slice(popStart, balloonJsx.indexOf("const playAreaRef", popStart));
  const bellInPop = popBody.indexOf('sounds.playHappySound("bell")');
  assert.ok(bellInPop !== -1, "the bell call must be inside pop()");
  // The bell must sit inside the screen-complete branch, after
  // the bonus award — not on an ordinary pop, and not in the
  // timeout branch, which sets the phase without any sound.
  const completeStart = popBody.indexOf("if (isScreenComplete(next.size, count))");
  assert.ok(completeStart !== -1 && bellInPop > completeStart, "the bell must be inside the screen-complete branch");
  const timerStart = balloonJsx.indexOf("const timer = window.setInterval");
  assert.ok(timerStart !== -1, "the timer must exist");
  const timerBody = balloonJsx.slice(timerStart, balloonJsx.indexOf("const startScreen", timerStart));
  assert.ok(!timerBody.includes('sounds.playHappySound("bell")'), "the timeout must not ring a bell");
  assert.ok(!timerBody.includes('sounds.playHappySound("pop")'), "the timeout must not play a pop either");
});

test("Ring Toss sounds are unchanged — tap, bell on save, buzz on miss", () => {
  assert.ok(ring.includes('sounds.playHappySound("tap")'), "throwing a ring must still make a tap sound");
  assert.ok(ring.includes('sounds.playHappySound("bell")'), "saving someone must still ring a bell");
  assert.ok(ring.includes('sounds.playHappySound("buzz")'), "a ring that saves nobody must still buzz");
  assert.ok(!ring.includes('sounds.playHappySound("pop")'), "Ring Toss must not play the balloon pop sound");
});
