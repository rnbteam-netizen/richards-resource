// Kind check-in notifications (Richard, 2026-11-29): "Would you
// mind, if RR checked in with you from time to time? Yes, How
// often? No, you can change this later." — and the check-in
// itself, in Richard's words: "RR here — Checking in. Haven't
// seen activity in your Life Garden for a while. How are things
// going?"
//
// Honest about what a web app can do — read this before
// promising anyone a notification:
//   * There is NO push server here, NO push subscription, and
//     nothing about the visitor is stored on a server. So RR
//     cannot tap someone on the shoulder when the app is closed
//     and the browser is closed. That would need a server-stored
//     push subscription, which would break RR's promise of no
//     personal data, no account, nothing sent anywhere — so it
//     is NOT built, and it must not be claimed.
//   * What IS built, and what works: (1) a kind in-app card
//     when the visitor comes back after the chosen interval
//     with no garden activity, and (2) a browser Notification
//     (the Notification API) that can appear while the app is
//     open in the browser — permission is asked only after the
//     visitor taps Yes, never before, and a No in the browser
//     still leaves the in-app card working.
//   * Everything is stored in this browser's localStorage only,
//     per device/browser, like the Happy Button and the garden
//     name: whether RR asked, whether check-ins are on, how
//     often, when RR last checked in. Nothing is sent to the
//     server, no email, no phone number, no push endpoint.
//   * Not naggy, like Richard: off by default, asked once,
//     one kind message, at most once per chosen interval, and
//     the visitor can turn it off or change how often any time
//     in the same card on Home.

export const KIND_CHECKINS_KEY = "richards-resource:kind-checkins:v1";

// Richard's wording, verbatim (grammar corrected only where he
// wrote "on your in Life Garden" — the check-in says "in your
// Life Garden").
export const KIND_CHECKIN_ASK =
  "Would you mind, if RR checked in with you from time to time?";
export const KIND_CHECKIN_NO_LABEL = "No, you can change this later.";
export const KIND_CHECKIN_MESSAGE =
  "RR here — Checking in. Haven't seen activity in your Life Garden for a while. How are things going?";

export type KindCheckinFrequency = "daily" | "few-days" | "weekly";

export const KIND_CHECKIN_FREQUENCIES: { id: KindCheckinFrequency; label: string; days: number }[] = [
  { id: "daily", label: "Daily", days: 1 },
  { id: "few-days", label: "Every few days", days: 3 },
  { id: "weekly", label: "Weekly", days: 7 },
];

// Weekly is the default — the least naggy choice.
export const KIND_CHECKIN_DEFAULT_FREQUENCY: KindCheckinFrequency = "weekly";

export function kindCheckinFrequencyDays(frequency: KindCheckinFrequency): number {
  return KIND_CHECKIN_FREQUENCIES.find((f) => f.id === frequency)?.days ?? 7;
}

export function kindCheckinFrequencyLabel(frequency: KindCheckinFrequency): string {
  return KIND_CHECKIN_FREQUENCIES.find((f) => f.id === frequency)?.label ?? "Weekly";
}

export type KindCheckinSettings = {
  asked: boolean;
  enabled: boolean;
  frequency: KindCheckinFrequency;
  // ISO timestamps: when check-ins were turned on, and when RR
  // last checked in (in-app card shown, or browser note sent).
  enabledAt: string | null;
  lastShownAt: string | null;
};

export function defaultKindCheckinSettings(): KindCheckinSettings {
  return { asked: false, enabled: false, frequency: KIND_CHECKIN_DEFAULT_FREQUENCY, enabledAt: null, lastShownAt: null };
}

function isKindCheckinFrequency(value: unknown): value is KindCheckinFrequency {
  return value === "daily" || value === "few-days" || value === "weekly";
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !Number.isNaN(new Date(value).getTime());
}

