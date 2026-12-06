// Arcade top-nav button (Richard, 2026-12-05):
//   "Looks pretty, very well done, I just thought we were
//   going to have a button on up by the home screen and the
//   other buttons it says arcade also … it would be nice to
//   have an arcade button up there".
// The big Home Arcade card IS live, but it sits below the
// cottage, the garden and the gazebo on Home, so it needs
// scrolling to reach — and Richard looked for it up top.
// So there is now a second, always-visible route: an Arcade
// button in the top nav, to the right of Muse, same
// NavTabButton size and shape as the other top buttons. It is
// NOT a new tab — it calls the same openArcade as the Home
// card and the search results, opening the Arcade landing page
// (Ring Toss and Balloon Pop, kept separate). The big Home card
// stays too. (Richard, 2026-12-05, First Aid Basics: the First
// Aid pill now sits after Arcade, last in the nav, so Arcade is
// second-to-last — see first-aid-basics.test.mjs.)
// Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const app = src.slice(src.indexOf("export function App()"));
const nav = src.slice(src.indexOf('<nav aria-label="Sections"'), src.indexOf("</nav>", src.indexOf('<nav aria-label="Sections"')) + 7);
const home = src.slice(src.indexOf("function HomePage("), src.indexOf("function ResourcesPage("));

test("Arcade button sits in the top nav, to the right of Muse, same shape as the other top buttons", () => {
  assert.ok(nav.includes("Arcade"), "there must be an Arcade button in the top tab nav");
  assert.ok(nav.includes('ariaLabel="Arcade — just for fun, open The Arcade"'), "the Arcade button must say plainly that it opens The Arcade, just for fun");
  assert.ok(src.includes("aria-label={ariaLabel}"), "NavTabButton must render that label as the button's aria-label");
  const arcadeAt = nav.indexOf('ariaLabel="Arcade — just for fun, open The Arcade"');
  assert.ok(arcadeAt > 0, "the Arcade button must be in the nav");
  // A real top button in its own right, rendered on its own —
  // not a conditional tucked inside the tab loop.
  assert.ok(nav.includes("<NavTabButton"), "the tab buttons must share one NavTabButton shape");
  // Order: after the tab loop — and after Muse, the last
  // button before it. Home, Site Map and Cozy Room first.
  const homeAt = nav.indexOf('TabIcon id="home"');
  const siteMapAt = nav.indexOf('ariaLabel="Site Map — open the trail map"');
  const cozyAt = nav.indexOf('ariaLabel="Cozy Room — see inside my Cozy Room"');
  const museAt = nav.indexOf('ariaLabel="Muse — find the link to Muse"');
  const loopAt = nav.indexOf('TABS.filter((t) => t.id !== "home")');
  assert.ok(homeAt !== -1 && homeAt < arcadeAt, "the Home button must come before the Arcade button");
  assert.ok(siteMapAt !== -1 && siteMapAt < arcadeAt, "the Site Map button must come before the Arcade button");
  assert.ok(cozyAt !== -1 && cozyAt < arcadeAt, "the Cozy Room button must come before the Arcade button");
  assert.ok(loopAt !== -1 && arcadeAt > loopAt, "the Arcade button must come after the tab loop");
  assert.ok(museAt !== -1 && museAt < arcadeAt, "the Muse button must come before the Arcade button");
  // Arcade used to be last; First Aid Basics now sits after it,
  // last in the nav (Richard, 2026-12-05) — so exactly one
  // NavTabButton follows Arcade, and it is the First Aid pill.
  const afterArcade = nav.slice(arcadeAt);
  assert.ok(afterArcade.includes('ariaLabel="First Aid Basics'), "the First Aid Basics pill must come after Arcade");
  assert.equal(
    (afterArcade.match(/<NavTabButton/g) || []).length,
    1,
    "only the First Aid Basics pill must come after the Arcade button",
  );
  assert.ok(nav.includes("onClick={openArcade}"), "tapping Arcade must call openArcade");
  assert.ok(nav.includes("🎡"), "the Arcade button must carry the ferris-wheel mark so it reads as the Arcade at a glance");
  // Same blue as the big Home Arcade card.
  const arcadeBtn = nav.slice(arcadeAt - 600, arcadeAt);
  assert.ok(arcadeBtn.includes('bg="#dceef7"'), "the Arcade button must use the Home Arcade card blue");
  assert.ok(arcadeBtn.includes('border="#4a90b8"'), "the Arcade button must use the Home Arcade card border blue");
});

