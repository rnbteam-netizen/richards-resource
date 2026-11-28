// Spirit guide — no religious examples (Richard, 2026-11-28):
//   "M we need to try and not offend anyone and I'm sure we've
//   (I) left off a diety or two, per my quote. Can we please just
//   say, 'type your guide in your own words or leave it blank' …
//   can we please remove religious choices. My bad."
// The line under "Or choose my own guide" must be Richard's exact
// words, and no deity name may appear as an example anywhere in
// the guide section or its search entry. A visitor can still type
// anything in their own words — including a religious name if they
// choose — we just do not list or suggest any. The "friend" issue
// is explicitly left for now: the summary "walks beside you,
// friend." is NOT changed here. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { searchApp, SEARCH_INDEX } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const searchSrc = readFileSync(path.join(root, "client", "src", "search.ts"), "utf8");
const companions = src.slice(src.indexOf("/* ---------- My Life Garden Pathway — your name & spirit guide"), src.indexOf("/* ---------- My Life Garden Pathway — path expansion & weeds to flowers"));

test("the guide section uses Richard's exact line, in his words", () => {
  assert.ok(companions.includes("Or choose my own guide"), "the 'My own guide' heading must stay");
  assert.ok(companions.includes("Type your guide in your own words or leave it blank"), "the line must be Richard's exact words");
  assert.ok(companions.includes("Type your own guide"), "the placeholder must stay 'Type your own guide'");
  assert.ok(companions.includes("Save my guide"), "the Save my guide button must stay");
});

test("no religious example is listed in the guide section", () => {
  for (const name of ["Jesus", "Mohammed", "Krishna"]) {
    assert.ok(!companions.includes(name), `the guide section must not list ${name}`);
  }
  // "God" appears once elsewhere in the whole app — the Serenity
  // Prayer, unrelated copy — but not in the guide section.
  assert.ok(!companions.includes("God"), "the guide section must not list God either");
  assert.ok(!companions.includes("Type who walks beside you"), "the old line with religious examples must be gone");
  assert.ok(!companions.includes("No list, no doctrine"), "the old 'no list, no doctrine' line went with the examples");
});

test("no religious example is listed in the spirit guide search entry", () => {
  const entry = SEARCH_INDEX.find((e) => e.id === "spirit-guide");
  assert.ok(entry, "the search index must still have a spirit-guide entry");
  for (const word of ["jesus", "god", "mohammed", "krishna"]) {
    assert.ok(!entry.keywords.toLowerCase().includes(word), `the search keywords must not list ${word}`);
    assert.ok(!entry.snippet.toLowerCase().includes(word), `the search snippet must not list ${word}`);
  }
  assert.ok(!searchSrc.toLowerCase().includes("jesus"), "search.ts must not mention Jesus at all");
  assert.ok(!searchSrc.toLowerCase().includes("mohammed"), "search.ts must not mention Mohammed at all");
  assert.ok(!searchSrc.toLowerCase().includes("krishna"), "search.ts must not mention Krishna at all");
});

test("the spirit guide itself is still there — animals, custom fill-in, friend left alone", () => {
  assert.ok(companions.includes("Pick a spirit guide"), "the eight-animal picker must stay");
  assert.equal((companions.match(/label: "/g) ?? []).length, 8, "there must still be exactly eight animal spirit guides");
  assert.ok(companions.includes("custom:"), "a custom guide must still be stored as custom:<name>");
  assert.ok(companions.includes("Clear"), "the custom guide must still have a Clear button");
  // Richard: leave the friend issue for now — the summary still
  // says the guide "walks beside you, friend."
  assert.ok(companions.includes("walks beside you, ${displayName}."), "the summary must still address the visitor by name or friend, unchanged");
  assert.ok(companions.includes("leave it blank and stay “friend”"), "the blank-name instruction must still explain that blank means friend");
});

test("searching spirit still finds Your spirit guide first", () => {
  assert.equal(searchApp("spirit")[0].id, "spirit-guide", "searching “spirit” must rank the spirit guide first");
  assert.equal(searchApp("spirit guide")[0].id, "spirit-guide", "searching “spirit guide” must rank the spirit guide first");
  assert.equal(searchApp("Spirit")[0].id, "spirit-guide", "searching “Spirit” must rank the spirit guide first");
  assert.ok(searchApp("owl").some((r) => r.id === "spirit-guide"), "searching “owl” must still find the spirit guide");
});
