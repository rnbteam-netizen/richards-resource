// Kind check-in notifications (Richard, 2026-11-29):
//   "Would you like RR to check in with you from time to
//   time? Yes, How often? No, you can change this later."
//   "RR here — Checking in. Haven't seen activity in your
//   Life Garden for a while. How are things going?"
//   "Not naggy, like me? LoL" — kind, gentle, once in a
//   while, opt-in, off by default. Source-level tests, plus
//   the pure helpers in kind-checkins.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  KIND_CHECKIN_ASK,
  KIND_CHECKIN_NO_LABEL,
  KIND_CHECKIN_MESSAGE,
  KIND_CHECKIN_FREQUENCIES,
  KIND_CHECKIN_DEFAULT_FREQUENCY,
  kindCheckinFrequencyDays,
  kindCheckinFrequencyLabel,
  defaultKindCheckinSettings,
  parseKindCheckinSettings,
  isKindCheckinDue,
} from "../client/src/kind-checkins.ts";
import { searchApp } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const kind = readFileSync(path.join(root, "client", "src", "kind-checkins.ts"), "utf8");
// The KindCheckins card — from its comment to the search
// section that follows it.
const cardStart = src.indexOf("function KindCheckins(");
const cardEnd = src.indexOf("/* ---------- search + My RR", cardStart);
const card = src.slice(cardStart, cardEnd === -1 ? cardStart + 12000 : cardEnd);

test("the opt-in ask uses Richard's wording, verbatim", () => {
  assert.equal(
    KIND_CHECKIN_ASK,
    "Would you like RR to check in with you from time to time?",
    "the ask must be Richard's words",
  );
  assert.equal(
    KIND_CHECKIN_NO_LABEL,
    "No, you can change this later.",
    "the No must say it can be changed later",
  );
  assert.ok(kind.includes(KIND_CHECKIN_ASK), "the ask wording must live in kind-checkins.ts");
  assert.ok(src.includes("{KIND_CHECKIN_ASK}"), "Home must show the ask");
  assert.ok(src.includes("{KIND_CHECKIN_NO_LABEL}"), "Home must show the No that can be changed later");
  assert.ok(src.includes('"Yes"') || src.includes(">Yes<"), "the ask must have a Yes button");
});

test("the double negative is gone — Yes plainly means yes (Richard, 2026-11-29)", () => {
  // "Would you mind …?" was a double negative: Yes meant "No, I
  // don't mind", No meant "Yes, I mind". The plain positive ask
  // means what it says: Yes = yes, please check in; No = no.
  for (const [name, text] of [["kind-checkins.ts", kind], ["App.tsx", src]]) {
    assert.ok(!text.includes("Would you mind"), `the old double-negative ask must be gone from ${name}`);
  }
  assert.ok(!kind.includes("Would you mind"), "the old ask must be gone from kind-checkins.ts");
  assert.ok(KIND_CHECKIN_ASK.startsWith("Would you like"), "the ask must be a plain positive question");
  assert.ok(card.includes("setShowFrequency(true)"), "Yes must open How often?");
  assert.ok(card.includes("chooseFrequency"), "picking a frequency must turn check-ins on");
  assert.ok(card.includes("enabled: true"), "Yes, then a frequency, must turn check-ins on");
});

test("the check-in message uses Richard's wording, in your Life Garden", () => {
  assert.equal(
    KIND_CHECKIN_MESSAGE,
    "RR here — Checking in. Haven't seen activity in your Life Garden for a while. How are things going?",
    "the check-in must be Richard's words",
  );
  assert.ok(!KIND_CHECKIN_MESSAGE.includes("on your in"), "the grammar slip must not survive");
  assert.ok(src.includes("KIND_CHECKIN_MESSAGE"), "Home must show the check-in message");
});

