// My Muse REMOVED (Richard, 2026-11-29): "we please need to
// remove the Muse option on the app." — then RE-ADDED, in a new
// form (Richard, 2026-12-01): a Muse button with the other top
// selection options, and one Muse card that resides with the
// other cards in the "The tabs" list on Home — not a standalone
// page, and not a tab. The old option is still gone: no "My Muse"
// card on Home, no "Would you like to chat with Muse?", no "Yes,
// chat with Muse" / "Maybe later", no "Talk to My Muse", no
// +100 once-ever My Muse points. The new card holds Richard's
// brief explanation, verbatim, and the one link out to Muse,
// labelled "Talk to Muse". No points for tapping it, no data
// sharing: a fresh Muse knows nothing about the visitor or the
// app. The server now pays 0 for myMuse and inserts nothing,
// while points already earned stay earned — the myMuse value,
// its label and its unique index stay so historical rows keep
// their meaning and still read well. The end-of-Home credit line
// stays: "To prove AI is here to help, Richard's Resource and
// Muse created this free app to help everyone." — credit for the
// work, not an option to chat with a random Muse.
//
// Spawns the built server (dist-server/server.js) with no
// DATABASE_URL, so it uses the in-memory Postgres fallback —
// same queries as production, no account, no card, no network.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import * as myMuseModule from "../client/src/my-muse.ts";
import { searchApp } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const searchSrc = readFileSync(path.join(root, "client", "src", "search.ts"), "utf8");
const museSrc = readFileSync(path.join(root, "client", "src", "my-muse.ts"), "utf8");
const home = src.slice(src.indexOf("function HomePage("), src.indexOf("function ResourcesPage("));

test("Old My Muse is still gone from Home; the new Muse card (2026-12-01) is the only way out to Muse", () => {
  assert.ok(!src.includes("function MyMuseCard("), "there must be no MyMuseCard component");
  assert.ok(!home.includes("MyMuseCard"), "Home must render no My Muse card");
  assert.ok(!home.includes("My Muse"), "Home must say My Muse nowhere — not even in a comment");
  assert.ok(!home.includes("Would you like to chat with Muse?"), "Home must not ask Would you like to chat with Muse?");
  assert.ok(!home.includes("Talk to My Muse"), "Home must offer no Talk to My Muse");
  assert.ok(!home.includes("Yes, chat with Muse"), "Home must offer no Yes, chat with Muse");
  assert.ok(!home.includes("Maybe later"), "Home must offer no Maybe later for Muse");
  assert.ok(!home.includes("Personal Muse Assistant"), "Home must promise no Personal Muse Assistant");
  // The new Muse card (Richard, 2026-12-01) holds the only link
  // out to Muse in the whole app: exactly one muse.ai link, in
  // that card, labelled "Talk to Muse" — and no standalone page.
  assert.equal((src.match(/https:\/\/muse\.ai/g) ?? []).length, 1, "exactly one link out to Muse may exist — the Talk to Muse link in the Muse card");
  assert.ok(src.includes("Talk to Muse"), "the Muse card must offer Talk to Muse");
  assert.ok(!src.includes("function MusePage("), "there must be no standalone Muse page — the box resides with the other cards");
  // The card resides with the others in "The tabs" list on Home:
  // after the section heading, and it carries Richard's
  // explanation, verbatim.
  const tabsAt = home.indexOf('Section title="The tabs"');
  const museAt = home.indexOf('id="muse"');
  assert.ok(tabsAt > 0 && museAt > tabsAt, "the Muse card must sit inside the The tabs list on Home");
  assert.ok(home.includes("Hi, this is where you'll find a link to Muse. Muse is a personal AI assistant and has no knowledge of you or this app. You may find it helpful. It is also no substitute for professional medical advice."),
    "the Muse card must carry Richard's explanation, verbatim");
  // The top "Muse" button is a real top button, like Gazebo and
  // Check in — same NavTabButton shape, not a tab.
  assert.ok(src.includes('ariaLabel="Muse — find the link to Muse"'), "the top Muse button must exist with its aria label");
  assert.ok(!src.includes('award("home", "myMuse")'), "nothing may award myMuse points any more");
  assert.ok(!searchSrc.includes("my-muse") && !searchSrc.includes("myMuse"),
    "search must not index the old My Muse any more");
  assert.ok(!searchApp("muse").some((r) => r.id === "my-muse"), "searching 'muse' must not find the old My Muse");
  assert.ok(!searchApp("ai").some((r) => r.id === "my-muse"), "searching 'ai' must not find the old My Muse");
  assert.ok(!searchApp("personal assistant").some((r) => r.id === "my-muse"),
    "searching 'personal assistant' must not find the old My Muse");
  // The new entry is what those searches find instead.
  assert.equal(searchApp("muse")[0]?.id, "muse", "searching 'muse' must rank the new Muse card first");
  assert.ok(searchApp("ai").some((r) => r.id === "muse"), "searching 'ai' must find the new Muse card");
  assert.equal(searchApp("personal assistant")[0]?.id, "muse", "searching 'personal assistant' must find the new Muse card");
  assert.ok(searchApp("muse")[0]?.openMuse, "the Muse result must carry the openMuse flag");
  // The module itself is a removal note now: it exports nothing.
  assert.deepEqual(Object.keys(myMuseModule), [], "my-muse.ts must export nothing any more");
  assert.ok(!museSrc.includes("muse.ai"), "my-muse.ts must hold no link out to Muse");
});

