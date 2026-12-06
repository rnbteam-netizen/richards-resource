// Play Again navigation (Richard, 2026-12-05, voice call):
//   "it's a pretty picture. So I know we're going to adjust
//   it so that the navigation needs to be please that if I
//   hit play again I'm not starting at the very top of the
//   app, where all our buttons are. I should navigate
//   directly back to the game."
// The bug: Ring Toss startLevel and Balloon Pop startScreen
// both ended with window.scrollTo(0, 0) — the very top of
// the app, the nav buttons — so after Play Again, Next
// screen, or Try again, Richard had to scroll all the way
// down past the nav, search, points and Home content to
// find the game again. In Balloon Pop the 5-second clock
// was already running while he scrolled.
// The fix: restarting scrolls to the game's own card
// (scrollIntoView on a ref), never to the window top, and
// each game scrolls to its own card when it first mounts,
// so picking a game from the Arcade menu lands directly
// on the game too. "Back to The Arcade" and "Back to Home"
// are the buttons that leave the game — those still go to
// the top, on purpose. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ring = readFileSync(path.join(root, "client", "src", "RingTossGame.tsx"), "utf8");
const balloon = readFileSync(path.join(root, "client", "src", "BalloonPopGame.tsx"), "utf8");
const arcade = readFileSync(path.join(root, "client", "src", "ArcadePage.tsx"), "utf8");

function bodyOf(src, fn) {
  const at = src.indexOf(fn);
  assert.ok(at !== -1, `${fn} must exist`);
  // The function ends at the next "  };" at column 2 after it.
  const end = src.indexOf("\n  };", at);
  assert.ok(end !== -1, `${fn} must end`);
  return src.slice(at, end);
}

test("Ring Toss: Play Again / Next mission / Try again restart in place, scrolled to the game — never to the top of the app", () => {
  const start = bodyOf(ring, "const startLevel");
  assert.ok(!start.includes("window.scrollTo(0, 0)"), "startLevel must not scroll to the window top (0, 0) — that is the nav buttons");
  assert.ok(start.includes("scrollToGame()"), "startLevel must scroll to the game itself");
  assert.ok(ring.includes("gameCardRef"), "Ring Toss must keep a ref to its game card");
  assert.ok(ring.includes("scrollIntoView"), "Ring Toss must scroll its own card into view");
  assert.ok(ring.includes('ref={gameCardRef}'), "the game card must carry that ref");
  // The buttons that restart all go through startLevel.
  assert.ok(ring.includes("onClick={() => startLevel(level + 1)}"), "Next mission must restart through startLevel");
  assert.ok(ring.includes("onClick={() => startLevel(level)}"), "Try level again must restart through startLevel");
});

test("Balloon Pop: Play Again / Next screen / Try again restart in place, scrolled to the game — never to the top of the app", () => {
  const start = bodyOf(balloon, "const startScreen");
  assert.ok(!start.includes("window.scrollTo(0, 0)"), "startScreen must not scroll to the window top (0, 0) — that is the nav buttons");
  assert.ok(start.includes("scrollToGame()"), "startScreen must scroll to the game itself");
  assert.ok(balloon.includes("gameCardRef"), "Balloon Pop must keep a ref to its game card");
  assert.ok(balloon.includes("scrollIntoView"), "Balloon Pop must scroll its own card into view");
  assert.ok(balloon.includes('ref={gameCardRef}'), "the game card must carry that ref");
  // Every restart route goes through startScreen (directly,
  // or through startOver, which calls startScreen(1)).
  assert.ok(balloon.includes("onClick={() => startScreen(screen + 1)}"), "Next screen must restart through startScreen");
  assert.ok(balloon.includes("onClick={() => startScreen(screen)}"), "Try screen again must restart through startScreen");
  assert.ok(balloon.includes("onClick={startOver}"), "Play again — start over must restart through startOver");
  const over = bodyOf(balloon, "const startOver");
  assert.ok(over.includes("startScreen(1)"), "startOver must restart through startScreen(1)");
});

test("Both games scroll to their own card when they first open, so picking a game lands on the game", () => {
  for (const [name, src] of [["Ring Toss", ring], ["Balloon Pop", balloon]]) {
    assert.ok(src.includes("scrollToGame();"), `${name} must scroll to its own card`);
    assert.ok(src.includes("useEffect(() => {\n    scrollToGame();\n  }, []);"), `${name} must have a mount effect that scrolls to its card on open`);
  }
  // Picking a game from the Arcade menu must not scroll to
  // the top first — the game itself does the landing.
  assert.ok(!arcade.includes('setGame("ringToss"); if'), "picking Ring Toss must not scroll to the top");
  assert.ok(!arcade.includes('setGame("balloonPop"); if'), "picking Balloon Pop must not scroll to the top");
});

test("Opening the Arcade lands right on the games — the menu card scrolls itself into view, never the top of the app", () => {
  // Richard, 2026-12-06: Jim Terry pressed the top Arcade
  // button on his desktop and said "I don't see it" — the
  // games were below the nav buttons and the search box,
  // and he had to scroll down a wee bit to find them.
  // The fix is the same pattern the games already use:
  // the menu card keeps a ref and scrolls itself into
  // view when it opens, so the top Arcade button, the
  // Home Arcade card, and a search result all land on
  // "Pick a game", not on the top of the app.
  assert.ok(arcade.includes("menuCardRef"), "the Arcade menu must keep a ref to its own card");
  assert.ok(arcade.includes("scrollIntoView"), "the Arcade menu must scroll its own card into view");
  assert.ok(arcade.includes("ref={menuCardRef}"), "the menu card must carry that ref");
  assert.ok(
    arcade.includes('useEffect(() => {\n    if (game === "menu") scrollToMenu();\n  }, [game]);'),
    "the menu must scroll to itself whenever it opens — on first open and when coming back from a game",
  );
  // Going back to the menu must not scroll to the window
  // top (0, 0) — that is the nav buttons.
  const goMenu = bodyOf(arcade, "const goMenu");
  assert.ok(!goMenu.includes("window.scrollTo(0, 0)"), "going back to the Arcade menu must not scroll to the window top (0, 0)");
  assert.ok(goMenu.includes('setGame("menu")'), "going back to the menu must still set the game back to the menu");
  // The menu heading and the three game buttons are still there.
  assert.ok(arcade.includes(">Pick a game, just for fun.</h2>"), "the Arcade menu must still say 'Pick a game, just for fun.'");
  assert.ok(arcade.includes('setGame("ringToss")'), "the menu must still open Ring Toss");
  assert.ok(arcade.includes('setGame("balloonPop")'), "the menu must still open Balloon Pop");
  assert.ok(arcade.includes('setGame("cpr")'), "the menu must still open CPR");
});

test("Back to The Arcade and Back to Home still leave the game — those still go to the top, on purpose", () => {
  for (const [name, src] of [["Ring Toss", ring], ["Balloon Pop", balloon]]) {
    assert.ok(src.includes("← Back to The Arcade"), `${name} must keep its Back to The Arcade button`);
    assert.ok(src.includes("← Back to Home"), `${name} must keep its Back to Home button`);
    assert.ok(src.includes('onGoArcade(); if (typeof window !== "undefined") window.scrollTo(0, 0);'), `${name} Back to The Arcade must still go to the top`);
    assert.ok(src.includes('onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0);'), `${name} Back to Home must still go to the top`);
  }
});