test("Yes leads to How often — Daily, Every few days, Weekly — Weekly is the default and gentlest", () => {
  assert.deepEqual(
    KIND_CHECKIN_FREQUENCIES.map((f) => f.label),
    ["Daily", "Every few days", "Weekly"],
    "the frequency picker must offer Daily, Every few days, Weekly",
  );
  assert.equal(KIND_CHECKIN_DEFAULT_FREQUENCY, "weekly", "Weekly must be the default — the least naggy");
  assert.equal(kindCheckinFrequencyDays("daily"), 1);
  assert.equal(kindCheckinFrequencyDays("few-days"), 3);
  assert.equal(kindCheckinFrequencyDays("weekly"), 7);
  assert.equal(kindCheckinFrequencyLabel("weekly"), "Weekly");
  assert.ok(src.includes("How often?"), "Yes must lead to How often?");
  assert.ok(src.includes("Weekly is the gentlest"), "Weekly must be named the gentlest");
  assert.ok(src.includes("chooseFrequency(f.id)"), "tapping a frequency must save it");
});

test("off by default, No is a real no, and the choice can be changed later", () => {
  const fresh = defaultKindCheckinSettings();
  assert.equal(fresh.asked, false, "check-ins must be off by default — never asked, never on");
  assert.equal(fresh.enabled, false, "check-ins must be off by default");
  assert.equal(fresh.frequency, "weekly");
  assert.ok(card.includes("Kind check-ins: {settings.enabled"), "the card must show the current on/off state");
  assert.ok(card.includes("Change"), "there must be a visible Change to turn it off or change how often");
  assert.ok(card.includes("setChanging(true)"), "Change must reopen the ask");
  assert.ok(card.includes("chooseNo"), "No must be a real handler, not a trick");
  assert.ok(card.includes("enabled: false"), "No must turn check-ins off");
  // A No, or a garbled saved value, must never turn check-ins on.
  assert.equal(parseKindCheckinSettings({ asked: true, enabled: false }).enabled, false);
  assert.equal(parseKindCheckinSettings(null).enabled, false);
  assert.equal(parseKindCheckinSettings({ enabled: "yes" }).enabled, false);
  assert.equal(parseKindCheckinSettings({ frequency: "hourly" }).frequency, "weekly");
});

test("a check-in is due only after a whole quiet interval, and only once per interval", () => {
  const on = { asked: true, enabled: true, frequency: "weekly", enabledAt: "2026-11-20T10:00:00.000Z", lastShownAt: null };
  const now = new Date("2026-11-29T10:00:00.000Z");
  assert.equal(isKindCheckinDue(on, "2026-11-28", now), false, "a garden visit yesterday is not quiet for a week");
  assert.equal(isKindCheckinDue(on, "2026-11-22", now), true, "a garden quiet for a week is due");
  assert.equal(isKindCheckinDue(on, "2026-11-23", now), false, "six quiet days is not a week yet");
  assert.equal(isKindCheckinDue({ ...on, lastShownAt: "2026-11-25T10:00:00.000Z" }, "2026-11-21", now), false, "RR must not check in twice in one interval");
  assert.equal(isKindCheckinDue({ ...on, lastShownAt: "2026-11-21T10:00:00.000Z" }, "2026-11-21", now), true, "after a whole interval, RR may check in again");
  assert.equal(isKindCheckinDue({ ...on, enabled: false }, "2026-11-01", now), false, "off means never due");
  assert.equal(isKindCheckinDue({ ...on, frequency: "daily" }, "2026-11-28", now), true, "Daily is due after one quiet day");
  assert.equal(isKindCheckinDue({ ...on, frequency: "few-days" }, "2026-11-27", now), false, "Every few days needs three quiet days");
  assert.equal(isKindCheckinDue({ ...on, frequency: "few-days" }, "2026-11-26", now), true);
});

test("tapping the check-in opens My Life Garden Pathway, Not now dismisses it", () => {
  assert.ok(card.includes("Open My Life Garden Pathway"), "the check-in must open the garden");
  assert.ok(card.includes("onOpenGarden()"), "tapping it must call the garden opener");
  assert.ok(card.includes("Not now"), "the check-in must have a Not now");
  assert.ok(card.includes("setShowCheckin(false)"), "Not now must dismiss the check-in");
});