test("the arcade is still not a top tab", () => {
  const tabs = src.slice(src.indexOf("const TABS"), src.indexOf("];", src.indexOf("const TABS")));
  assert.ok(!tabs.includes('"arcade"'), "the arcade must not become a new top tab");
  assert.ok(!tabs.includes("Arcade"), "the arcade must not appear in the TABS list at all");
});

test("the top-nav Arcade button opens the Arcade overlay — the same route as Home and search", () => {
  // openArcade: same opener the Home card and the search
  // results use. It bumps arcadeRequest, so HomePage opens
  // the Arcade overlay itself, goes to Home, and scrolls
  // to the top. It pays no points.
  const openAt = app.indexOf("const openArcade");
  assert.ok(openAt !== -1, "there must be an openArcade opener");
  const openBody = app.slice(openAt, openAt + 700);
  assert.ok(openBody.includes("setArcadeRequest((n) => n + 1)"), "opening the Arcade must bump the arcade request, so HomePage opens the Arcade overlay");
  assert.ok(openBody.includes('setTab("home")'), "opening the Arcade must go to Home, so it works from any tab");
  assert.ok(openBody.includes("scrollTo(0, 0)"), "opening the Arcade must scroll to the top");
  assert.ok(!openBody.includes("awardRef"), "opening the Arcade must pay no points");
  assert.ok(app.includes("arcadeRequest={arcadeRequest}"), "HomePage must be given the arcade request");
  const homeAt = home.indexOf("const lastArcadeRequestRef");
  assert.ok(homeAt !== -1, "HomePage must track the arcade request");
  assert.ok(home.includes("setArcadeOpen(true)"), "HomePage must open the Arcade overlay per request");
  assert.ok(home.includes("return <ArcadePage"), "the Arcade overlay must be the Arcade landing page");
});

test("the Arcade button lights up only for the Arcade, and un-lights when the Arcade closes", () => {
  assert.ok(app.includes("const [arcadeNavActive, setArcadeNavActive] = useState(false)"), "the App must track whether the top Arcade button opened the Arcade");
  const openAt = app.indexOf("const openArcade");
  assert.ok(app.slice(openAt, openAt + 700).includes("setArcadeNavActive(true)"), "opening the Arcade must light the Arcade button");
  assert.ok(nav.includes('active={arcadeNavActive && tab === "home" && !siteMapOpen && !cozyRoomOpen}'), "the Arcade button must be lit only while the Arcade is open on Home");
  // The other openers must not light it.
  const museAt = app.indexOf("const openMuse");
  assert.ok(app.slice(museAt, museAt + 700).includes("setArcadeNavActive(false)"), "opening Muse must not light the Arcade button");
  const goAt = app.indexOf("const goToTab = (t: TabId) => {");
  assert.ok(app.slice(goAt, goAt + 400).includes("setArcadeNavActive(false)"), "going to a tab must clear the Arcade button");
  // Leaving the Arcade clears it again: HomePage is given
  // an onArcadeClose that clears the flag, and calls it
  // when the Arcade's Back to Home goes.
  assert.ok(app.includes("onArcadeClose={() => setArcadeNavActive(false)}"), "HomePage must be given a close callback that clears the Arcade button");
  assert.ok(home.includes("onArcadeClose?.()"), "leaving the Arcade must call that close callback");
});

test("the big Home Arcade card is still there too — the top-nav button is a second route, not a replacement", () => {
  assert.ok(home.includes("The Arcade — just for fun"), "Home must still have its Arcade card");
  assert.ok(home.includes("Tap to open The Arcade →"), "the Home Arcade card must still say how to open it");
  assert.ok(home.includes("setArcadeOpen(true)"), "the Home Arcade card must still open the Arcade overlay");
  assert.equal((src.match(/The Arcade — just for fun/g) ?? []).length, 1, "there must be exactly one 'The Arcade — just for fun' heading in App.tsx — the Home card — the top-nav button is labelled simply Arcade in its visible text, not a duplicate Home card");
  assert.ok(src.includes('ariaLabel="Arcade — just for fun, open The Arcade"'), "the top-nav button must still carry the 'just for fun' description in its label");
});
