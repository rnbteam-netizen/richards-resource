// Arcade fixes (Richard, 2026-12-05, voice call — "I'm ready.
// Let's put in the fix."): Ring Toss person in the water and
// the ring actually saves them; Balloon Pop one second per
// balloon with the simple wording and a cursor/keyboard; sounds
// for Ring Toss. Source-level tests: the checks run on the
// visible JSX / game code, not on the code comments that record
// Richard's instruction in his words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const balloon = read("client/src/BalloonPopGame.tsx");
const balloonJsx = balloon.slice(balloon.indexOf("export function BalloonPopGame"));
// Visible text only: strip // and /* */ comments, which record
// Richard's instruction in his words and are not shown.
const balloonVisible = balloonJsx.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const ring = read("client/src/RingTossGame.tsx");
const ringJsx = ring.slice(ring.indexOf("export function RingTossGame"));
const arcade = read("client/src/ArcadePage.tsx");
const arcadeJsx = arcade.slice(arcade.indexOf("export function ArcadePage"));
const sound = read("client/src/sound.ts");

const BALLOON_WORDS =
  "Balloons float on the screen and you tap them to pop them. Or use your cursor. You get one second per balloon. Period.";

test("Balloon Pop says only Richard's simple wording — nothing more", () => {
  assert.ok(balloonJsx.includes(BALLOON_WORDS), "Balloon Pop must say exactly Richard's words");
  assert.ok(!balloonVisible.includes("5 seconds"), "Balloon Pop must not say 5 seconds anywhere");
  assert.ok(!balloonVisible.toLowerCase().includes("layered"), "Balloon Pop must not explain layered balloons");
  assert.ok(!balloonVisible.includes("hiding behind another"), "Balloon Pop must not explain hiding behind another balloon");
  assert.ok(!balloonVisible.includes("no hidden message"), "Balloon Pop must not carry the hidden-message fine print");
  assert.ok(!balloonVisible.includes("nothing to buy"), "Balloon Pop must not carry the nothing-to-buy fine print");
  assert.ok(!balloonVisible.includes("Start with 5 balloons"), "Balloon Pop must not say 'Start with 5 balloons and 5 seconds'");
});

test("Balloon Pop has a visible cursor and keyboard play", () => {
  assert.ok(balloonJsx.includes("focusedId"), "Balloon Pop must track a focused balloon (the cursor)");
  assert.ok(balloonJsx.includes("ring-4"), "the focused balloon must get a visible ring so you can see the cursor");
  assert.ok(balloonJsx.includes("onKeyDown={handlePlayAreaKeyDown}"), "the play area must take keyboard input");
  assert.ok(balloonJsx.includes("onMouseMove={handlePlayAreaMouseMove}"), "moving the mouse must move the cursor onto a balloon");
  assert.ok(balloonJsx.includes('"ArrowRight"'), "arrow keys must move the cursor");
  assert.ok(balloonJsx.includes('"Tab"'), "Tab must move the cursor");
  assert.ok(balloonJsx.includes('"Enter"'), "Enter must pop the focused balloon");
  assert.ok(balloonJsx.includes('e.key === " "'), "Space must pop the focused balloon");
  assert.ok(balloonJsx.includes("tabIndex={0}"), "the play area must be focusable from the keyboard");
});

test("Balloon Pop timer starts only after scrolling to the game", () => {
  const start = balloon.indexOf("const startScreen =");
  assert.ok(start !== -1, "startScreen must exist");
  const body = balloon.slice(start, balloon.indexOf("const startOver", start));
  assert.ok(body.includes("scrollToGame()"), "starting a screen must scroll to the game");
  assert.ok(
    body.indexOf("scrollToGame()") < body.indexOf("startedAtRef.current = Date.now()"),
    "the clock must start AFTER scrolling to the game, not while the player is still scrolling",
  );
});

test("Ring Toss has no boats — just people in the water", () => {
  assert.ok(!ring.includes("function BoatFigure"), "Ring Toss must not define a boat figure");
  assert.ok(!ringJsx.includes("BoatFigure"), "Ring Toss must not render a boat");
  assert.ok(!ringJsx.includes("canoe"), "Ring Toss must not mention a canoe");
  assert.ok(!ringJsx.includes("rowboat"), "Ring Toss must not mention a rowboat");
  assert.ok(!ringJsx.includes("tipped over"), "Ring Toss must not tell the tipping-canoe story");
  assert.ok(!ringJsx.includes("filling up with water"), "Ring Toss must not tell the sinking-rowboat story");
  assert.ok(!arcadeJsx.includes("canoe"), "the Arcade menu must not mention a canoe");
  assert.ok(!arcadeJsx.includes("rowboat"), "the Arcade menu must not mention a rowboat");
});

test("Ring Toss swimmers are centred in the water, not on the bottom", () => {
  assert.ok(
    ringJsx.includes("-translate-x-1/2 -translate-y-1/2"),
    "swimmers must be centred on their spot (-translate-y-1/2), so the figure sits in the water instead of hanging below it",
  );
  assert.ok(ring.includes("Water line across the chest"), "the swimmer must have a water line across the chest");
});

test("Ring Toss sounds: tap on a throw, bell on a save, buzz on a miss", () => {
  assert.ok(sound.includes('export type HappySoundKind = "tap" | "bell" | "buzz"'), "the sound engine must offer a buzz");
  assert.ok(sound.includes("HAPPY_BUZZ_START_HZ = 180"), "the buzz must be a low falling tone");
  assert.ok(sound.includes("HAPPY_BUZZ_END_HZ = 90"), "the buzz must fall as it fades");
  assert.ok(sound.includes('if (kind === "buzz")'), "playHappySound must handle the buzz");
  assert.ok(ringJsx.includes('sounds.playHappySound("tap")'), "throwing a ring must make a sound");
  assert.ok(ringJsx.includes('sounds.playHappySound("bell")'), "saving someone must ring a bell");
  assert.ok(ringJsx.includes('sounds.playHappySound("buzz")'), "a ring that saves nobody must buzz");
});

test("Arcade verbiage is still just 'Pick a game, just for fun.'", () => {
  assert.ok(arcadeJsx.includes(">Pick a game, just for fun.</h2>"), "the Arcade heading must stay simple");
  assert.ok(!arcadeJsx.toLowerCase().includes("two games"), "the Arcade must not count the games");
});

test("no user-facing text says 'Richard, my friend'", () => {
  const walk = (dir) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(tsx?|ts)$/.test(entry.name)) {
        assert.ok(!read(p).includes("Richard, my friend"), `${p} must not say 'Richard, my friend'`);
      }
    }
  };
  walk("client/src");
});
