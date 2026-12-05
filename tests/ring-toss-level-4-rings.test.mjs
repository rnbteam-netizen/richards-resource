// Ring Toss level 4 rings (Richard, 2026-12-05):
// "Is only 3 Rings in level 4, by design, to see how to save
// someone?" — no, it was a bug: rings were Math.max(3, 6 -
// level), so level 4 had 4 people but only 3 rings and could
// never be finished. Richard: "I kind of like the concept.
// Maybe we should have four rings in level four. Though and
// if they don't get one there's somebody still in the water
// struggling they need to read the instructions on how to
// save somebody." — "Yeah, like with the question, what
// should I do next to save a drowning person?"
// So: level 4 is 4 rings, level 5 is 5 rings, and when the
// rings run out with someone still out there, the game asks
// that question — tappable, opening the drowning-rescue
// section — instead of just saying try again.
// Source-level tests for the game-over panel run on the
// visible JSX, not on the code comments that record
// Richard's instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { levelConfig } from "../client/src/ringtoss.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = readFileSync(path.join(root, "client", "src", "RingTossGame.tsx"), "utf8");

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const gameJsx = game.slice(game.indexOf("export function RingTossGame"));

test("level 4 has 4 rings for 4 people, level 5 has 5 rings for 5 people", () => {
  const l4 = levelConfig(4);
  const l5 = levelConfig(5);
  const l6 = levelConfig(6);
  assert.equal(l4.people, 4);
  assert.equal(l4.rings, 4, "level 4 must have 4 rings, one per person");
  assert.equal(l5.people, 5);
  assert.equal(l5.rings, 5, "level 5 must have 5 rings, one per person");
  assert.equal(l6.people, 5);
  assert.equal(l6.rings, 5, "level 6+ stays at 5 rings, one per person");
});

test("levels 1–3 are unchanged: 5, 4, 3 rings", () => {
  assert.equal(levelConfig(1).rings, 5);
  assert.equal(levelConfig(2).rings, 4);
  assert.equal(levelConfig(3).rings, 3);
});

test("out of rings with someone still out there asks 'What should I do next to save a drowning person?'", () => {
  assert.ok(
    gameJsx.includes("What should I do next to save a drowning person?"),
    "the game-over panel must ask what to do next to save a drowning person",
  );
  assert.ok(
    gameJsx.includes('phase === "gameOver"'),
    "the question must be in the game-over panel, when the rings have run out",
  );
  assert.ok(
    gameJsx.includes("Someone is still in the water struggling."),
    "the game-over panel must say someone is still in the water struggling",
  );
});

test("the question gives a choice — Reach, Throw, Row, Go — and Row is the right answer", () => {
  // The four choices must be buttons in the game-over panel,
  // so the player can pick one — not just plain text.
  assert.ok(
    gameJsx.includes('(["Reach", "Throw", "Row", "Go"] as const)'),
    "the game-over panel must offer the four choices Reach, Throw, Row and Go",
  );
  assert.ok(
    gameJsx.includes("onClick={() => pickRescue(choice)}"),
    "each choice must be a button that picks that rescue",
  );
  // Row wins: rowing out saves the people still out there and
  // completes the mission (Richard, 2026-12-05: "The answer
  // is actually row. They can't reach him. They can't throw
  // anything to him. So the answer is actually row. If they
  // pick row maybe they win.").
  assert.ok(
    gameJsx.includes('if (choice === "Row")'),
    "picking Row must take the row-rescue path",
  );
  assert.ok(
    gameJsx.includes("rowRescue()"),
    "picking Row must row out and rescue the people still in the water",
  );
  const rowAt = gameJsx.indexOf("const rowRescue = () => {");
  assert.ok(rowAt > 0, "there must be a row-rescue step");
  const rowBlock = gameJsx.slice(rowAt, rowAt + 1200);
  assert.ok(rowBlock.includes('setPhase("levelDone")'), "the row rescue must complete the level");
  assert.ok(rowBlock.includes("You rowed out and saved"), "the row rescue must say they rowed out and saved them");
  assert.ok(rowBlock.includes("missionBonusPoints"), "the row rescue must pay the mission bonus, like a ring rescue");
});

test("Reach, Throw and Go do not win — they say why not, and point to the drowning instructions", () => {
  assert.ok(
    gameJsx.includes("Reach won"),
    "picking Reach must say why it won't work — you can't reach him from here",
  );
  assert.ok(
    gameJsx.includes("Throw won"),
    "picking Throw must say why it won't work — no rings left to throw",
  );
  assert.ok(
    gameJsx.includes("don&apos;t go in unless you are trained"),
    "picking Go must say don't go in unless you are trained",
  );
  // A wrong pick opens the drowning-rescue section, so the
  // player can read the instructions and try again.
  const pickAt = gameJsx.indexOf("const pickRescue = (choice");
  assert.ok(pickAt > 0, "there must be a rescue-choice step");
  const pickBlock = gameJsx.slice(pickAt, pickAt + 800);
  assert.ok(
    pickBlock.includes("setRescueOpen(true)"),
    "a wrong pick must open the drowning-rescue section",
  );
  assert.ok(
    gameJsx.includes("What to do if you see someone drowning"),
    "the section a wrong pick opens must be the drowning-rescue section",
  );
  // And the player can still try the level again from the same panel.
  assert.ok(
    gameJsx.includes("Try level {level} again"),
    "the game-over panel must still offer to try the level again",
  );
});