test("My Muse points: no new award, historical rows keep their meaning", () => {
  // The label stays so past events still read well — a device
  // that earned the 100 before the removal still sees it named.
  assert.ok(src.includes('myMuse: "Got your own Muse — your personal self-help assistant"'),
    "POINT_ACTION_LABEL must keep the myMuse label for historical events");
  // How points work must not promise the award any more.
  assert.ok(!home.includes("once, ever, for getting your own Personal Muse Assistant"),
    "How points work must not list a My Muse award");
  const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");
  const schema = readFileSync(path.join(root, "server", "src", "schema.ts"), "utf8");
  const sql = readFileSync(path.join(root, "drizzle", "0001_public.sql"), "utf8");
  const api = readFileSync(path.join(root, "client", "src", "api.ts"), "utf8");
  assert.ok(actions.includes('args.action === "myMuse"'), "the server must still recognise myMuse — and refuse it, not crash on it");
  assert.ok(!actions.includes("myMuse: 100"), "POINT_VALUES must not price a new myMuse award");
  assert.ok(schema.includes('"myMuse"'), "server pointActions must keep myMuse so historical rows still validate");
  assert.ok(schema.includes("points_my_muse_uidx"), "schema must keep the myMuse unique index for historical rows");
  assert.ok(sql.includes("'myMuse'"), "migration must keep myMuse in the action CHECK so historical rows stay valid");
  assert.ok(api.includes('"myMuse"'), "client PointAction must keep myMuse so historical events still type-check and render");
});

test("Credit line stays on Home, reworded 2026-11-29 at Richard's word, and the rest of Home is untouched", () => {
  // Richard, 2026-11-29, with the My Muse removal, approved
  // verbatim: "This app was specifically built to prove AI is
  // concerned about the well-being of humans. Built by RR,
  // 007.5 Richard, M, Muse, and our Mission Possible Team, MPT."
  // Credit for the work, not paraphrased into a generic "Muse
  // created this app".
  assert.ok(home.includes("This app was specifically built to prove AI is concerned about the well-being of humans. Built by RR, 007.5 Richard, M, Muse, and our Mission Possible Team, MPT."),
    "the Why we made it credit line must carry Richard's 2026-11-29 wording, verbatim");
  assert.ok(!home.includes("To prove AI is here to help, Richard&apos;s Resource and Muse created this free app to help everyone."),
    "the old generic credit line must be gone, replaced by the spelled-out one");
  assert.ok(home.includes("We are so Happy you are here"), "the welcome line must still be on Home");
  const trueAt = home.indexOf("your personal cottage");
  const shareAt = home.indexOf("<ShareButton />");
  const happyAt = home.indexOf("<HappyButton />");
  assert.ok(trueAt > 0 && shareAt > trueAt && happyAt > shareAt,
    "Home order must still be true message → Share → Happy Button");
  assert.ok(home.includes("<ShareButton />"), "the Share button must still be on Home");
  assert.ok(home.includes("<HappyButton />"), "the Happy Button must still be on Home");
});

const PORT = 3461;
const BASE = `http://127.0.0.1:${PORT}`;
let proc;

async function waitForHealth() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("server did not become healthy");
}

async function call(deviceId, action, args = {}) {
  const r = await fetch(`${BASE}/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, deviceId, args }),
  });
  const body = await r.json();
  assert.equal(r.status, 200, `${action} -> ${r.status}: ${JSON.stringify(body)}`);
  return body;
}

before(async () => {
  proc = spawn(process.execPath, ["dist-server/server.js"], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT) },
    stdio: "pipe",
  });
  await waitForHealth();
});

after(() => { proc?.kill(); });

test("myMuse pays 0 and inserts nothing now, and the shared endpoint still pays other awards", async () => {
  const a = randomUUID();
  const today = new Date().toISOString().slice(0, 10);

  // A fresh device gets nothing for myMuse — not 100, not an error.
  const first = await call(a, "awardPoints", { tab: "home", action: "myMuse" });
  assert.equal(first.points, 0, "a myMuse award must pay 0 now");
  assert.equal(first.already, true, "a myMuse award must report already, with no insert");

  const second = await call(a, "awardPoints", { tab: "home", action: "myMuse" });
  assert.equal(second.points, 0, "a second myMuse call must still pay 0");

  // No myMuse row was inserted for this device.
  const state = await call(a, "getState", {});
  assert.equal(state.pointEvents.filter((e) => e.action === "myMuse").length, 0,
    "no myMuse row may be inserted any more");
  assert.equal(state.pointsByTab.find((r) => r.tab === "home")?.points ?? 0, 0,
    "Home must have 0 points from the refused myMuse awards");

  // The shared endpoint is untouched for everything else.
  const shared = await call(a, "awardPoints", { tab: "home", action: "share" });
  assert.equal(shared.points, 100, "a share must still pay 100 through the same endpoint");
  assert.equal(shared.already, false);
  const happy = await call(a, "awardPoints", { tab: "home", action: "happyMoment", day: today });
  assert.equal(happy.points, 10, "a Happy Button push must still pay 10");
  const after = await call(a, "getState", {});
  assert.equal(after.pointsByTab.find((r) => r.tab === "home").points, 110,
    "Home must total the share + happyMoment, with no myMuse in it");
});
