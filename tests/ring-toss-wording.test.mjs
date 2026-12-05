// Ring Toss level-complete wording (Richard, 2026-12-05):
// "You saved all one person in level one. We can omit 'all'."
// Confirmed: "we want to omit the word all on our next update,
// it's not a big deal, it's just grammatically weird." So the
// level-complete line reads "You saved one person in level one",
// "You saved two people in level two", and so on — "all" omitted
// everywhere, in both the mission-complete message and the
// level-done panel. Source-level tests: the checks run on the
// visible JSX, not on the code comments that record Richard's
// instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = readFileSync(path.join(root, "client", "src", "RingTossGame.tsx"), "utf8");

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const gameJsx = game.slice(game.indexOf("export function RingTossGame"));

test("Ring Toss level-complete wording omits 'all' — 'You saved one person in level one'", () => {
  assert.ok(
    !gameJsx.includes("You saved all"),
    "the level-complete wording must not say 'You saved all'",
  );
  assert.ok(
    gameJsx.includes("You saved ${configRef.current.people}"),
    "the mission-complete message must read 'You saved … person/people in level …'",
  );
  assert.ok(
    gameJsx.includes("You saved {config.people}"),
    "the level-done panel must read 'You saved … person/people in level …'",
  );
});

test("The level-complete wording still names the count, person/people, and level", () => {
  assert.ok(
    gameJsx.includes("person\" : \"people\""),
    "the wording must still say 'person' for one and 'people' for more",
  );
  assert.ok(
    gameJsx.includes("in level ${level}"),
    "the mission-complete message must still name the level",
  );
  assert.ok(
    gameJsx.includes("in level {level}"),
    "the level-done panel must still name the level",
  );
});
