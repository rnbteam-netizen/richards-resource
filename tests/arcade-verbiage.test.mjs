// Arcade landing-page verbiage (Richard, 2026-12-05, voice call):
//   "Pick a game just for fun. Should be all that we need for
//   verbiage in there. We don't need to say the app is serious.
//   We don't need to say two games so far."
// So the Arcade landing page says just "Pick a game, just for
// fun." — no "this app is kind of serious" talk, and no count
// of games ("two games so far" / "two games, just for fun").
// The game names and descriptions stay, and CPR is a real
// game now (Richard, 2026-12-05: "we want to get our CPR game
// built") — the "More games coming — CPR is next." line is
// gone with it, and there is still no count of games ("three
// games so far"). Source-level tests: the checks run on the
// visible JSX, not on the code comments that record Richard's
// instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const arcade = readFileSync(path.join(root, "client", "src", "ArcadePage.tsx"), "utf8");
const app = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const arcadeJsx = arcade.slice(arcade.indexOf("export function ArcadePage"));
const homeCardStart = app.indexOf("The Arcade — just for fun");
assert.ok(homeCardStart !== -1, "Home must still have its Arcade card");
const homeCard = app.slice(homeCardStart, app.indexOf("Tap to open The Arcade →", homeCardStart));

test("Arcade landing page says just 'Pick a game, just for fun.'", () => {
  assert.ok(
    arcadeJsx.includes('>Pick a game, just for fun.</h2>'),
    "the Arcade landing page heading must be exactly 'Pick a game, just for fun.'",
  );
});

test("Arcade landing page says nothing about the app being serious, and no count of games", () => {
  assert.ok(!arcadeJsx.includes("kind of serious"), "the landing page must not say the app is kind of serious");
  assert.ok(!arcadeJsx.includes("serious most of it"), "the landing page must not say the app is serious most of it");
  assert.ok(!arcadeJsx.includes("Two games so far"), "the landing page must not say two games so far");
  assert.ok(!arcadeJsx.toLowerCase().includes("two games"), "the landing page must not count the games at all");
  assert.ok(!arcadeJsx.toLowerCase().includes("three games"), "the landing page must not count the games at all");
});

test("Home Arcade card says just 'Pick a game, just for fun.', with no count of games", () => {
  assert.ok(
    homeCard.includes(">Pick a game, just for fun.</p>"),
    "the Home Arcade card must say just 'Pick a game, just for fun.'",
  );
  assert.ok(!homeCard.toLowerCase().includes("two games"), "the Home Arcade card must not count the games");
  assert.ok(!homeCard.includes("Pick one when you get there"), "the Home Arcade card must not say 'Pick one when you get there'");
});

test("The game names and descriptions stay, CPR is a real game, and 'CPR is coming' is gone", () => {
  assert.ok(arcadeJsx.includes("Ring Toss"), "the landing page must still name Ring Toss");
  assert.ok(arcadeJsx.includes("Someone is in the lake and needs a ring"), "the landing page must still describe Ring Toss");
  assert.ok(arcadeJsx.includes("Balloon Pop"), "the landing page must still name Balloon Pop");
  assert.ok(arcadeJsx.includes("tap them to pop them"), "the landing page must still describe Balloon Pop");
  assert.ok(arcadeJsx.includes("CPR"), "the landing page must now name CPR");
  assert.ok(arcadeJsx.includes("push hard and fast for 30 seconds"), "the landing page must describe CPR");
  assert.ok(!arcadeJsx.includes("More games coming — CPR is next"), "the landing page must not say CPR is coming — CPR is built now");
  assert.ok(!arcadeJsx.includes("CPR is coming"), "the landing page must not say CPR is coming anywhere");
  assert.ok(!arcadeJsx.includes("CPR is next"), "the landing page must not say CPR is next anywhere");
  assert.ok(homeCard.includes("Ring Toss: someone is in the lake"), "the Home Arcade card must still describe Ring Toss");
  assert.ok(homeCard.includes("Balloon Pop: tap the balloons"), "the Home Arcade card must still describe Balloon Pop");
  assert.ok(homeCard.includes("CPR: call 911"), "the Home Arcade card must now describe CPR");
});
