// Share button (Richard, 2026-11-19, Mission Possible; cleaned up
// 2026-11-28): Home only. One tap opens the phone's native share
// sheet with the plain welcome cottage image + the link + the short
// text; if the phone has no share sheet, the fallback opens the
// visitor's own email app with a mailto: already filled in — email
// apps already contain Forward, so the visitor can send it on from
// there. Never any personal data, never any tracking, never a gate
// in front of help. Static source tests, like the Happy Button
// tests: the share logic is client-side, so the assertions read
// the source and the bundled asset.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const share = readFileSync(path.join(root, "client", "src", "share.ts"), "utf8");
const home = src.slice(
  src.indexOf("function HomePage("),
  src.indexOf("function ResourcesPage("),
);

test("Share button: the plain welcome cottage image, JPG only — never the header with the link baked in", () => {
  // Richard, 2026-11-28, sharing to Muse: the recipient saw
  // "Free secure site • https://richardsresource.com" at the top,
  // then the link twice more in the text. The top line was baked
  // into the Mission Possible email header image itself — not the
  // phone, not the browser, our own picture. The share now uses
  // the plain welcome cottage, the same beautiful cottage that is
  // on Home, with nothing baked on top of it.
  const jpg = path.join(root, "client", "src", "assets", "welcome-cottage.jpg");
  assert.ok(existsSync(jpg), "the plain welcome cottage JPG must be bundled in the app");
  const size = statSync(jpg).size;
  assert.ok(size > 100_000 && size < 1_100_000, `the bundled cottage JPG must be the ~986 KB welcome cottage, got ${size} bytes`);
  assert.ok(share.includes('from "./assets/welcome-cottage.jpg"'),
    "share.ts must import the plain welcome cottage JPG");
  assert.ok(!share.includes('from "./assets/mission-possible-cottage-header.jpg"'),
    "share.ts must not import the Mission Possible header — it has 'Free secure site • https://richardsresource.com' baked into the picture");
  // (The explanatory comment above names the old header only to
  // say where the 'Free secure site' line came from.)
  assert.ok(!share.includes(".png") && !src.includes("mission-possible-cottage-header.png"),
    "the 4.2 MB PNG must never be bundled or referenced — it is too big for email and for the app");
});

test("Share button: the link once only — in the share URL field, never also in the text", () => {
  // The old text carried the link AND the native share carried
  // the same link in its url field, so the recipient's app showed
  // it twice (and three times with the baked-in header line).
  // Now the text is just the one line, and the link travels once,
  // in the url field. The mailto fallback has no url field, so
  // the email body — and only the email body — carries it once.
  assert.ok(share.includes('SHARE_URL = "https://richardsresource.com"'),
    "the shared link must be exactly https://richardsresource.com");
  assert.ok(share.includes('SHARE_TEXT =\n  "Richard\'s Resource — a free self-help app. We are so Happy you are here."'),
    "the shared text must be exactly the one line, with no link in it");
  const textValue = share.match(/SHARE_TEXT =\n\s*"([^"]*)"/)?.[1] ?? "";
  assert.ok(!textValue.includes("richardsresource.com"),
    "the shared text must not contain the link — the url field carries it");
  assert.ok(!textValue.includes("Free secure site"),
    "the shared text must not contain a 'Free secure site' line");
  assert.ok(share.includes("url: SHARE_URL"),
    "the native share must pass the link in its url field, once");
  // The email body is the one place the link is written out.
  const bodyValue = share.match(/SHARE_EMAIL_BODY =\n\s*"([^"]*)"/)?.[1] ?? "";
  assert.equal((bodyValue.match(/https:\/\/richardsresource\.com/g) ?? []).length, 1,
    "the email body must contain the link exactly once");
  assert.ok(!share.includes("If it helps only one person"),
    "the share must never use the private measure — it is for us only, never public copy");
});

