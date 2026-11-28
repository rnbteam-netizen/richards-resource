// Home cottage pinch-to-zoom (Richard, 2026-11-28, with a
// screenshot of the beginning of Home): "This beautiful cottage
// does not let own zoom in." The Home cottage (WelcomeIntro,
// welcome-cottage.jpg) was a plain img with no enlarge at all —
// not even the old just-darkens dialog. Now it is a button that
// pulls the cottage up big, the same 1x–4x pinch treatment as
// the gazebo, the garden first pic and the Map cottage. One tap
// to open, pinch to zoom, tap to close — nothing else, so it
// stays simple for mere mortals. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const intro = src.slice(src.indexOf("function WelcomeIntro()"), src.indexOf("/* ---------- the Happy Button"));

test("the Home cottage is a button that opens it enlarged, starting at 1x", () => {
  assert.ok(intro.includes('aria-label="The cottage — tap to see it bigger"'), "the Home cottage must say tap to see it bigger");
  assert.ok(intro.includes("onClick={openHomeCottage}"), "tapping the Home cottage must open the enlarged view");
  assert.ok(intro.includes("setHomeCottageZoom(GAZEBO_ZOOM_RESET);") && intro.includes("setHomeCottageZoomed(true)"), "the Home cottage must open enlarged starting at 1x");
  assert.ok(intro.includes('aria-label="The cottage, enlarged"'), "the enlarged Home cottage view must exist");
  assert.ok(intro.includes("Tap the cottage to see it bigger."), "the Home cottage must say tap to see it bigger, in plain words");
});

test("the enlarged Home cottage really pinch-zooms — two fingers, 1x to 4x, drag to pan, double-tap to reset", () => {
  assert.ok(intro.includes("homeCottageZoomTouchStart"), "the enlarged Home cottage must have a pinch touch start");
  assert.ok(intro.includes("homeCottageZoomTouchMove"), "the enlarged Home cottage must have a pinch touch move");
  assert.ok(intro.includes("homeCottageZoomTouchEnd"), "the enlarged Home cottage must have a pinch touch end");
  assert.ok(intro.includes("homeCottageZoomWheel"), "the enlarged Home cottage must zoom with the mouse wheel too");
  assert.ok(intro.includes("gazeboPinchDistance(first, second)"), "the pinch must measure the two-finger distance");
  assert.ok(intro.includes("gazeboPinchScale(g.startScale, g.startDistance, distance)"), "the pinch must scale 1x to 4x from the starting scale");
  assert.ok(intro.includes("GAZEBO_ZOOM_MAX"), "the zoom must be capped at 4x");
  assert.ok(intro.includes("GAZEBO_ZOOM_MIN"), "the zoom must be floored at 1x");
  assert.ok(intro.includes("gazeboPanOffset"), "dragging must pan the zoomed cottage, clamped so it never slides off screen");
  assert.ok(intro.includes('style={{ touchAction: "none" }}'), "the dialog must stop the phone's own pinch-zoom fighting ours");
  assert.ok(intro.includes("Pinch with two fingers to zoom in, drag to look around, double-tap to reset. Tap anywhere to close."), "the enlarged view must carry the pinch hint");
});

test("a single tap closes the enlarged Home cottage after a 320 ms wait, and ✕ / backdrop close at once", () => {
  assert.ok(intro.includes("setTimeout(() => {\n      closeHomeCottageZoom();\n    }, 320)"), "a single tap must close after a 320 ms wait, so a double-tap can reset instead");
  assert.ok(intro.includes('aria-label="Close the enlarged cottage photo"'), "the enlarged view must have a ✕ Close button");
  assert.ok(intro.includes("if (e.target === e.currentTarget) closeHomeCottageZoom();"), "tapping the backdrop must close the enlarged view at once");
  assert.ok(intro.includes("prev.scale > 1 ? GAZEBO_ZOOM_RESET : { scale: 2, x: 0, y: 0 }"), "a double-tap must zoom to 2x or reset to 1x");
});

test("the Home cottage picture itself is unchanged — same welcome cottage, WELCOME mat and stepping stones", () => {
  assert.ok(intro.includes('src={welcomeCottage}'), "the Home cottage must still be the welcome cottage picture");
  assert.ok(intro.includes("a welcome mat that says WELCOME"), "the cottage alt must still name the WELCOME mat");
  assert.ok(intro.includes("a stepping-stone pathway"), "the cottage alt must still name the stepping-stone pathway");
  assert.ok(intro.includes("{WELCOME_CHOOSE_TEXT}"), "the choose line under the cottage must still be there");
});

test("the WelcomeCover door stays tap-to-enter and is untouched by the Home zoom", () => {
  const cover = src.slice(src.indexOf("function WelcomeCover("), src.indexOf("function WelcomeIntro()"));
  assert.ok(cover.includes('aria-label="Open the door and begin — tap the cottage to enter Richard\'s Resource"'), "the cover door must still be tap-to-enter");
  assert.ok(!cover.includes("homeCottageZoom"), "the cover must not share the Home zoom state");
  assert.ok(!cover.includes("Pinch with two fingers"), "the cover must not carry the pinch hint");
});
