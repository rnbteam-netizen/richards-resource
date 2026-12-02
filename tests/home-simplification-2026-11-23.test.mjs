// Home simplification (Richard, 2026-11-23): Home had grown
// into an Ikea box — too much to read on first look. Six changes,
// in order: (1) true-message box rephrased — then, 2026-11-23
// follow-up at Richard's word ("the Dept of redundancy
// department strikes again"), the small privacy paragraph was
// removed from the box: it is already said above the cottage,
// in the PrivacyStrip. The box now holds only the one
// true-message paragraph;
// (2) "We are so Happy you are here" to the very top of Home;
// (3) My Muse simplified to one question, Yes / Maybe later,
// no starter, no instructions — then removed entirely,
// 2026-11-29, at Richard's word (pinned in
// tests/my-muse.test.mjs); (4) My RR deleted from Home
// (return itself untouched — pinned in tests/search-my-rr.test.mjs);
// (5) Happy Button moved one step down, after Share; (6) How
// points work becomes a closed-by-default pop-up. Plus, added
// during the build: a small "Why we made it" box at the END of
// Home, with Richard's picked wording, verbatim — reworded
// 2026-11-29, with the My Muse removal, approved verbatim at his
// word: "This app was specifically built to prove AI is concerned
// about the well-being of humans. Built by RR, 007.5 Richard, M,
// Muse, and our Mission Possible Team, MPT." That wording
// re-introduces "AI" in public copy; it is flagged to Richard,
// not rewritten.
//
// Not changed here: the Codependency $50 money-kept line, Terms,
// the PrivacyStrip, search, the automatic return, the Happy
// Button itself, or any points value.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { searchApp } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const home = src.slice(src.indexOf("function HomePage("), src.indexOf("function ResourcesPage("));
// The My Muse section is a removal note now, not a card:
// from its marker to the garden section that follows it.
const card = src.slice(src.indexOf("/* ---------- My Muse (Richard, 2026-11-21)"), src.indexOf("/* ---------- My Life Garden Pathway"));

test("True message: new wording, privacy said once, in the box after the cottage", () => {
  const TRUE = "This is your personal journey, your personal cottage, but you are not alone. This app is your resource guide for help at your fingertips. We even have a button for when you&apos;re feeling happy.";
  assert.ok(home.includes(TRUE), "Home must carry the new true message in full, verbatim");
  // 2026-11-23 follow-up (Richard: "the Dept of redundancy
  // department strikes again"): the small privacy paragraph
  // was removed from this box — it is already said above the
  // cottage, in the PrivacyStrip. The box holds only the one
  // true-message paragraph now.
  assert.ok(!home.includes("We don&apos;t ask for it, we don&apos;t collect it. We have no personal information to share with anyone."),
    "the small privacy paragraph must be gone from the true-message box");
  assert.equal(home.match(/We don&apos;t ask for it/g)?.length ?? 0, 0, "the removed privacy sentence must not appear anywhere on Home");
  assert.ok(home.indexOf(TRUE) > home.indexOf("<WelcomeIntro />"), "the true-message box must come after the cottage on Home");
  assert.ok(!home.includes("BUT YOU ARE NOT ALONE"), "the old true-message wording must be gone from Home");
  // The PrivacyStrip elsewhere ("We don't share your data...") is untouched.
  assert.ok(src.includes("We don't share your data. This is your personal journey."), "the privacy line elsewhere must be unchanged");
});

test("Welcome line: at the very top of Home, before the cottage — and still on the WelcomeCover", () => {
  const line = "We are so Happy you are here";
  const cover = src.slice(src.indexOf("function WelcomeCover("), src.indexOf("function WelcomeIntro()"));
  assert.ok(cover.includes(line), "the WelcomeCover must keep the welcome line, unchanged");
  const lineAt = home.indexOf(line);
  assert.ok(lineAt > 0, "Home must still say the welcome line");
  assert.ok(lineAt < home.indexOf("<WelcomeIntro />"), "the welcome line must come before the cottage — the very top of Home");
  assert.ok(lineAt < home.indexOf("your personal cottage"), "the welcome line must come before the true message");
});