test("Share button: the exact link, the exact text, no tracking, no personal data", () => {
  assert.ok(share.includes('SHARE_URL = "https://richardsresource.com"'),
    "the shared link must be exactly https://richardsresource.com");
  // Check the shared values themselves, not the explanatory comments
  // (which mention shorteners and tracking only to forbid them).
  const urlLine = share.split("\n").find((l) => l.includes("SHARE_URL ="));
  assert.ok(urlLine && !urlLine.includes("?") && !urlLine.includes("utm_"),
    "the shared URL must be plain, with no query string and no tracking parameters");
  assert.ok(!share.includes("bit.ly") && !share.includes("utm_"),
    "the share must carry no tracking parameters and no link shortener");
  assert.ok(!share.includes("richardsresource3@gmail.com"),
    "the share must not hard-code a recipient — the visitor picks who to share with");
  // The award itself lives in App.tsx's ShareButton, not in
  // share.ts — share.ts only builds the share sheet / mailto.
  assert.ok(!share.includes("award("),
    "share.ts must not award points itself — the Share button in App.tsx awards them");
  // Richard, 2026-11-30: the old line was not quite true — the
  // message app does show who sent it. The new wording says so
  // plainly, in his words, punctuation fixed by his go-ahead.
  assert.ok(src.includes("You&apos;re welcome to share this RR Free self-help with anyone. Clicking share sends them the link for their very own personal app. Nothing about your personal information is shared, except, of course, the standard from name."),
    "the Share card must carry Richard's new wording, verbatim");
  assert.ok(!src.includes("Sharing sends nothing about you: no name, nothing saved."),
    "the old share wording must be gone — it claimed sharing sends nothing about you, but the message app shows the sender");
  assert.ok(!share.includes("Sharing sends nothing about you: no name, nothing saved."),
    "the old share wording must be gone from share.ts too");
});

test("Share button: native share sheet first, mailto fallback, cancelling does nothing", () => {
  assert.ok(share.includes("navigator.share") && share.includes("canShare"),
    "share must try the phone's native share sheet and check canShare for the image file");
  assert.ok(share.includes("new File([blob]") && share.includes("richards-resource-cottage.jpg"),
    "the native share must attach the cottage image as a file when the phone allows it");
  assert.ok(share.includes("buildShareMailto") && share.includes("mailto:?subject="),
    "the fallback must open a mailto: with subject and body");
  assert.ok(share.includes("encodeURIComponent"),
    "the mailto subject and body must be URL-encoded");
  assert.ok(share.includes('AbortError') && share.includes('"cancelled"'),
    "closing the share sheet must be a cancel — it must never bounce the visitor into an email they did not ask for");
  assert.ok(share.includes("typeof nav.share") || share.includes("typeof navigator.share"),
    "the mailto fallback must trigger when navigator.share is unavailable");
});

test("Share button: Home only, after the true message, before the Happy Button, before the rest of Home", () => {
  assert.ok(src.includes("function ShareButton()"), "a ShareButton component must exist");
  assert.ok(src.includes("Share via Messenger/Email"), "there must be a “Share via Messenger/Email” button");
  assert.ok(src.includes("Share via text message"), "there must be a “Share via text message” button");
  assert.ok(!src.includes("Share Richard&apos;s Resource</button>") && !src.includes(">Share Richard&apos;s Resource<"),
    "the old single “Share Richard's Resource” button must be gone — it is two buttons now");
  assert.ok(home.includes("<ShareButton />"), "the Share button must be on Home");
  assert.equal(src.match(/<ShareButton \/>/g)?.length, 1, "there must be exactly one Share button in the app");
  const happyAt = home.indexOf("<HappyButton />");
  const shareAt = home.indexOf("<ShareButton />");
  const trueAt = home.indexOf("your personal cottage");
  const crisisAt = home.indexOf("<CrisisStrip />");
  assert.ok(happyAt > 0 && trueAt > 0 && trueAt < shareAt,
    "the true message must still come before the Share button on Home");
  assert.ok(shareAt < happyAt, "the Share button must sit before the Happy Button on Home (Happy Button moved one step down, 2026-11-23)");
  assert.ok(crisisAt > shareAt, "the crisis box must still be after the tabs on Home, untouched by the Share button");
  assert.ok(home.indexOf("WhatsNewBanner") > shareAt, "the Share button must sit before the rest of Home, not after it");
  // No second button anywhere else.
  const resources = src.slice(src.indexOf("function ResourcesPage("));
  assert.ok(!resources.includes("<ShareButton"), "Help & Resources must not have its own Share button");
  assert.ok(!src.slice(src.indexOf("function PeacePage("), src.indexOf("/* ---------- home & resources ---------- */")).includes("<ShareButton"),
    "Peace of Mind must not have its own Share button");
});

