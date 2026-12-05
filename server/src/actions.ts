// Server actions for the public Richard's Resource app.
// Ported verbatim in behaviour from the Muse-hosted app
// (server/src/actions.ts, 2026-11-10), with two changes only:
//  1. No Hatch SDK: plain functions taking a Postgres pool and a
//     deviceId, validated by the HTTP layer in server.ts.
//  2. Every query/upsert/dedupe is scoped by deviceId — an anonymous
//     UUID from the visitor's own browser. No visitor can see or
//     overwrite another visitor's data.
//
// Queries are parameterized raw SQL against the pool (real Neon
// Postgres in production, pg-mem in-memory Postgres locally — the
// exact same SQL and parameters in both). The table definitions live
// in schema.ts (drizzle-orm/pg-core) and drizzle/0001_public.sql.
// Drizzle's query builder was NOT used for execution: its
// node-postgres driver issues prepared queries with rowMode "array",
// which pg-mem (the local, no-account verification database) does
// not support — raw SQL keeps one verified code path for both.
import { z } from "zod";

export type PoolLike = {
  query: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
};
export type Db = PoolLike;

export const categoryEnum = z.enum(["alcohol", "smoking", "gambling", "drugs", "codependency"]);
export const pointTabEnum = z.enum(["home", "alcohol", "smoking", "gambling", "drugs", "codependency", "food", "screens", "wellbeing", "longevity", "peace"]);
export const pointActionEnum = z.enum(["welcome", "touch", "field", "quitDate", "daySuccess", "relapse", "pause", "plan", "log", "screening", "slotLesson", "phoneFree", "checkin", "screenOff", "dailyCheckin", "quietMoment", "happyMoment", "myMuse", "share", "ringToss", "balloonPop", "balloonBonus", "cpr"]);
export const dayString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const deviceIdSchema = z.string().uuid();

