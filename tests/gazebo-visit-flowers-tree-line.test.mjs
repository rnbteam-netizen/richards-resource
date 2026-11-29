// My Life Garden Pathway — flowers along the gazebo path
// after a visit, and Richard's tree line (Richard,
// 2026-11-29): "Any chance we could add flowers to the
// Gazebo path from the beautiful cottage after a visit?
// Maybe two on each side of the path? And maybe we should
// be more obvious, in writing, on the tree. 'Flowers spring
// forth, upon your path, as your journey proceeds'"
// Source-level tests. The flowers live on the Map diagram
// (SVG), not on the static garden first pic — that picture
// cannot change, and is untouched here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const garden = src.slice(src.indexOf("const LIFE_GARDEN_ITEMS"), src.indexOf("function HomePage("));
const map = src.slice(src.indexOf("function GardenMapPage("), src.indexOf("function CozyRoomPage("));
const strip = src.slice(src.indexOf("function GardenPathStrip"), src.indexOf("function LifeGardenPage("));
const treeLine = "Flowers spring forth, upon your path, as your journey proceeds";

test("the tree line is Richard's words, verbatim, on the tree and on the Map", () => {
  assert.ok(src.includes(`"${treeLine}"`), "the tree line must appear verbatim in the code");
  assert.ok(map.includes("GARDEN_TREE_LINE"), "the Map must show the tree line, from the shared wording");
  assert.ok(strip.includes("GARDEN_TREE_LINE"), "the progress tree must show the tree line too");
  assert.ok(map.includes(treeLine) || map.includes("GARDEN_TREE_LINE"), "the Map page must carry the tree line");
  // The Map cottage caption is unchanged.
  assert.ok(map.includes("Your cottage — where every path begins, warm and cozy from the get-go."), "the Map cottage caption must stay exactly as it is");
});

test("four gazebo visit flowers — two on each side of the gazebo path", () => {
  assert.ok(garden.includes("GAZEBO_VISIT_FLOWERS"), "there must be a gazebo visit-flowers list");
  const list = garden.slice(garden.indexOf("const GAZEBO_VISIT_FLOWERS"), garden.indexOf("function gardenGazeboVisitFlowers"));
  // Four spots, two on the outer side of the branch and two on
  // the inner side toward the trunk.
  assert.ok(list.includes("{ x: 154, y: 78"), "a visit flower must sit on the outer side, high on the path");
  assert.ok(list.includes("{ x: 137, y: 101"), "a visit flower must sit on the outer side, low on the path");
  assert.ok(list.includes("{ x: 183, y: 93"), "a visit flower must sit on the inner side, high on the path");
  assert.ok(list.includes("{ x: 157, y: 137"), "a visit flower must sit on the inner side, low on the path");
  assert.ok(map.includes("Flowers along the gazebo pathway after a visit — two on each side"), "the Map must draw the visit flowers as a group, two on each side");
  assert.ok(map.includes("gazeboVisitFlowers"), "the Map must draw the gazebo visit flowers");
  assert.ok(map.includes("GardenMapFlower"), "the visit flowers must be drawn with the GardenMapFlower component, in the SVG — no image");
});

test("the visit flowers come after a visit — none before one, all four after one", () => {
  assert.ok(garden.includes("function gardenGazeboVisitFlowers"), "there must be a helper that works out the gazebo visit flowers");
  const helper = garden.slice(garden.indexOf("function gardenGazeboVisitFlowers"), garden.indexOf("// One small flower on the Map"));
  assert.ok(helper.includes("visits.count < 1"), "with no visit yet, the helper must return no flowers");
  assert.ok(helper.includes("return [];"), "with no visit yet, the helper must return an empty list");
  assert.ok(helper.includes("f.milestoneIndex == null || f.milestoneIndex >= gazeboMilestoneCount"), "a visit flower must not be drawn twice where its milestone flower is already open");
  // The Map gets the visits from the garden page, which records
  // a visit once when the garden opens — re-tapping Site Map
  // records no extra visit.
  assert.ok(garden.includes("visits={visits}"), "the garden must pass its recorded visits to the Map");
  assert.ok(map.includes("visits?: GardenVisits"), "the Map must take the visits as a prop");
  assert.ok(map.includes("loadLifeGardenVisits()"), "the Map must fall back to the visits saved on this phone");
  assert.ok(map.includes("After a visit, four flowers spring forth along the gazebo path — two on each side."), "the Map must say plainly, in writing, that four flowers spring forth after a visit, two on each side");
});

test("the other paths are untouched, and the static garden pic is untouched", () => {
  // The milestone flower logic is unchanged: a quit-date path
  // still grows one flower per milestone, any other path still
  // blooms from what is already true there.
  assert.ok(garden.includes("function gardenMapBranchFlowerCount"), "the milestone flower count must still be there, unchanged");
  assert.ok(garden.includes("gardenMilestonesReached(-until).length"), "a quit-date path must still grow one flower per milestone");
  // The gazebo's own item is unchanged.
  assert.ok(garden.includes('"I take a quiet moment"'), "the gazebo's quiet-moment item must stay as it is");
  // The static first pic is still the same flipped image, with
  // no new flowers drawn on it.
  assert.ok(garden.includes('src={myLifeGarden}'), "the garden first pic must still be the same image");
  // No points are awarded for a visit flower.
  assert.ok(!map.includes("award("), "the Map must not award points for the visit flowers");
});