test("Share points: +100 per share, no limit — sender plainly sees it, before and after tapping", () => {
  // Richard, 2026-11-28: "The sender should plainly see that
  // they get 100 points for helping others, no limit." This
  // supersedes the old design where sharing earned no points.
  // The +100 must be visible BEFORE tapping Share, and confirmed
  // after a successful share — and there must be no once-ever or
  // daily cap anywhere for sharing, on purpose.
  const button = src.slice(src.indexOf("function ShareButton()"), src.indexOf("/* ---------- search + My RR"));
  assert.ok(button.includes("Share it and earn 100 points for helping others — every time, no limit."),
    "the Share card must plainly say, before tapping, that sharing earns 100 points for helping others, every time, no limit");
  assert.ok(button.includes("Thank you for sharing — +100 points for helping others."),
    "after a successful native share the card must confirm +100 points for helping others");
  assert.ok(button.includes("+100 points for helping others."),
    "after the email fallback opens the card must confirm +100 points for helping others");
  assert.ok(button.includes('award("home", "share")'),
    "a successful share must award the share action on Home");
  assert.equal((button.match(/award\("home", "share"\)/g) ?? []).length, 1,
    "the Share button must award the share action exactly once — inside the shared/emailed branch, never on cancel");
  // Cancelling the share sheet must pay nothing: the award call
  // sits inside the shared/emailed branch only.
  const awardAt = button.indexOf('award("home", "share")');
  const branchAt = button.indexOf('result === "shared"');
  assert.ok(branchAt > 0 && branchAt < awardAt,
    "the +100 award must be inside the shared/emailed branch, never on cancel");
  assert.ok(src.includes('share: "Shared Richard\'s Resource — helped someone else find it"'),
    "POINT_ACTION_LABEL must name the share award");
  assert.ok(src.includes("+100</strong> — every time you share the app, for helping others find it. No limit"),
    "How points work must list +100 every time you share, no limit");
  const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");
  const schema = readFileSync(path.join(root, "server", "src", "schema.ts"), "utf8");
  const sql = readFileSync(path.join(root, "drizzle", "0001_public.sql"), "utf8");
  const api = readFileSync(path.join(root, "client", "src", "api.ts"), "utf8");
  assert.ok(actions.includes('"share"'), "server pointActionEnum must accept share");
  assert.ok(actions.includes("share: 100"), "share must be worth 100 points");
  assert.ok(!actions.includes('args.action === "share"'),
    "the server must NOT have a once-ever / daily guard for share — no limit, on purpose");
  assert.ok(!actions.includes("points_share_uidx") && !schema.includes("points_share_uidx") && !sql.includes("points_share_uidx"),
    "there must be no unique index for share anywhere — a second share must insert, not be rejected");
  assert.ok(schema.includes('"share"'), "server pointActions must include share");
  assert.ok(sql.includes("'share'"), "migration must widen the Neon action CHECK to share");
  assert.ok(api.includes('"share"'), "client PointAction must include share");
});

test("Share via Messenger/Email: link only, no picture file — Messenger keeps the link", () => {
  // Richard, 2026-11-30: sharing to Messenger showed only the
  // cottage pic, no caption, no link — Messenger takes just the
  // picture file and drops the text and the link. The messenger
  // button must share text + link only, with no file at all, so
  // Messenger keeps the link and builds the cottage card from
  // the page's Open Graph tags.
  assert.ok(share.includes("export async function shareLinkOnly"),
    "share.ts must export a link-only share for Messenger");
  const linkOnly = share.slice(share.indexOf("export async function shareLinkOnly"));
  assert.ok(linkOnly.includes("url: SHARE_URL"),
    "the link-only share must pass the link in its url field, once");
  assert.ok(linkOnly.includes("text: SHARE_TEXT"),
    "the link-only share must pass the same one-line text");
  assert.ok(!linkOnly.includes("files"),
    "the link-only share must never mention files — no picture file, or Messenger drops the link");
  assert.ok(!linkOnly.includes("fetch(shareCottage)") && !linkOnly.includes("new File("),
    "the link-only share must not fetch or attach the cottage image");
  assert.ok(linkOnly.includes("AbortError") && linkOnly.includes('"cancelled"'),
    "closing the link-only share sheet must be a cancel, never a bounce into email");
  assert.ok(linkOnly.includes("buildShareMailto"),
    "the link-only share must fall back to the same mailto when there is no share sheet");
  // The messenger button in App.tsx must call the link-only share.
  const button = src.slice(src.indexOf("function ShareButton()"), src.indexOf("/* ---------- self Check in"));
  assert.ok(button.includes("shareLinkOnly()"),
    "the “Share via Messenger/Email” button must call shareLinkOnly");
  assert.ok(button.includes("Share via Messenger/Email"),
    "the messenger button must be labelled exactly “Share via Messenger/Email”");
  // The text-message button must still call the picture share.
  assert.ok(button.includes("shareApp()"),
    "the “Share via text message” button must call shareApp, the picture share");
  assert.ok(button.includes("Share via text message"),
    "the text-message button must be labelled exactly “Share via text message”");
  // One shared award handler, used by both buttons: cancelling
  // either pays nothing, a completed share from either pays +100.
  assert.equal((button.match(/award\("home", "share"\)/g) ?? []).length, 1,
    "both share buttons must award through one shared handler — exactly one award call");
  // The card must spell out why there are two buttons.
  // Richard, 2026-11-30: the old bold header — "Share it with
  // someone who could use it" — read like the sender thought the
  // recipient had some personal problem, a bad look. The new
  // header frames sharing as a gift, paying it forward.
  assert.ok(button.includes("Share this RR Free, no fuss self-help app with anyone. It&apos;s a gift from you. Paying it forward. ❤️"),
    "the Share card header must be Richard's gift wording, verbatim");
  assert.ok(!src.includes("Share it with someone who could use it"),
    "the old Share header must be gone — it implied the recipient had a problem");
  assert.ok(button.includes("Share via Messenger/Email sends just the link, so the link stays."),
    "the Share card must spell out why the messenger button sends just the link");
  assert.ok(button.includes("Share via text message displays the warm cottage and link."),
    "the Share card must spell out why the text-message button displays the warm cottage and link");
});