// Point values live on the server so the award is decided here, not by
// the client. Richard's system (2026-11-10): no maximum total, one
// running score across every tab — +10 for downloading the app
// (welcome), +1 per finger touch (batched via awardTouches), +5 per
// data field (batched via awardFields), +50 for picking a quit date,
// +100 for each successful day after it, and −100 for a relapse. Plus
// +10 on the Screens tab when the user says, on their own word,
// "I turned my screen off" — self-assessment, better than nothing;
// the server can't and doesn't try to verify a screen turning off.
// Daily check-in (Richard, 2026-11-11): +100 total, once per day,
// for completing "Today I... Exercised, Ate Well, Slept Well, Feel
// Better" on Home — not 100 per item. The ticks themselves are never
// saved or sent; only this one award event (tab home, today's day)
// is stored, so the server can enforce once-a-day.
// Peace of Mind (Richard, 2026-11-12): +10 for "I took a quiet moment"
// — meditation or prayer, self-claimed on the visitor's own word, like
// screenOff. The client guards once per visit (the button goes away
// after one tap); the server enforces once per local day per device,
// so a second claim the same day pays 0 and a new day can count again.
// Happy Button (Richard, 2026-11-18): +10 for "I'm feeling happy" —
// a happy moment noticed, self-claimed on the visitor's own word, like
// quietMoment. The server enforces up to 8 scored pushes per local day
// per device (80 max a day — one full thermometer); a 9th push the same
// day pays 0 but still fills the thermometer on the phone. The cap is
// count-based, not existence-based, because the client alone cannot
// count reliably: getState only returns the last 30 point events.
// My Muse REMOVED (Richard, 2026-11-29): "we please need to
// remove the Muse option on the app." It used to pay +100, ONCE
// per device, for getting your own Personal Muse Assistant.
// No new myMuse awards: awardPoints below returns 0 and
// inserts nothing for it. Points already earned stay earned —
// the myMuse value stays in pointActionEnum and POINT_VALUES,
// and the points_my_muse_uidx index stays, so historical rows
// keep their meaning and still render (the client keeps the
// myMuse label for the same reason).
// Check in (Richard, 2026-11-29): +50, up to 4 times a day
// (200 max a day from checking in), for tapping "Check in"
// at the top of the app — "Checking in is a huge part of recovery" and
// "Maybe a 4 limit": addicts need to know they can check in
// more than once a day. A 5th check-in that day still works
// and still counts — it just pays 0 more points that day.
// The cap is count-based, like happyMoment's 8-a-day cap, so
// it has no unique index (see the backstop comment below).
// This is NOT the Home "Today I…" daily check-in (+100, once
// a day, action dailyCheckin, for ticking what is true
// today): a different tap, a different award, so there is
// no double-pay for the same tap — a visitor may earn both
// in one day, once each way. Only this check-in tap pays.
// Share (Richard, 2026-11-28): +100, NO LIMIT, for sharing the app
// and helping someone else find it — every successful share pays
// 100, again and again. Richard's words: "The sender should
// plainly see that they get 100 points for helping others, no
// limit." Organic growth is priceless — one less person we had
// to pay for them to see it. So, deliberately, there is NO
// once-ever or daily check for "share" below, and NO unique
// index for it in schema.ts / drizzle/0001_public.sql: a second
// share pays 100 just like the first. The plain consequence:
// tapping Share repeatedly earns repeatedly — Richard said no
// limit, so that is what is built. The award is self-claimed
// on the visitor's own word, like welcome: the server can verify
// only that the share sheet completed (or the email app opened),
// not that anyone actually received or opened the share.
// The older action values stay only so historical rows keep their meaning.
export const POINT_VALUES: Record<z.infer<typeof pointActionEnum>, number> = {
  welcome: 10,
  touch: 1,
  field: 5,
  quitDate: 50,
  daySuccess: 100,
  relapse: -100,
  pause: 10,
  plan: 15,
  log: 10,
  screening: 20,
  slotLesson: 10,
  phoneFree: 5,
  checkin: 50,
  screenOff: 10,
  dailyCheckin: 100,
  quietMoment: 10,
  happyMoment: 10,
  myMuse: 0, // historical only — removed 2026-11-29: never awarded again; awardPoints refuses myMuse before any insert, so this is never paid. Kept so past rows keep their action name.
  share: 100,
  // Ring Toss (Richard, 2026-12-05): +100 per rescue in the Arcade
  // ring-toss game, and a flat +100 for finishing a mission /
  // getting to the next level — both through this one action,
  // capped at 8 scored awards a day, like the Happy Button
  // (800 max a day).
  ringToss: 100,
  // Balloon Pop (Richard, 2026-12-05): +10 per balloon popped
  // in the Arcade balloon-pop game, and a +50 bonus for
  // finishing a screen before the 20 seconds run out — two
  // actions, because the values differ, each with its own
  // daily cap, like Ring Toss's 8-a-day cap: 40 pops a day
  // (400 max) and 4 bonuses a day (200 max), 600 max a day
  // from Balloon Pop in all. The caps are per action, not a
  // total-points cap, so Ring Toss never blocks Balloon Pop
  // and neither blocks CPR later.
  balloonPop: 10,
  balloonBonus: 50,
  // CPR (Richard, 2026-12-05): +500 for finishing 30 seconds
  // of steady compressions in the Arcade CPR game — capped at
  // 2 scored wins a day (1,000 max), per action, so Ring Toss
  // and Balloon Pop never block CPR, and CPR never blocks them.
  cpr: 500,
};

const profileShape = z.object({
  category: categoryEnum,
  quitDate: z.string().nullable(),
  dailyCost: z.number().nullable(),
  dailyAmount: z.string().nullable(),
  planText: z.string().nullable(),
  supportName: z.string().nullable(),
  supportPhone: z.string().nullable(),
});

const logShape = z.object({
  id: z.number(),
  category: categoryEnum,
  kind: z.enum(["urge", "boundary", "note"]),
  trigger: z.string().nullable(),
  intensity: z.number().nullable(),
  note: z.string().nullable(),
  rodeItOut: z.boolean().nullable(),
  createdAt: z.string(),
});

const pointEventShape = z.object({
  id: z.number(),
  tab: pointTabEnum,
  action: pointActionEnum,
  points: z.number(),
  day: z.string().nullable(),
  createdAt: z.string(),
});

const dayMarkShape = z.object({
  tab: pointTabEnum,
  action: z.enum(["daySuccess", "relapse"]),
  day: z.string(),
});

export const stateResponse = z.object({
  profiles: z.array(profileShape),
  logs: z.array(logShape),
  pointsByTab: z.array(z.object({ tab: pointTabEnum, points: z.number() })),
  pointEvents: z.array(pointEventShape),
  welcomeAwarded: z.boolean(),
  dayMarks: z.array(dayMarkShape),
});

export const awardResponse = z.object({ ok: z.literal(true), points: z.number(), already: z.boolean() });

