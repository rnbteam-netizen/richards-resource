// Balloon Pop choking-rescue link (Richard, 2026-12-05):
// "For the balloon game it might be a good place for
// choking instructions" — "Yes, please" to researching
// the links. Both links: the Red Cross, Adult & Child
// Choking, and the American Heart Association, 2025 CPR
// Guideline Highlights. Tap to expand, collapsed by
// default, and the URLs are in the links only — never
// spelled out as text to read. Source-level tests: the
// checks run on the visible JSX, not on the code comments
// that record Richard's instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = readFileSync(path.join(root, "client", "src", "BalloonPopGame.tsx"), "utf8");

const RED_CROSS_URL =
  "https://www.redcross.org/take-a-class/resources/learn-first-aid/adult-child-choking?srsltid=AfmBOoouqNacTb_ClgNlDaIfQdj8Zg4UmI5ivmiDjMFXYpXjC4DljsqK";
const AHA_URL =
  "https://international.heart.org/en/news-and-events/2025/oct-cpr-guidelines-top-highlights";

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const gameJsx = game.slice(game.indexOf("export function BalloonPopGame"));

test("Balloon Pop has a tap-to-expand 'What to do if someone is choking' section, collapsed by default", () => {
  assert.ok(
    gameJsx.includes("What to do if someone is choking"),
    "Balloon Pop must have a 'What to do if someone is choking' section",
  );
  assert.ok(gameJsx.includes("aria-expanded={chokingOpen}"), "the section must be a tap-to-expand button with aria-expanded");
  assert.ok(
    gameJsx.includes("const [chokingOpen, setChokingOpen] = useState(false)"),
    "the choking section must start collapsed",
  );
  assert.ok(
    gameJsx.includes("{chokingOpen && ("),
    "the choking steps must only show once the section is expanded",
  );
});

test("The expanded section gives the choking steps: call 911, cough, 5 back blows, 5 abdominal thrusts, CPR if unresponsive", () => {
  assert.ok(gameJsx.includes("Call 911 first"), "the section must say to call 911 first");
  assert.ok(gameJsx.includes("point at one person"), "the section must say to point at one person and tell them to call");
  assert.ok(gameJsx.includes("let them cough"), "the section must say to let them cough if they can cough forcefully");
  assert.ok(gameJsx.includes("<strong>5 back blows</strong>"), "the section must list 5 back blows");
  assert.ok(gameJsx.includes("heel of hand between the shoulder blades"), "back blows must say where the heel of the hand goes");
  assert.ok(gameJsx.includes("<strong>5 abdominal thrusts</strong>"), "the section must list 5 abdominal thrusts");
  assert.ok(gameJsx.includes("just above the belly button"), "abdominal thrusts must say where the fist goes");
  assert.ok(gameJsx.includes("pull inward and upward"), "abdominal thrusts must pull inward and upward");
  assert.ok(gameJsx.includes("Heimlich"), "the section must name the Heimlich");
  assert.ok(gameJsx.includes("Alternate 5 back blows and 5 abdominal thrusts"), "the section must say to alternate 5 and 5");
  assert.ok(gameJsx.includes("If they become unresponsive, start CPR"), "the section must say to start CPR if they become unresponsive");
  assert.ok(gameJsx.includes("Pregnant or obese: chest thrusts instead"), "the section must give chest thrusts for pregnant or obese people");
});

test("Both choking links are present, labelled by source, and the URLs are never spelled out as text", () => {
  assert.ok(
    gameJsx.includes(`href="${RED_CROSS_URL}"`),
    "the Red Cross link must be present with its exact URL",
  );
  assert.ok(
    gameJsx.includes(`href="${AHA_URL}"`),
    "the American Heart Association link must be present with its exact URL",
  );
  assert.ok(
    gameJsx.includes("Red Cross — Adult &amp; Child Choking"),
    "the Red Cross link must be labelled by source",
  );
  assert.ok(
    gameJsx.includes("American Heart Association — 2025 CPR Guideline Highlights"),
    "the American Heart Association link must be labelled by source",
  );
  assert.ok(
    gameJsx.includes('target="_blank"'),
    "the choking links must open in a new tab",
  );
  // Each URL must appear exactly once, inside its href — never
  // as visible link text (the link text is the source label).
  for (const url of [RED_CROSS_URL, AHA_URL]) {
    const occurrences = gameJsx.split(url).length - 1;
    assert.equal(occurrences, 1, `the URL ${url} must appear exactly once, in its href`);
  }
  const linkTexts = [...gameJsx.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  assert.ok(linkTexts.length >= 2, "the choking section must have at least two links");
  assert.ok(
    linkTexts.every((text) => !text.includes("http")),
    "no link text must spell out a URL",
  );
});