test("Open Graph tags: the cottage card Messenger builds from the link", () => {
  // Richard, 2026-11-30: the site had NO Open Graph tags at all,
  // so a link-only share had nothing to build a card from. The
  // tags must be in the page head, with the cottage as an absolute
  // URL the recipient's app can fetch.
  const html = readFileSync(path.join(root, "client", "index.html"), "utf8");
  assert.ok(html.includes("<meta property=\"og:title\" content=\"Richard's Resource"),
    "og:title must be present");
  assert.ok(html.includes("<meta property=\"og:description\" content=\"Free Private Life Survival Guide. Making the World 🌎 a Happier Place ❤️✌️\""),
    "og:description must match the share text");
  const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? "";
  assert.ok(ogImage.startsWith("https://"),
    "og:image must be an absolute https URL, not a relative path");
  assert.ok(ogImage.includes("welcome-cottage.jpg"),
    "og:image must be the welcome cottage");
  assert.equal(ogImage, "https://richardsresource.com/welcome-cottage.jpg",
    "og:image must be the on-domain cottage, not the raw GitHub URL");
  assert.ok(html.includes('<meta property="og:url" content="https://richardsresource.com"'),
    "og:url must be exactly https://richardsresource.com");
  assert.ok(html.includes('<meta property="og:type" content="website"'),
    "og:type must be website");
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image"'),
    "twitter:card must be summary_large_image");
});

// Live server check, same pattern as the My Muse test: spawns the
// built server (dist-server/server.js) with no DATABASE_URL, so it
// uses the in-memory Postgres fallback — same queries as
// production, no account, no card, no network.
const PORT = 3462;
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

test("share pays 100 every time — second and third shares pay 100 too, no limit", async () => {
  const a = randomUUID();
  const b = randomUUID();

  const first = await call(a, "awardPoints", { tab: "home", action: "share" });
  assert.equal(first.points, 100, "first share must pay 100");
  assert.equal(first.already, false, "first share must not be already");

  // No limit: the second share pays 100 just like the first.
  const second = await call(a, "awardPoints", { tab: "home", action: "share" });
  assert.equal(second.points, 100, "second share must also pay 100 — no limit");
  assert.equal(second.already, false, "second share must not be already");

  const third = await call(a, "awardPoints", { tab: "home", action: "share" });
  assert.equal(third.points, 100, "third share must also pay 100 — no limit");
  assert.equal(third.already, false);

  // A different device can earn its own shares too.
  const other = await call(b, "awardPoints", { tab: "home", action: "share" });
  assert.equal(other.points, 100);
  assert.equal(other.already, false);

  // getState shows all three share events for the first device.
  const state = await call(a, "getState", {});
  const mine = state.pointEvents.filter((e) => e.action === "share");
  assert.equal(mine.length, 3, "three shares must leave three share rows for the device");
  assert.ok(mine.every((e) => e.points === 100), "every share row must be 100 points");
  const homeRow = state.pointsByTab.find((r) => r.tab === "home");
  assert.equal(homeRow.points, 300, "three shares must total 300 on Home for this device");
});
