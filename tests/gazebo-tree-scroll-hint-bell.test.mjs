// Tree selection help (Richard, 2026-11-29):
//   "Would be nice, if I select the gazebo from the tree, I
//   hear the bell. And after selecting any option from tree,
//   I still need to scroll down a wee bit. Should we explain
//   that clearly? Maybe I'm navigation deficient but when I
//   had to explain things to people, I tried not to skip
//   steps, even if it seemed obvious to most folks."
//   "Let's please add tap then scroll down a wee bit for
//   folks like me."
// Two small helps, both on the Map (the tree):
//   1. The step is spelled out, in his words — "scroll down
//      a wee bit" — under the diagram before you tap, and
//      again right under the stop you tapped, where you land,
//      because the stop opens below its button.
//   2. Selecting the gazebo stop rings the tiny 3136 Hz bell
//      once, in the tap itself. Only the gazebo — no other
//      stop rings it.
// Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const sound = readFileSync(path.join(root, "client", "src", "sound.ts"), "utf8");

// The one shared opener for the diagram branches and the
// list below it — from "const openStop" to the keyboard
// helper that follows it.
const openStopStart = src.indexOf("const openStop = (id: string)");
const openStopEnd = src.indexOf("const diagramKey", openStopStart);
const openStop = src.slice(openStopStart, openStopEnd === -1 ? openStopStart + 1200 : openStopEnd);
// The Map page, from its heading to the cottage photo below
// the diagram — the diagram caption lives in there.
const mapStart = src.indexOf("Map — My Life Garden Pathway");
const mapEnd = src.indexOf("Your cottage — where every path begins", mapStart);
const mapPage = src.slice(mapStart, mapEnd === -1 ? mapStart + 20000 : mapEnd);

const HINT = "Tap a path, then scroll down a wee bit to see it.";

test("the scroll step is spelled out in Richard's words — 'scroll down a wee bit'", () => {
  assert.ok(src.includes(`const GARDEN_MAP_SCROLL_HINT = "${HINT}"`),
    "the hint must be one shared line, in Richard's words: 'Tap a path, then scroll down a wee bit to see it.'");
  assert.ok(HINT.includes("scroll down a wee bit"),
    "the hint must use Richard's own wording, 'scroll down a wee bit'");
});

test("the hint is visible before you tap, under the diagram, and again where you land after a selection", () => {
  // Under the diagram: right after "Tap a branch on the map
  // — it opens.", so the step is known before tapping.
  assert.ok(mapPage.includes("Tap a branch on the map — it opens."),
    "the diagram must still say a branch opens when tapped");
  assert.ok(mapPage.includes("{GARDEN_MAP_SCROLL_HINT}"),
    "the hint must be shown under the diagram");
  // Where you land: right under the stop button you tapped,
  // before the panel that opens below it — the panel is the
  // part that needs the wee scroll, so the hint sits above
  // it, not only on Home.
  const stopButtonAt = src.indexOf('{open && (\n                  <p className="mt-2 text-center text-sm font-bold leading-relaxed text-[var(--text)]">{GARDEN_MAP_SCROLL_HINT}</p>');
  assert.ok(stopButtonAt !== -1,
    "the hint must appear again, only when a stop is open, right under its button — where the visitor lands");
  // Exactly two renderings of the hint on the Map — under the
  // diagram, and under the opened stop — no third copy
  // drifting in elsewhere.
  const renderings = [...src.matchAll(/\{GARDEN_MAP_SCROLL_HINT\}/g)];
  assert.equal(renderings.length, 2, "the hint must render in exactly two places on the Map — under the diagram and under the opened stop");
});

test("selecting the gazebo from the tree rings the tiny bell once — and only the gazebo", () => {
  // In the shared opener: the gazebo, and only the gazebo,
  // rings the bell — one call, guarded by id === "gazebo".
  assert.ok(openStop.includes('if (id === "gazebo")'),
    "openStop must guard the bell with id === 'gazebo'");
  const bellCalls = [...openStop.matchAll(/sounds\.playGazeboBell\(\)/g)];
  assert.equal(bellCalls.length, 1, "openStop must ring the bell exactly once");
  // It is the same tiny bell — 3136 Hz, Web Audio, no file.
  assert.ok(sound.includes("GAZEBO_BELL_FREQUENCIES_HZ: [number, number, number] = [3136, 4704, 6272]"),
    "the bell must still be the tiny 3136 Hz bell");
  assert.ok(openStop.includes("sounds.prepareAudio()"),
    "the bell must be prepared in the tap, so it is actually heard on a phone");
  // No other stop rings it: the guard is the only bell call
  // in the opener, and no stop id other than gazebo appears
  // beside a bell call anywhere in the Map.
  assert.ok(!/playGazeboBell\(\)[\s\S]{0,80}id === "(alcohol|smoking|gambling|drugs|codependency|food|screens|wellbeing|longevity|cozy|garden)"/.test(openStop),
    "no other tree stop may ring the bell");
  // The bell is not rung for a plain diagram scroll or a
  // cottage tap — openStop is the only place the tree rings
  // it, and the cottage opener is separate.
  assert.ok(!src.slice(src.indexOf("const openMapCottage"), src.indexOf("const openMapCottage") + 400).includes("playGazeboBell"),
    "tapping the cottage must not ring the gazebo bell");
});

test("arriving at the gazebo from the top nav or a mindful break warms the audio in the tap, so the tree ring can be heard", () => {
  const openAt = src.indexOf("const openGazebo");
  assert.ok(openAt !== -1, "there must be an openGazebo opener");
  const opener = src.slice(openAt, openAt + 600);
  assert.ok(opener.includes("sounds.prepareAudio()"),
    "openGazebo must prepare the audio in its tap — a sound prepared outside a tap may stay silent on a phone, and the bell rings on arrival");
  assert.ok(!opener.includes("playGazeboBell"),
    "openGazebo itself must not ring the bell directly — the ring comes from the tree selection in openStop");
});
