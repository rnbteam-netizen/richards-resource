// Ring Toss drowning-rescue link (Richard, 2026-12-05):
// "Ring toss needs a link for what to do if you see someone
// drowning", scouting's reach, throw, row, go — "Don't have
// to quote me. There are available nice links on the web.
// Please research." Both links, as Richard confirmed
// ("Should we put both?" — "Yes please."): the Red Cross,
// "Reach or Throw, Don't Go", and Iowa DNR, "7 Tips to
// Prevent Drowning". Tap to expand, collapsed by default,
// and the URLs are in the links only — never spelled out as
// text to read. Source-level tests: the checks run on the
// visible JSX, not on the code comments that record
// Richard's instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = readFileSync(path.join(root, "client", "src", "RingTossGame.tsx"), "utf8");

const RED_CROSS_URL =
  "https://www.redcross.org/content/dam/redcross/training-services/whale-tales/pdfs/Lesson_8_FINAL.pdf";
const IOWA_DNR_URL = "https://www.iowadnr.gov/news-release/2015-06-26/7-tips-prevent-drowning";

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const gameJsx = game.slice(game.indexOf("export function RingTossGame"));

test("Ring Toss has a tap-to-expand 'What to do if you see someone drowning' section, collapsed by default", () => {
  assert.ok(
    gameJsx.includes("What to do if you see someone drowning"),
    "Ring Toss must have a 'What to do if you see someone drowning' section",
  );
  assert.ok(gameJsx.includes("aria-expanded={rescueOpen}"), "the section must be a tap-to-expand button with aria-expanded");
  assert.ok(
    gameJsx.includes("const [rescueOpen, setRescueOpen] = useState(false)"),
    "the rescue section must start collapsed",
  );
  assert.ok(
    gameJsx.includes("{rescueOpen && ("),
    "the rescue steps must only show once the section is expanded",
  );
});

test("The expanded section gives the Reach, Throw, Row, Go steps, and call 911 first", () => {
  assert.ok(gameJsx.includes("Call 911 first"), "the section must say to call 911 first");
  assert.ok(gameJsx.includes("point at one person"), "the section must say to point at one person and tell them to call");
  assert.ok(gameJsx.includes("<strong>Reach</strong>"), "the section must list Reach");
  assert.ok(gameJsx.includes("<strong>Throw</strong>"), "the section must list Throw");
  assert.ok(gameJsx.includes("<strong>Row</strong>"), "the section must list Row");
  assert.ok(gameJsx.includes("<strong>Go</strong>"), "the section must list Go");
  assert.ok(gameJsx.includes("only if you are trained"), "Go must be only as a last resort, only if trained");
  assert.ok(gameJsx.includes("a ring, a life jacket, a cooler"), "Throw must name things that float");
});

test("Both rescue links are present, labelled by source, and the URLs are never spelled out as text", () => {
  assert.ok(
    gameJsx.includes(`href="${RED_CROSS_URL}"`),
    "the Red Cross link must be present with its exact URL",
  );
  assert.ok(
    gameJsx.includes(`href="${IOWA_DNR_URL}"`),
    "the Iowa DNR link must be present with its exact URL",
  );
  assert.ok(
    gameJsx.includes("Red Cross — Reach or Throw, Don"),
    "the Red Cross link must be labelled by source",
  );
  assert.ok(
    gameJsx.includes("Iowa DNR — 7 Tips to Prevent Drowning"),
    "the Iowa DNR link must be labelled by source",
  );
  assert.ok(
    gameJsx.includes('target="_blank"'),
    "the rescue links must open in a new tab",
  );
  // Each URL must appear exactly once, inside its href — never
  // as visible link text (the link text is the source label).
  for (const url of [RED_CROSS_URL, IOWA_DNR_URL]) {
    const occurrences = gameJsx.split(url).length - 1;
    assert.equal(occurrences, 1, `the URL ${url} must appear exactly once, in its href`);
  }
  const linkTexts = [...gameJsx.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  assert.ok(linkTexts.length >= 2, "the rescue section must have at least two links");
  assert.ok(
    linkTexts.every((text) => !text.includes("http")),
    "no link text must spell out a URL",
  );
});