// Request schemas — validated in server.ts before any handler runs.
export const requestSchemas = {
  getState: z.object({}),
  awardPoints: z.object({
    tab: pointTabEnum,
    action: pointActionEnum,
    day: dayString.nullable().optional(),
  }),
  awardTouches: z.object({ tab: pointTabEnum, count: z.number().int().min(1).max(200) }),
  awardFields: z.object({ tab: pointTabEnum, count: z.number().int().min(1).max(20) }),
  saveProfile: z.object({
    category: categoryEnum,
    quitDate: z.string().nullable().optional(),
    dailyCost: z.number().min(0).max(100000).nullable().optional(),
    dailyAmount: z.string().max(120).nullable().optional(),
    planText: z.string().max(2000).nullable().optional(),
    supportName: z.string().max(120).nullable().optional(),
    supportPhone: z.string().max(40).nullable().optional(),
  }),
  addLog: z.object({
    category: categoryEnum,
    kind: z.enum(["urge", "boundary", "note"]).default("urge"),
    trigger: z.string().max(120).nullable().optional(),
    intensity: z.number().int().min(1).max(10).nullable().optional(),
    note: z.string().max(1000).nullable().optional(),
    rodeItOut: z.boolean().nullable().optional(),
  }),
  deleteLog: z.object({ id: z.number().int().positive() }),
} as const;

export type ActionName = keyof typeof requestSchemas;

const toIso = (d: unknown): string => {
  if (d instanceof Date) return d.toISOString();
  return new Date(String(d)).toISOString();
};

export async function getState(db: Db, deviceId: string): Promise<z.infer<typeof stateResponse>> {
  const prof = await db.query(
    `SELECT category, quit_date, daily_cost, daily_amount, plan_text, support_name, support_phone
     FROM profiles WHERE device_id = $1`, [deviceId]);
  const logs = await db.query(
    `SELECT id, category, kind, trigger, intensity, note, rode_it_out, created_at
     FROM logs WHERE device_id = $1 ORDER BY id DESC LIMIT 100`, [deviceId]);
  const allPoints = await db.query(
    `SELECT action FROM points WHERE device_id = $1`, [deviceId]);
  const totalsRows = await db.query(
    `SELECT tab, SUM(points)::int AS total FROM points WHERE device_id = $1 GROUP BY tab`, [deviceId]);
  const totalsByTab = new Map<string, number>();
  for (const r of totalsRows.rows) totalsByTab.set(String(r.tab), Number(r.total));
  const welcomeAwarded = allPoints.rows.some((r) => r.action === "welcome");
  const recent = await db.query(
    `SELECT id, tab, action, points, day, created_at FROM points
     WHERE device_id = $1 ORDER BY id DESC LIMIT 30`, [deviceId]);
  const marks = await db.query(
    `SELECT tab, action, day FROM points
     WHERE device_id = $1 AND action IN ('daySuccess','relapse') AND day IS NOT NULL
     ORDER BY id DESC LIMIT 800`, [deviceId]);
  return {
    profiles: prof.rows.map((r) => ({
      category: r.category as z.infer<typeof categoryEnum>,
      quitDate: (r.quit_date as string | null) ?? null,
      dailyCost: (r.daily_cost as number | null) ?? null,
      dailyAmount: (r.daily_amount as string | null) ?? null,
      planText: (r.plan_text as string | null) ?? null,
      supportName: (r.support_name as string | null) ?? null,
      supportPhone: (r.support_phone as string | null) ?? null,
    })),
    logs: logs.rows.map((r) => ({
      id: Number(r.id),
      category: r.category as z.infer<typeof categoryEnum>,
      kind: r.kind as "urge" | "boundary" | "note",
      trigger: (r.trigger as string | null) ?? null,
      intensity: (r.intensity as number | null) ?? null,
      note: (r.note as string | null) ?? null,
      rodeItOut: (r.rode_it_out as boolean | null) ?? null,
      createdAt: toIso(r.created_at),
    })),
    pointsByTab: [...totalsByTab.entries()].map(([tab, pts]) => ({
      tab: tab as z.infer<typeof pointTabEnum>,
      points: pts,
    })),
    pointEvents: recent.rows.map((r) => ({
      id: Number(r.id),
      tab: r.tab as z.infer<typeof pointTabEnum>,
      action: r.action as z.infer<typeof pointActionEnum>,
      points: Number(r.points),
      day: (r.day as string | null) ?? null,
      createdAt: toIso(r.created_at),
    })),
    welcomeAwarded,
    dayMarks: marks.rows.map((r) => ({
      tab: r.tab as z.infer<typeof pointTabEnum>,
      action: r.action as "daySuccess" | "relapse",
      day: String(r.day),
    })),
  };
}

async function exists(db: Db, sql: string, params: unknown[]): Promise<boolean> {
  const r = await db.query(sql, params);
  return r.rows.length > 0;
}