test("no server, no personal data, no push subscription in the notification path", () => {
  assert.ok(!kind.includes("fetch("), "kind check-ins must never fetch — nothing is sent to the server");
  assert.ok(!kind.includes("PushSubscription") && !kind.includes("pushManager"), "there must be no push subscription — that would store a personal endpoint on a server");
  assert.ok(!kind.includes("serviceWorker"), "there must be no service worker claiming closed-browser push");
  assert.ok(kind.includes("localStorage"), "the choice must live in this browser's localStorage only");
  assert.ok(kind.includes("no push server"), "the code must say plainly there is no push server");
  assert.ok(!kind.includes("email") || kind.includes("no email"), "no email must be collected for check-ins");
  assert.ok(src.includes("Kind check-ins appear here, in the app, when you come back"), "Home must say plainly the check-in appears in the app on return");
  assert.ok(src.includes("does not send notes when the app is closed"), "Home must not claim closed-browser notes");
});

test("browser permission is asked only after Yes, never before", () => {
  assert.ok(card.includes("requestKindCheckinPermission()"), "permission must be requested after Yes");
  assert.ok(card.includes("Permission is asked only after Yes"), "the code must say permission is asked only after Yes");
  // The request lives in the Yes / frequency handler, not in the
  // mount effect that shows the due check-in.
  const mount = card.slice(card.indexOf("useEffect(() => {"), card.indexOf("const markShown"));
  assert.ok(!mount.includes("requestKindCheckinPermission"), "the mount effect must never ask for permission");
  assert.ok(kind.includes("Call this ONLY"), "the helper must guard when permission may be asked");
});

test("the card sits on Home after the Happy Button, never blocking help or gating Terms", () => {
  const home = src.slice(src.indexOf("function HomePage("));
  assert.ok(home.indexOf("<HappyButton />") !== -1, "Home must have the Happy Button");
  assert.ok(home.indexOf("<KindCheckins") > home.indexOf("<HappyButton />"), "the card must sit after the Happy Button");
  assert.ok(home.indexOf("<KindCheckins") < home.indexOf("<WhatsNewBanner />"), "the card must sit before the rest of Home, in the Share / Happy Button area");
});

test("search: 'check in', 'check-in', 'kind', 'notifications' find Kind check-ins first", () => {
  for (const q of ["check in", "check-in", "Check In", "kind", "notifications", "kind check-ins"]) {
    const results = searchApp(q);
    assert.ok(results.length > 0, `searching "${q}" must find something`);
    assert.equal(results[0].id, "kind-checkins", `searching "${q}" must find Kind check-ins first, not "${results[0]?.id}"`);
    assert.equal(results[0].openKindCheckins, true, `the first result for "${q}" must open kind check-ins`);
    assert.equal(results[0].tab, "home", "the entry must stay on Home, like the other non-tab results");
  }
  // The DailyCheckin form ("Check in for today") is a different
  // thing — it must not outrank Kind check-ins for "check in".
  const checkIn = searchApp("check in");
  assert.ok(checkIn.some((r) => r.id === "daily-checkin"), "the Today I… check-in must still be findable too");
  assert.ok(checkIn.findIndex((r) => r.id === "kind-checkins") < checkIn.findIndex((r) => r.id === "daily-checkin"),
    "Kind check-ins must come before the Today I… check-in for 'check in'");
});

