// Check in points (Richard, 2026-11-29): "Check is worth
// points 50" / "Maybe a 4 limit" — +50 per check-in, up to 4
// times a day (200 max a day from checking in). A 5th
// check-in that day still works, it just pays 0.
// This is NOT the Home "Today I…" daily check-in (+100, once
// a day, action dailyCheckin): a different tap, a different
// award, so there is no double-pay for the same tap.
// Live server check, same pattern as the share test: spawns
// the built server (dist-server/server.js) with no
// DATABASE_URL, so it uses the in-memory Postgres fallback —
// same queries as production, no account, no card, no network.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");

test("checkin is worth 50 in the server values, not the old 15", () => {
  assert.ok(actions.includes("checkin: 50"), "POINT_VALUES.checkin must be 50");
  assert.ok(!actions.includes("checkin: 15"), "the old 15 must be gone");
});

const PORT = 3463;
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

test("check-in pays +50 four times, then 0 — and a new day pays again", async () => {
  const device = randomUUID();
  const day = "2026-11-29";
  for (let n = 1; n <= 4; n++) {
    const res = await call(device, "awardPoints", { tab: "home", action: "checkin", day });
    assert.equal(res.points, 50, `check-in ${n} of 4 must pay 50`);
    assert.equal(res.already, false, `check-in ${n} of 4 must not be already`);
  }
  const fifth = await call(device, "awardPoints", { tab: "home", action: "checkin", day });
  assert.equal(fifth.points, 0, "a 5th check-in the same day must pay 0");
  assert.equal(fifth.already, true, "a 5th check-in the same day must be already");
  const sixth = await call(device, "awardPoints", { tab: "home", action: "checkin", day });
  assert.equal(sixth.points, 0, "a 6th check-in the same day must also pay 0");

  const state = await call(device, "getState", {});
  const mine = state.pointEvents.filter((e) => e.action === "checkin");
  assert.equal(mine.length, 4, "four paid check-ins must leave four checkin rows");
  assert.ok(mine.every((e) => e.points === 50), "every checkin row must be 50 points");
  const homeRow = state.pointsByTab.find((r) => r.tab === "home");
  assert.equal(homeRow.points, 200, "four check-ins must total 200 on Home for this device");

  // A new day pays again — the cap is per day, not once ever.
  const nextDay = await call(device, "awardPoints", { tab: "home", action: "checkin", day: "2026-11-30" });
  assert.equal(nextDay.points, 50, "the first check-in of a new day must pay 50 again");
  assert.equal(nextDay.already, false);

  // A different device has its own 4.
  const other = randomUUID();
  const otherFirst = await call(other, "awardPoints", { tab: "home", action: "checkin", day });
  assert.equal(otherFirst.points, 50);
  assert.equal(otherFirst.already, false);
});

test("check-in needs a day, and the Today I… check-in is still its own +100 once a day", async () => {
  const device = randomUUID();
  const r = await fetch(`${BASE}/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "awardPoints", deviceId: device, args: { tab: "home", action: "checkin" } }),
  });
  assert.equal(r.status, 500, "checkin without a day must fail, not silently pay");
  const daily = await call(device, "awardPoints", { tab: "home", action: "dailyCheckin", day: "2026-11-29" });
  assert.equal(daily.points, 100, "the Today I… check-in must still pay its own +100");
  const dailyAgain = await call(device, "awardPoints", { tab: "home", action: "dailyCheckin", day: "2026-11-29" });
  assert.equal(dailyAgain.points, 0, "the Today I… check-in must still pay only once a day");
  // And earning the +100 does not use up the +50 check-ins.
  const check = await call(device, "awardPoints", { tab: "home", action: "checkin", day: "2026-11-29" });
  assert.equal(check.points, 50, "the +100 daily check-in must not eat a +50 check-in — different taps, different awards");
});