export async function awardPoints(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.awardPoints>,
): Promise<z.infer<typeof awardResponse>> {
  const value = POINT_VALUES[args.action];
  const day = args.day ?? null;
  if (args.action === "welcome") {
    if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND action = 'welcome' LIMIT 1`, [deviceId])) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "myMuse") {
    // Removed (Richard, 2026-11-29): the Muse option is gone,
    // so no new myMuse award — 0 points, nothing inserted, and
    // no error for a stale client still sending it. Points
    // already earned stay earned; historical rows are untouched.
    return { ok: true as const, points: 0, already: true };
  }
  if (args.action === "quitDate") {
    if (!day) throw new Error("awardPoints: quitDate requires the quit date as `day`");
    if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND tab = $2 AND action = 'quitDate' AND day = $3 LIMIT 1`, [deviceId, args.tab, day])) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "dailyCheckin") {
    if (!day) throw new Error("awardPoints: dailyCheckin requires the local day as `day`");
    if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND tab = $2 AND action = 'dailyCheckin' AND day = $3 LIMIT 1`, [deviceId, args.tab, day])) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "checkin") {
    if (!day) throw new Error("awardPoints: checkin requires the local day as `day`");
    // Up to 4 check-ins a day (Richard, 2026-11-29 — "Maybe a
    // 4 limit"): count today's rows on the server; a 5th
    // check-in the same day pays 0 and inserts nothing, like
    // the Happy Button's 8-a-day cap. Checking in itself still
    // works — only the points stop for the day.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'checkin' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 4) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "quietMoment") {
    if (!day) throw new Error("awardPoints: quietMoment requires the local day as `day`");
    if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND tab = $2 AND action = 'quietMoment' AND day = $3 LIMIT 1`, [deviceId, args.tab, day])) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "happyMoment") {
    if (!day) throw new Error("awardPoints: happyMoment requires the local day as `day`");
    // 8 scored pushes a day (Richard, 2026-11-18 — he voted 8, not 10:
    // 8 makes a more visible rise per push and 80 points a day is
    // still plenty). Count today's rows on the server; a 9th push
    // the same day pays 0 and inserts nothing.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'happyMoment' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 8) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "ringToss") {
    if (!day) throw new Error("awardPoints: ringToss requires the local day as `day`");
    // 8 scored awards a day (Richard, 2026-12-05 — the same cap
    // as the Happy Button, now 8 x 100 = 800 max a day): count
    // today's rows on the server; a 9th rescue or mission bonus
    // the same day pays 0 and inserts nothing, but the rescue
    // still counts in the game.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'ringToss' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 8) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "balloonPop") {
    if (!day) throw new Error("awardPoints: balloonPop requires the local day as `day`");
    // 40 scored pops a day (Richard, 2026-12-05 — 40 x 10 =
    // 400 max a day): count today's rows on the server; a 41st
    // pop the same day pays 0 and inserts nothing, but the
    // balloon still pops in the game.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'balloonPop' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 40) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "balloonBonus") {
    if (!day) throw new Error("awardPoints: balloonBonus requires the local day as `day`");
    // 4 scored screen bonuses a day (Richard, 2026-12-05 —
    // 4 x 50 = 200 max a day): count today's rows on the
    // server; a 5th finished screen the same day pays 0 and
    // inserts nothing, but the screen still counts in the game.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'balloonBonus' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 4) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "cpr") {
    if (!day) throw new Error("awardPoints: cpr requires the local day as `day`");
    // 2 scored wins a day (Richard, 2026-12-05 — 2 x 500 =
    // 1,000 max a day): count today's rows on the server; a 3rd
    // win the same day pays 0 and inserts nothing, but the win
    // still counts in the game.
    const counted = await db.query(
      `SELECT COUNT(*) AS n FROM points WHERE device_id = $1 AND tab = $2 AND action = 'cpr' AND day = $3`,
      [deviceId, args.tab, day]);
    if (Number(counted.rows[0]?.n ?? 0) >= 2) {
      return { ok: true as const, points: 0, already: true };
    }
  }
  if (args.action === "daySuccess" || args.action === "relapse") {
    if (!day) throw new Error("awardPoints: daySuccess/relapse require the local day as `day`");
    if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND tab = $2 AND action = $3 AND day = $4 LIMIT 1`, [deviceId, args.tab, args.action, day])) {
      return { ok: true as const, points: 0, already: true };
    }
    if (args.action === "daySuccess") {
      if (await exists(db, `SELECT 1 FROM points WHERE device_id = $1 AND tab = $2 AND action = 'relapse' AND day = $3 LIMIT 1`, [deviceId, args.tab, day])) {
        return { ok: true as const, points: 0, already: true };
      }
    }
  }
  // Atomic backstop for the once-a-day awards (001 security fix,
  // 2026-11-19): the exists() checks above are only a fast path —
  // two simultaneous calls can both pass them before either
  // inserts (check-then-insert is not atomic). The partial unique
  // indexes in drizzle/0001_public.sql (points_once_per_day_uidx
  // for quitDate/dailyCheckin/quietMoment/daySuccess/relapse, and
  // points_welcome_uidx for welcome, both once-ever with day NULL)
  // make the database itself reject the second insert with 23505,
  // and that loser is reported as already-paid instead of a 500.
  // points_my_muse_uidx stays in the schema for the same reason
  // even though no new myMuse award is made any more (removed
  // 2026-11-29): it guards the historical rows. The
  // The checkin 4-a-day cap is count-based in exactly the same
  // way as happyMoment, and for the same reason has no unique
  // index. The happyMoment 8-a-day cap is count-based, not unique — it has
  // no index to catch a race, and neither do the ringToss 8-a-day,
  // balloonPop 40-a-day, or balloonBonus 4-a-day caps, for the
  // same reason — so two calls in the same instant
  // could both see a count under 8; the overshoot is bounded by
  // the number of in-flight calls and pays a few points at most,
  // and a true fix would need an advisory lock or serializable
  // transaction, which the local pg-mem test database cannot run
  // — so it is documented here, not pretended away. "share" has
  // no index at all, on purpose (Richard, 2026-11-28, no limit):
  // every successful share inserts a new row and pays 100.
  try {
    await db.query(
      `INSERT INTO points (device_id, tab, action, points, day) VALUES ($1, $2, $3, $4, $5)`,
      [deviceId, args.tab, args.action, value, day]);
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: unknown }).code === "23505") {
      return { ok: true as const, points: 0, already: true };
    }
    throw err;
  }
  return { ok: true as const, points: value, already: false };
}

export async function awardTouches(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.awardTouches>,
): Promise<z.infer<typeof awardResponse>> {
  await db.query(
    `INSERT INTO points (device_id, tab, action, points, day) VALUES ($1, $2, 'touch', $3, NULL)`,
    [deviceId, args.tab, args.count]);
  return { ok: true as const, points: args.count, already: false };
}

export async function awardFields(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.awardFields>,
): Promise<z.infer<typeof awardResponse>> {
  const points = args.count * POINT_VALUES.field;
  await db.query(
    `INSERT INTO points (device_id, tab, action, points, day) VALUES ($1, $2, 'field', $3, NULL)`,
    [deviceId, args.tab, points]);
  return { ok: true as const, points, already: false };
}

export async function saveProfile(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.saveProfile>,
): Promise<{ ok: true }> {
  await db.query(
    `INSERT INTO profiles (device_id, category, quit_date, daily_cost, daily_amount, plan_text, support_name, support_phone, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
     ON CONFLICT (device_id, category) DO UPDATE SET
       quit_date = EXCLUDED.quit_date, daily_cost = EXCLUDED.daily_cost,
       daily_amount = EXCLUDED.daily_amount, plan_text = EXCLUDED.plan_text,
       support_name = EXCLUDED.support_name, support_phone = EXCLUDED.support_phone,
       updated_at = now()`,
    [deviceId, args.category, args.quitDate ?? null, args.dailyCost ?? null,
     args.dailyAmount ?? null, args.planText ?? null, args.supportName ?? null, args.supportPhone ?? null]);
  return { ok: true as const };
}

export async function addLog(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.addLog>,
): Promise<{ id: number }> {
  const result = await db.query(
    `INSERT INTO logs (device_id, category, kind, trigger, intensity, note, rode_it_out)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [deviceId, args.category, args.kind, args.trigger ?? null, args.intensity ?? null,
     args.note ?? null, args.rodeItOut ?? null]);
  const inserted = result.rows[0];
  if (!inserted) throw new Error("addLog: insert returned no rows");
  return { id: Number(inserted.id) };
}

export async function deleteLog(
  db: Db, deviceId: string, args: z.infer<typeof requestSchemas.deleteLog>,
): Promise<{ ok: true }> {
  // Scoped by deviceId: a visitor can only delete their own log entries.
  await db.query(`DELETE FROM logs WHERE device_id = $1 AND id = $2`, [deviceId, args.id]);
  return { ok: true as const };
}

export const handlers = { getState, awardPoints, awardTouches, awardFields, saveProfile, addLog, deleteLog } as const;
