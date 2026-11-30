// Kind check-ins REMOVED (Richard, 2026-11-30): "we want to
// please remove the kind check ins from RR" — keep the self
// Check in, +50 up to 4 times a day. The opt-in prompts
// went against the grain: how someone uses the app is
// private and personal, and the prompts could not reach
// someone who had stopped using it without personal data
// the app does not collect. This file pins the removal:
// no opt-in ask, no frequency choice, no due card, no
// browser notification anywhere in the app — and the self
// Check in still works, +50 up to 4 a day, server-enforced.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { searchApp } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const searchSrc = readFileSync(path.join(root, "client", "src", "search.ts"), "utf8");
const kindStub = readFileSync(path.join(root, "client", "src", "kind-checkins.ts"), "utf8");
const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");
// The CheckInCard — from its definition to the search
// section that follows it.
const cardStart = src.indexOf("function CheckInCard(");
const cardEnd = src.indexOf("/* ---------- search + My RR", cardStart);
const card = src.slice(cardStart, cardEnd === -1 ? cardStart + 8000 : cardEnd);

function allSourceFiles() {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p);
    }
  };
  walk(path.join(root, "client", "src"));
  walk(path.join(root, "server", "src"));
  return out;
}

test("the opt-in ask, the frequency choice and the due message are gone from the app", () => {
  for (const [name, text] of [["App.tsx", src], ["search.ts", searchSrc]]) {
    assert.ok(!text.includes("Kind check-ins"), `no "Kind check-ins" may remain in ${name}`);
    assert.ok(!text.includes("Would you like RR to check in"), `the opt-in ask must be gone from ${name}`);
    assert.ok(!text.includes("Haven't seen activity in your Life Garden"), `the due message must be gone from ${name}`);
    assert.ok(!text.includes("No, you can change this later"), `the opt-in No must be gone from ${name}`);
    assert.ok(!text.includes("openKindCheckins") && !text.includes("openKindCheckin"), `no kind check-ins opener may remain in ${name}`);
    assert.ok(!text.includes("KindCheckin"), `no KindCheckin identifier may remain in ${name}`);
  }
  assert.ok(!src.includes("How often?"), "the frequency picker must be gone");
  assert.ok(!src.includes("Weekly is the gentlest"), "the gentlest-weekly line must be gone");
  assert.ok(!src.includes("Kind check-ins appear here"), "the in-app return line must be gone");
  assert.ok(!src.includes("does not send notes when the app is closed"), "the closed-app note must be gone with the option");
  assert.ok(!searchSrc.includes("kind-checkins"), "search must have no kind-checkins entry");
  assert.ok(!searchApp("check in").some((r) => r.id === "kind-checkins"), "searching 'check in' must not find kind check-ins");
  assert.ok(!searchApp("kind").some((r) => r.id === "kind-checkins"), "searching 'kind' must not find kind check-ins");
  assert.ok(!searchApp("notifications").some((r) => r.id === "kind-checkins"), "searching 'notifications' must not find kind check-ins");
});

test("no browser notification code anywhere in the app", () => {
  for (const file of allSourceFiles()) {
    const text = readFileSync(file, "utf8");
    const rel = path.relative(root, file);
    assert.ok(!text.includes("Notification"), `${rel} must not contain browser-notification code`);
    assert.ok(!text.includes("requestPermission"), `${rel} must not ask for notification permission`);
    assert.ok(!text.includes("PushSubscription") && !text.includes("pushManager"), `${rel} must not contain push code`);
    assert.ok(!text.includes("serviceWorker"), `${rel} must not contain a service worker`);
  }
  assert.ok(!src.includes("KindCheckinPermission"), "no notification permission type may remain");
});

test("the old module is a stub that exports nothing and is imported by nothing", () => {
  assert.ok(kindStub.includes("REMOVED"), "the stub must say the option was removed");
  assert.ok(!kindStub.includes("export "), "the stub must export nothing");
  assert.ok(!kindStub.includes("Would you like RR to check in"), "the stub must not quote the old ask");
  assert.ok(!kindStub.includes("Haven't seen activity"), "the stub must not quote the old due message");
  assert.ok(!src.includes("kind-checkins"), "App.tsx must not import the old module");
  assert.ok(!searchSrc.includes("kind-checkins"), "search.ts must not import the old module");
});

test("the self Check in card stays: +50, up to 4 a day, after the Happy Button", () => {
  const home = src.slice(src.indexOf("function HomePage("));
  assert.ok(home.includes("<CheckInCard"), "Home must still have the Check in card");
  assert.ok(home.indexOf("<CheckInCard") > home.indexOf("<HappyButton />"), "the Check in card must sit after the Happy Button");
  assert.ok(home.indexOf("<CheckInCard") < home.indexOf("<WhatsNewBanner />"), "the Check in card must sit before the rest of Home");
  assert.ok(card.includes("Check in +50, up to 4 times a day"), "the card must say +50, up to 4 times a day");
  assert.ok(card.includes("check in as often as you need"), "the card must say checking in more than once a day is welcome");
  assert.ok(card.includes("Check in ${checkinsToday} of 4 today"), "after a check-in the card must say which of the 4 it was");
  assert.ok(card.includes("Checked in 4 of 4 today"), "after the 4th the card must say no more check-in points today, but checking in still counts");
  assert.ok(!card.includes("award("), "the card itself must not award points — only the Check in tap does, in App");
  assert.ok(src.includes("Check in +50, up to 4 times a day"), "How points work must list the same +50, up to 4 times a day");
  assert.ok(src.includes("After 4 in one day, checking in still works and still counts"), "How points work must say the 5th still works, just pays 0");
  assert.ok(!src.includes("Kind check-ins"), "How points work must not send anyone to Kind check-ins in search");
});

test("top nav: a 'Check in' button, last in the nav, still awards +50 up to 4 a day", () => {
  const nav = src.slice(src.indexOf('<nav aria-label="Sections"'), src.indexOf("</nav>"));
  assert.ok(nav.includes("Check in"), "the top nav must keep a Check in button");
  assert.ok(nav.includes('ariaLabel="Check in — +50 points, up to 4 times a day, open the Check in card"'), "the Check in button must say plainly what it pays");
  assert.ok(nav.indexOf("Check in") > nav.indexOf("Gazebo"), "Check in must sit after the Gazebo button, last in the nav");
  assert.ok(nav.includes("onClick={openCheckin}"), "the top button must call the Check in opener");
  assert.ok(src.includes('action: "checkin", day: localDay()'), "the Check in button must award checkin with today's day");
  assert.equal((src.match(/action: "checkin"/g) ?? []).length, 1, "checkin must be awarded from exactly one place — the Check in opener");
  assert.ok(actions.includes("checkin: 50"), "the server value for checkin must still be 50");
  assert.ok(actions.includes(">= 4"), "the server must still stop paying after 4 check-ins in one day");
  assert.ok(src.includes("openCheckin"), "App must have an openCheckin opener");
  assert.ok(src.includes("closeCheckin"), "Back must close the Check in card and return to that tab");
  assert.ok(src.includes("← Back to {returnLabel}"), "the card must offer Back to the tab you came from");
});

test("search still finds the check-ins that stay", () => {
  // The Home "Today I…" check-in (+100, once a day) is a
  // different tap from the +50 Check in — it must still be
  // findable, and it is now the first "check in" result.
  const results = searchApp("check in");
  assert.ok(results.some((r) => r.id === "daily-checkin"), "the Today I… check-in must still be findable");
  assert.ok(results.length > 0, "searching 'check in' must still find something");
});
