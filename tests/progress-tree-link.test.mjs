// Progress tree link in the strip (Richard, 2026-11-29,
// with a screenshot of the strip): "Please add a link to
// the progress tree here for the navigationally challenged,
// like me" — the "See the Map" button below the strip was
// buried under the spirit-guide section, so he never
// reached it. The strip now carries its own plain link,
// "See my progress tree →", right under the tree line,
// before the patch list — it opens the full tree, the real
// Map page, at the top. The strip's own words must never
// say "map" (site-map.test.mjs), so the link is worded in
// Richard's own "progress tree" words, and the opener is
// passed in as onSeeTree. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const strip = src.slice(src.indexOf("function GardenPathStrip"), src.indexOf("/* ---------- My Life Garden Pathway — flower pots"));
const garden = src.slice(src.indexOf("function LifeGardenPage("), src.indexOf("function HomePage("));

test("the progress tree strip carries a plain See my progress tree link", () => {
  assert.ok(strip.includes("See my progress tree →"), "the strip must offer a See my progress tree link, in plain words");
  assert.ok(strip.includes('aria-label="See my progress tree — the full tree, with your paths, flowers and milestones"'), "the link must say plainly where it goes");
  assert.ok(strip.includes("Your full tree — your paths, flowers and milestones, all in one place."), "the link must explain it is the full tree, all in one place");
  // A real button, full width, not a tiny icon only.
  const at = strip.indexOf("See my progress tree →");
  assert.ok(strip.slice(at - 600, at).includes("<button"), "the link must be a real button");
  assert.ok(strip.slice(at - 600, at).includes("w-full"), "the link button must be full width, easy to tap");
});

test("the link sits right under the tree line, before the patch list", () => {
  const treeLineAt = strip.indexOf("GARDEN_TREE_LINE");
  const linkAt = strip.indexOf("See my progress tree →");
  const listAt = strip.indexOf("<ul");
  assert.ok(treeLineAt !== -1 && linkAt !== -1 && listAt !== -1, "the strip must have a tree line, the link, and the patch list");
  assert.ok(treeLineAt < linkAt && linkAt < listAt, "the link must come right after the tree line and before the 13 patch list, so it is seen without scrolling through the patches");
});

test("tapping the link opens the full tree, at the top", () => {
  // The strip takes the opener as a prop and calls it on tap.
  assert.ok(strip.includes("onSeeTree?: () => void"), "GardenPathStrip must take an onSeeTree opener prop");
  assert.ok(strip.includes("onClick={onSeeTree}"), "tapping the link must call onSeeTree");
  // The garden wires it to the real Map view, at the top.
  assert.ok(garden.includes("<GardenPathStrip checked={checked} visits={visits} onSeeTree={"), "the garden must pass onSeeTree into the strip");
  const at = garden.indexOf("onSeeTree={() => {");
  assert.ok(at !== -1, "the garden must wire onSeeTree to an opener");
  assert.ok(garden.slice(at, at + 200).includes('setView("map")'), "the strip link must open the Map view");
  assert.ok(garden.slice(at, at + 200).includes("scrollTo(0, 0)"), "the strip link must scroll to the top, so the full tree pops up at its heading");
});

test("the strip still never calls itself a map", () => {
  assert.ok(strip.includes("Your progress tree, from the cottage steps"), "the strip must keep its own title");
  assert.ok(!strip.includes("See the Map"), "the strip must not carry a See the Map button");
  assert.ok(!strip.replace(/\.map\(/g, "").toLowerCase().includes("map"), "the progress tree must not be called a map anywhere in its own words");
});