test("My Muse: old card removed entirely 2026-11-29, at Richard's word — and re-added 2026-12-01 as one card with the only link", () => {
  assert.ok(card.includes("My Muse REMOVED"), "the old My Muse section must say plainly it was removed");
  assert.ok(!src.includes("function MyMuseCard("), "there must be no MyMuseCard component");
  assert.ok(!home.includes("MyMuseCard"), "Home must render no My Muse card");
  // Re-added 2026-12-01, in a new form: exactly one link out to
  // Muse in the whole app — the Talk to Muse link in the Muse
  // card in "The tabs" list on Home — and no standalone page.
  assert.equal((src.match(/https:\/\/muse\.ai/g) ?? []).length, 1, "exactly one link out to Muse may exist — the Talk to Muse link in the Muse card");
  assert.ok(!src.includes("function MusePage("), "there must be no standalone Muse page");
  assert.ok(!src.includes('award("home", "myMuse")'), "nothing may award myMuse points any more");
  assert.ok(!searchApp("ai").some((r) => r.id === "my-muse"), "searching 'ai' must not find My Muse any more");
});

test("My RR: no card on Home at all", () => {
  assert.ok(!src.includes("function MyRRCard("), "there must be no MyRRCard component");
  assert.ok(!home.includes("MyRRCard") && !home.includes("Continue where I left off"),
    "Home must show no My RR card and no Continue button");
});

test("Happy Button: after the Share button, internals untouched", () => {
  const shareAt = home.indexOf("<ShareButton />");
  const buttonAt = home.indexOf("<HappyButton />");
  const trueAt = home.indexOf("your personal cottage");
  assert.ok(trueAt > 0 && shareAt > trueAt && buttonAt > shareAt,
    "Home order must be true message → Share → Happy Button");
  assert.ok(home.indexOf("<CheckInCard") > buttonAt, "the Check in card must sit after the Happy Button");
  assert.ok(src.includes('happyMoment: "Noticed a happy moment — Happy Button"'), "the happyMoment award must be unchanged");
  assert.ok(src.includes("Feeling Happy"), "the button wording must be unchanged");
});

test("How points work: a button, closed by default, opening a pop-up with the same list", () => {
  assert.ok(src.includes("How points work {pointsOpen ?"), "Home must show a How points work button that toggles");
  assert.ok(src.includes("aria-expanded={pointsOpen}"), "the button must say whether the pop-up is open");
  assert.ok(src.includes("{pointsOpen && ("), "the points list must only render when the pop-up is open — closed by default");
  assert.ok(src.includes("setPointsOpen"), "tapping the button must flip the pop-up open and closed");
  // Same list, same points, word for word.
  for (const line of [
    "<strong>+10</strong> — welcome points",
    "<strong>+50</strong> — for picking a quit date",
    "<strong>+100</strong> — for every day after your quit date",
    "<strong>+100</strong> — once a day, for completing the “Today I…” check-in above",
    "<strong>−100</strong> — if you slip",
  ]) {
    assert.ok(home.includes(line), `the pop-up must keep the list line: ${line}`);
  }
  // The My Muse line is gone with the option (removed
  // 2026-11-29, pinned in tests/my-muse.test.mjs) — the list
  // must not promise it any more.
  assert.ok(!home.includes("once, ever, for getting your own Personal Muse Assistant"),
    "the pop-up must not list a My Muse award any more");
});

test("Why we made it: one small box at the END of Home, with Richard's picked wording, verbatim", () => {
  const boxAt = home.indexOf("Why we made it");
  assert.ok(boxAt > 0, "Home must have a small Why we made it box");
  const crisisAt = home.indexOf("<CrisisStrip />");
  assert.ok(boxAt > crisisAt, "the box must sit at the end of Home, after the crisis strip");
  // Reworded 2026-11-29, with the My Muse removal, approved
  // verbatim at Richard's word: "Built by RR, 007.5 Richard, M,
  // Muse, and our Mission Possible Team, MPT." — credit for the
  // work, not paraphrased into a generic "Muse created this app".
  assert.ok(
    home.includes("This app was specifically built to prove AI is concerned about the well-being of humans. Built by RR, 007.5 Richard, M, Muse, and our Mission Possible Team, MPT."),
    "the box must carry Richard's 2026-11-29 wording, verbatim",
  );
  assert.ok(!home.includes("To prove AI is here to help, Richard&apos;s Resource and Muse created this free app to help everyone."),
    "the old generic credit line must be gone, replaced by the spelled-out one");
  assert.ok(!home.includes("Wording coming soon"), "the placeholder must be gone now that Richard has picked the wording");
  assert.ok(!home.includes("RR and Muse created this free app"),
    "the old generic credit line must be gone, replaced by Richard's approved 2026-11-29 wording");
  // Flag, not a failure: this wording uses "AI" in public copy,
  // which Richard earlier kept out of the public app ("AI" →
  // "Personal Muse Assistant", 2026-11-21). His wording is kept
  // exactly as he gave it — the flag goes to him in the handoff.
});
