// Return to Home at the bottom of scrolling (Richard, 2026-11-29):
// "We please need 'return to home' at the bottom of scrolling." At
// the bottom of a long page — a tab, the Map, the Cozy Room, the
// gazebo, the Terms — there was no way home except scrolling all the
// way back up. One plain, full-width button, at the very bottom,
// above the footer, on every view except Home itself. One per page,
// not repeated in every section. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const button = src.slice(src.indexOf("function ReturnHomeButton"), src.indexOf("function MeadowFooter"));

test("there is one plain full-width Return to Home button", () => {
  assert.ok(button.includes("🏠 Return to Home"), "the button must say Return to Home, in Richard's words");
  assert.ok(button.includes('aria-label="Return to Home"'), "the button must say plainly where it goes");
  // A real button, full width, big enough to tap, not a tiny icon only.
  assert.ok(button.includes("<button"), "it must be a real button");
  const tag = button.slice(button.indexOf("<button"), button.indexOf(">🏠"));
  assert.ok(tag.includes("w-full"), "it must be full width, easy to tap");
  assert.ok(button.includes("onGoHome: () => void"), "the button must take a go-home handler");
  assert.ok(button.includes("onClick={onGoHome}"), "tapping it must go home");
});

test("the button sits at the very bottom, above the footer, once", () => {
  assert.ok(src.includes("<ReturnHomeButton onGoHome={() => goToTab(\"home\")} />"), "the App must render the button once, going home through goToTab");
  const renderAt = src.indexOf("<ReturnHomeButton onGoHome=");
  const footerAt = src.indexOf("<MeadowFooter onTerms=");
  assert.ok(renderAt !== -1 && footerAt !== -1 && renderAt < footerAt, "the button must sit above the footer, at the very bottom of scrolling");
  // One rendering only — not repeated in every section.
  assert.equal(src.split("<ReturnHomeButton").length - 1, 1, "the button must be rendered exactly once");
});

test("the button shows on every long view except Home itself", () => {
  const renderAt = src.indexOf("<ReturnHomeButton onGoHome=");
  const cond = src.slice(renderAt - 700, renderAt);
  assert.ok(cond.includes('tab !== "home"'), "the button must show on any tab that is not Home");
  assert.ok(cond.includes("cozyRoomOpen"), "the button must show in the Cozy Room, even when the tab underneath is Home");
  assert.ok(cond.includes("siteMapOpen"), "the button must show on the Map and the gazebo, even when the tab underneath is Home");
  assert.ok(cond.includes("spiritGuideOpen"), "the button must show on the spirit guide view");
  assert.ok(cond.includes("showTerms"), "the button must show on the Terms page");
  assert.ok(cond.includes("surfCategory"), "the button must show while riding out an urge");
});

test("tapping it goes Home at the top, closing anything open", () => {
  // goToTab("home") closes the Map, Cozy Room, spirit guide and
  // check-ins, switches to Home, and scrolls to the top.
  const go = src.slice(src.indexOf("const goToTab = (t: TabId) => {"), src.indexOf("const goToTab = (t: TabId) => {") + 500);
  assert.ok(go.includes("setSiteMapOpen(false)"), "going home must close the Map");
  assert.ok(go.includes("setCozyRoomOpen(false)"), "going home must close the Cozy Room");
  assert.ok(go.includes('setTab(t)'), "going home must switch to the Home tab");
  assert.ok(go.includes("scrollTo(0, 0)"), "going home must land at the top");
});

test("the in-page Back buttons are untouched", () => {
  // The Map, Cozy Room and garden list keep their own "Back to
  // Home" buttons (life-garden.test.mjs, site-map.test.mjs) — the
  // new button is the bottom-of-scrolling way home, not a
  // replacement for them.
  assert.ok(src.includes('backLabel = "← Back to Home"'), "GardenMapPage must keep its Back to Home default");
  assert.ok(src.includes("Return to My RR"), "the My Muse return link must be untouched");
});
