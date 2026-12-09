import { bigserial, boolean, doublePrecision, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const categories = ["alcohol", "smoking", "gambling", "drugs", "codependency"] as const;

export const pointTabs = ["home", "alcohol", "smoking", "gambling", "drugs", "codependency", "food", "screens", "wellbeing", "longevity", "peace"] as const;

export const pointActions = ["welcome", "touch", "field", "quitDate", "daySuccess", "relapse", "pause", "plan", "log", "screening", "slotLesson", "phoneFree", "checkin", "screenOff", "dailyCheckin", "quietMoment", "happyMoment", "myMuse", "share", "ringToss", "balloonPop", "balloonBonus", "cpr"] as const;

// deviceId: an anonymous UUID generated in the visitor's own browser on
// first visit and stored in that browser's localStorage only. It is NOT
// an account, name, or email. Every row is scoped by it, so no visitor
// can ever see or overwrite another visitor's plans, logs, or points.
// "We don't share your data. This is your personal journey."

export const profiles = pgTable("profiles", {
  deviceId: text("device_id").notNull(),
  category: text("category", { enum: categories }).notNull(),
  quitDate: text("quit_date"),
  dailyCost: doublePrecision("daily_cost"),
  dailyAmount: text("daily_amount"),
  planText: text("plan_text"),
  supportName: text("support_name"),
  supportPhone: text("support_phone"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.deviceId, t.category] })]);

export const logs = pgTable("logs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  deviceId: text("device_id").notNull(),
  category: text("category", { enum: categories }).notNull(),
  kind: text("kind", { enum: ["urge", "boundary", "note"] }).notNull().default("urge"),
  trigger: text("trigger"),
  intensity: integer("intensity"),
  note: text("note"),
  rodeItOut: boolean("rode_it_out"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("logs_device_category_idx").on(t.deviceId, t.category, t.id)]);

// Points follow Richard's system (2026-11-10 revision): no maximum, one
// running total across every tab. +10 welcome, +1 per finger touch,
// +5 per data field, +50 for picking a quit date, +100 for each
// successful day after it, −100 for a relapse, +10 screenOff (Screens
// tab, self-reported "I turned my screen off"), +100 dailyCheckin
// (Home "Today I..." check-in, once per day, 2026-11-11), +50 checkin
// (top "Check in", 2026-11-29): up to 4
// times a day, 200 max a day — count-based like happyMoment, so
// deliberately no unique index for it below. +10 quietMoment
// (Peace of Mind "I took a quiet moment", self-claimed, once per day,
// 2026-11-12). +100 myMuse (Home "My Muse", 2026-11-21): once ever
// per device, for getting your own Personal Muse Assistant.
// REMOVED 2026-11-29 (Richard): no new myMuse awards —
// awardPoints pays 0 and inserts nothing — but the value, the
// unique index and historical rows stay, so points already
// earned stay earned. +100 share (Home "Share", 2026-11-28): NO LIMIT, every
// successful share pays 100 again — Richard's word, "no limit".
// Deliberately no unique index for share below: a second share
// must insert, not be rejected. +10 happyMoment (Home "Happy Button", 2026-11-18):
// noticing "I'm feeling happy", self-claimed, up to 8 scored pushes
// per local day (80 max a day) — a full thermometer's worth. Older action names
// stay in the enum so historical events keep rendering. `day` carries
// the client's local calendar day (YYYY-MM-DD) for quit-date and daily
// marks so a quit date or a day can only be awarded once — per device.
export const points = pgTable("points", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  deviceId: text("device_id").notNull(),
  tab: text("tab", { enum: pointTabs }).notNull(),
  action: text("action", { enum: pointActions }).notNull(),
  points: integer("points").notNull(),
  day: text("day"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Atomic once-a-day awards (001 security fix, 2026-11-19):
  // mirrors the three partial unique indexes in
  // drizzle/0001_public.sql, which is the authoritative schema
  // the server actually migrates with. Partial on purpose:
  // happyMoment repeats up to 8 times a day and touch/field
  // repeat with day NULL, so a whole-table unique index would
  // break them; welcome's and myMuse's day is NULL, so each
  // needs its own index. ringToss (Arcade Ring Toss, 2026-12-05):
  // +100 per rescue and a flat +100 for finishing a mission /
  // getting to the next level, up to 8 scored awards a day
  // (800 max a day), like happyMoment. balloonPop / balloonBonus
  // (Arcade Balloon Pop, 2026-12-05): +10 per balloon popped,
  // up to 40 scored pops a day (400 max), and +50 for finishing
  // a screen in time, up to 4 scored bonuses a day (200 max) —
  // 600 max a day from Balloon Pop in all, count-based like
  // happyMoment, so deliberately no unique index for either.
}, (t) => [
  index("points_device_tab_idx").on(t.deviceId, t.tab),
  uniqueIndex("points_once_per_day_uidx").on(t.deviceId, t.tab, t.action, t.day)
    .where(sql`day IS NOT NULL AND action IN ('quitDate','dailyCheckin','quietMoment','daySuccess','relapse')`),
  uniqueIndex("points_welcome_uidx").on(t.deviceId, t.action)
    .where(sql`action = 'welcome'`),
  uniqueIndex("points_my_muse_uidx").on(t.deviceId, t.action)
    .where(sql`action = 'myMuse'`),
]);


// Flyer cover views (Richard, 2026-12-08): a single aggregate tally of how many times the flyer cover was displayed to a first-time
// visitor. One row (id 1), one number — no device id, no per-view
// rows, no personal data. Mirrors the flyer_views table in
// drizzle/0001_public.sql, which is the authoritative schema the
// server actually migrates with.
export const flyerViews = pgTable("flyer_views", {
    id: integer("id").primaryKey(),
    views: integer("views").notNull().default(0),
});