test("search result opens the same kind check-ins card, and back returns to the tab you came from", () => {
  assert.ok(src.includes("onOpenKindCheckins"), "SearchBox must take an onOpenKindCheckins handler");
  assert.ok(src.includes("r.openKindCheckins && onOpenKindCheckins"), "tapping the search result must call it");
  assert.ok(src.includes('"Check in →"'), "the search result must be labelled Check in");
  assert.ok(src.includes("openKindCheckins"), "App must have an openKindCheckins opener");
  assert.ok(src.includes("setKindCheckinReturnTab(tab)"), "opening kind check-ins must remember the tab you came from");
  assert.ok(src.includes("← Back to {returnLabel}"), "the card must offer Back to the tab you came from");
  assert.ok(src.includes("closeKindCheckins"), "Back must close kind check-ins and return to that tab");
});

test("top nav: a 'Check in' button, last in the nav, same size as the Gazebo button, not a tab", () => {
  const nav = src.slice(src.indexOf('<nav aria-label="Sections"'), src.indexOf("</nav>"));
  assert.ok(nav.includes("Check in"), "the top nav must have a Check in button");
  assert.ok(nav.includes('ariaLabel="Check in — +50 points, up to 4 times a day, open kind check-ins"'), "the Check in button must say plainly what it pays");
  assert.ok(nav.indexOf("Check in") > nav.indexOf("Gazebo"), "Check in must sit after the Gazebo button, last in the nav");
  assert.ok(nav.includes("onClick={openKindCheckins}"), "the top button must call the same opener as search");
  // Same NavTabButton, same size/style as the Gazebo button — and
  // it must not be a tab: no TABS entry, no tab id.
  const navButtons = [...nav.matchAll(/<NavTabButton/g)].length;
  assert.ok(navButtons >= 3, "the nav must keep its NavTabButton buttons, Check in among them");
  assert.ok(nav.indexOf("Check in") > nav.indexOf("TABS.filter"), "the Check in button must sit after the looped tabs, hand-written like the Gazebo button, not inside the tab loop");
});

test("the card says plainly: Check in +50, up to 4 times a day, and how many are left today", () => {
  assert.ok(card.includes("Check in +50, up to 4 times a day"), "the card must say +50, up to 4 times a day");
  assert.ok(card.includes("check in as often as you need"), "the card must say checking in more than once a day is welcome");
  assert.ok(card.includes("Check in ${checkinsToday} of 4 today"), "after a check-in the card must say which of the 4 it was");
  assert.ok(card.includes("Checked in 4 of 4 today"), "after the 4th the card must say no more check-in points today, but checking in still counts");
  assert.ok(src.includes("Check in +50, up to 4 times a day"), "How points work must list the same +50, up to 4 times a day");
  assert.ok(src.includes("After 4 in one day, checking in still works and still counts"), "How points work must say the 5th still works, just pays 0");
  assert.ok(!card.includes("no limit"), "the card must not claim no limit — the limit is 4 a day");
});

test("checking in pays +50, up to 4 a day — server-enforced, counted like the Happy Button", () => {
  const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");
  assert.ok(actions.includes("checkin: 50"), "the server value for checkin must be 50, not the old 15");
  assert.ok(actions.includes("action = 'checkin'"), "the server must guard checkin by counting today's rows");
  assert.ok(actions.includes(">= 4"), "the server must stop paying after 4 check-ins in one day");
  assert.ok(actions.includes("checkin requires the local day"), "checkin must require the local day, like dailyCheckin");
  assert.ok(src.includes('action: "checkin", day: localDay()'), "the Check in button must award checkin with today's day");
  assert.equal((src.match(/action: "checkin"/g) ?? []).length, 1, "checkin must be awarded from exactly one place — the Check in opener");
  assert.ok(src.includes("openKindCheckins"), "that one place must be the shared Check in opener used by the top button and search");
  // No double-pay for the same tap: the Today I… form is a
  // different action (+100, dailyCheckin, once a day) and the
  // Check in button is checkin (+50, up to 4 a day). Turning
  // notifications on or off pays nothing.
  assert.ok(!card.includes('award('), "the card itself must not award points — only the Check in tap does, in App");
  assert.ok(actions.includes("dailyCheckin: 100"), "the Today I… check-in must still pay its own +100, once a day");
});