export function parseKindCheckinSettings(raw: unknown): KindCheckinSettings {
  const next = defaultKindCheckinSettings();
  if (typeof raw !== "object" || raw === null) return next;
  const record = raw as Record<string, unknown>;
  if (typeof record.asked === "boolean") next.asked = record.asked;
  if (typeof record.enabled === "boolean") next.enabled = record.enabled;
  if (isKindCheckinFrequency(record.frequency)) next.frequency = record.frequency;
  if (isIsoDateString(record.enabledAt)) next.enabledAt = record.enabledAt;
  if (isIsoDateString(record.lastShownAt)) next.lastShownAt = record.lastShownAt;
  return next;
}

function kindCheckinStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
    return window.localStorage;
  } catch { return null; }
}

export function loadKindCheckinSettings(): KindCheckinSettings {
  try {
    const raw = kindCheckinStorage()?.getItem(KIND_CHECKINS_KEY);
    if (!raw) return defaultKindCheckinSettings();
    return parseKindCheckinSettings(JSON.parse(raw));
  } catch { return defaultKindCheckinSettings(); }
}

export function saveKindCheckinSettings(settings: KindCheckinSettings): void {
  try { kindCheckinStorage()?.setItem(KIND_CHECKINS_KEY, JSON.stringify(settings)); } catch { /* storage full or blocked — the app still works without it */ }
}

// Whole days between two moments, ignoring the time of day.
export function wholeDaysBetween(from: Date, to: Date): number {
  const day = 24 * 60 * 60 * 1000;
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.floor((end - start) / day);
}

// Is a kind check-in due right now? Only when check-ins are on,
// the garden has been quiet for at least the chosen interval,
// and RR has not already checked in within that interval.
// lastGardenVisit is the garden's last-visit day, YYYY-MM-DD,
// or "" / null when the garden has never been visited — then
// the day check-ins were turned on is the baseline instead.
export function isKindCheckinDue(
  settings: KindCheckinSettings,
  lastGardenVisit: string | null,
  now: Date = new Date(),
): boolean {
  if (!settings.enabled) return false;
  const interval = kindCheckinFrequencyDays(settings.frequency);
  const baseline = lastGardenVisit
    ? new Date(`${lastGardenVisit}T00:00:00`)
    : settings.enabledAt
      ? new Date(settings.enabledAt)
      : null;
  if (!baseline || Number.isNaN(baseline.getTime())) return false;
  if (wholeDaysBetween(baseline, now) < interval) return false;
  if (settings.lastShownAt) {
    const lastShown = new Date(settings.lastShownAt);
    if (!Number.isNaN(lastShown.getTime()) && wholeDaysBetween(lastShown, now) < interval) return false;
  }
  return true;
}

// The browser's Notification permission, without asking for it.
// "unsupported" when this browser has no Notification API at all.
export type KindCheckinPermission = "granted" | "denied" | "default" | "unsupported";

export function kindCheckinNotificationPermission(): KindCheckinPermission {
  try {
    if (typeof Notification === "undefined") return "unsupported";
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return "default";
  } catch { return "unsupported"; }
}

// Ask the browser for notification permission. Call this ONLY
// after the visitor has tapped Yes to RR checking in — never
// before, never on first visit, never unprompted.
export async function requestKindCheckinPermission(): Promise<KindCheckinPermission> {
  try {
    if (typeof Notification === "undefined" || typeof Notification.requestPermission !== "function") return "unsupported";
    const result = await Notification.requestPermission();
    return result === "granted" ? "granted" : result === "denied" ? "denied" : "default";
  } catch { return "unsupported"; }
}

// Show the kind check-in as a browser Notification, while the
// app is open in the browser. Returns true only when the note
// was actually shown. Tapping it focuses the app and opens the
// garden — the caller passes the opener. This is NOT closed-
// browser push: there is no service worker and no push server,
// so when the browser is closed, nothing appears — the in-app
// card on the visitor's next return is the check-in instead.
export function showKindCheckinNotification(onOpenGarden: () => void): boolean {
  try {
    if (typeof Notification === "undefined") return false;
    if (Notification.permission !== "granted") return false;
    const note = new Notification("RR here", { body: KIND_CHECKIN_MESSAGE });
    note.onclick = () => {
      try { window.focus(); } catch { /* nothing to do */ }
      try { note.close(); } catch { /* nothing to do */ }
      onOpenGarden();
    };
    return true;
  } catch { return false; }
}
