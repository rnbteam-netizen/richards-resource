// Gazebo background tones, faster + no instrument labels, and
// spirit guide search (Richard, 2026-11-28):
//   1. "Let's please speed up the sound a bit and refer to it
//      as background tones."
//   2. "We're removing all the instrument labels correct?" —
//      YES: no Soft piano, no Harp, no Harmonica, no Acoustic
//      guitar, no Violins, no Oboe anywhere the visitor can
//      see — only "background tones", numbered 1 to 3 (three
//      slow chords from 2026-11-29, replacing the six tunes).
//   3. "Searching for Spirit or spirit guide doesn't get a
//      hit." — it must now find Your spirit guide first.
// Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { searchApp, SEARCH_INDEX } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const sound = readFileSync(path.join(root, "client", "src", "sound.ts"), "utf8");
const gazeboStart = src.indexOf('{open && stop.id === "gazebo"');
const gazebo = src.slice(gazeboStart, gazeboStart + 16000);
const enlarged = gazebo.slice(gazebo.indexOf('aria-label="The gazebo, enlarged"'));
const searchBox = src.slice(src.indexOf("function SearchBox("), src.indexOf("/* ---------- My Muse"));
const app = src.slice(src.indexOf("export function App()"));

test("the background tones are slow chords — a chord every 5 seconds, notes half a second apart", () => {
  // The six single-note tunes were disjointed, not melodic,
  // no flow, spaced too far apart (Richard, 2026-11-29).
  // Now: four chords a tone, a chord every 5 seconds, its
  // notes half a second apart, each ringing 5.5 seconds, so
  // one chord melts into the next. The phrase loops every
  // 20 seconds, not 15.
  assert.ok(sound.includes("GAZEBO_MUSIC_LOOP_MS = 20000"), "the phrase must loop about every 20 seconds now");
  assert.ok(!sound.includes("GAZEBO_MUSIC_LOOP_MS = 15000"), "the old 15-second loop must be gone");
  assert.ok(sound.includes("GAZEBO_CHORD_MS = 5000"), "a chord must start every 5 seconds");
  assert.ok(sound.includes("GAZEBO_CHORD_NOTE_STAGGER_MS = 500"), "a chord's notes must start half a second apart");
  assert.ok(sound.includes("GAZEBO_CHORD_NOTE_DURATION_MS = 5500"), "each note must ring for about 5.5 seconds");
  assert.ok(sound.includes("export function gazeboMusicChords"), "the tones must be chords now, not single-note phrases");
  assert.ok(!sound.includes("gazeboMusicPhrase"), "the old single-note phrase function must be gone");
});

test("the gazebo calls it background tones, not music, and shows no instrument labels", () => {
  assert.ok(gazebo.includes("Choose background tones in the gazebo"), "the chooser must be titled background tones");
  assert.ok(gazebo.includes("Original tones, made here for the gazebo — soft and slow."), "the chooser must say tones, made here, soft and slow");
  assert.ok(gazebo.includes("Background tones volume"), "the volume must be labelled background tones volume");
  // Numbered only, in the panel and in the enlarged view.
  assert.ok(gazebo.includes("Background tone ${i + 1} — playing, tap to stop"), "a playing tone must be numbered, not named");
  assert.ok(enlarged.includes("Background tone ${i + 1}"), "the enlarged chooser must number the tones too");
  // Zero instrument labels anywhere the visitor can see in
  // the gazebo — panel, enlarged view, volume, playing line.
  for (const label of ["Soft piano", "Harp", "Harmonica", "Acoustic guitar", "Violins", "Oboe"]) {
    assert.ok(!gazebo.includes(label), `the gazebo must not show the instrument label ${label}`);
  }
  assert.ok(!gazebo.includes("Choose music in the gazebo"), "the old music heading must be gone");
  assert.ok(!gazebo.includes("Gazebo music volume"), "the old music volume label must be gone");
  // The three distinct chord progressions are still underneath —
  // different keys and moods — only the names are gone.
  assert.ok(sound.includes("GAZEBO_MUSIC_LOOP_MS = 20000"), "the three tones must still loop");
  assert.ok(sound.includes('return { type: "sine", gain: 0.06 };'), "the three tones must share one soft bell-like voice, quiet");
});

test("the bell is unchanged — still the higher 3136 Hz bell Richard liked", () => {
  assert.ok(sound.includes("GAZEBO_BELL_FREQUENCIES_HZ: [number, number, number] = [3136, 4704, 6272]"),
    "the tiny bell must still strike at 3136 Hz");
  assert.ok(sound.includes("GAZEBO_BELL_GAIN = 0.07"), "the bell must stay soft");
});

test("the search index has a dedicated spirit guide entry", () => {
  const entry = SEARCH_INDEX.find((e) => e.id === "spirit-guide");
  assert.ok(entry, "the search index must have a spirit-guide entry");
  assert.equal(entry.title, "Your spirit guide", "the search result must be titled Your spirit guide");
  assert.ok(entry.openSpiritGuide, "the spirit guide entry must open the garden, not a tab");
  assert.ok(entry.keywords.includes("spirit"), "the keywords must include spirit");
  assert.ok(entry.keywords.includes("guide"), "the keywords must include guide");
  for (const word of ["owl", "robin", "turtle", "butterfly", "deer", "bear", "dog", "cat"]) {
    assert.ok(entry.keywords.includes(word), `the keywords must include the ${word} guide`);
  }
  // Richard, 2026-11-28: remove religious choices — no deity
  // names in the search keywords or snippet either, so search
  // does not surface religious examples.
  for (const word of ["jesus", "god", "mohammed", "krishna"]) {
    assert.ok(!entry.keywords.includes(word), `the keywords must not list the religious example ${word}`);
    assert.ok(!entry.snippet.includes(word), `the snippet must not list the religious example ${word}`);
  }
  assert.ok(entry.snippet.toLowerCase().includes("type your own guide in your own words or leave it blank"), "the snippet must use Richard's exact line");
  assert.ok(entry.snippet.includes("Your name & your spirit guide"), "the snippet must name the garden section");
});

test("searching spirit or spirit guide returns the spirit guide first", () => {
  assert.equal(searchApp("spirit")[0].id, "spirit-guide", "searching “spirit” must rank the spirit guide first");
  assert.equal(searchApp("spirit guide")[0].id, "spirit-guide", "searching “spirit guide” must rank the spirit guide first");
  assert.equal(searchApp("Spirit")[0].id, "spirit-guide", "searching “Spirit” must rank the spirit guide first");
  assert.equal(searchApp("spirit")[0].openSpiritGuide, true, "the spirit guide result must carry the openSpiritGuide flag");
  assert.ok(!searchApp("jesus").some((r) => r.id === "spirit-guide"), "searching “jesus” must no longer find the spirit guide — religious examples are removed");
  assert.ok(searchApp("owl").some((r) => r.id === "spirit-guide"), "searching “owl” must find the spirit guide");
});

test("the search box routes a spirit guide result to the garden's guide section", () => {
  assert.ok(searchBox.includes("onOpenSpiritGuide"), "the search box must take a spirit-guide opener");
  assert.ok(searchBox.includes("if (r.openSpiritGuide && onOpenSpiritGuide)"), "a spirit guide search result must open the garden, not a tab");
  assert.ok(searchBox.includes('"Garden →"'), "a spirit guide search result must be labelled as the garden");
  assert.ok(app.includes("onOpenSpiritGuide={openSpiritGuide}"), "the App must wire the search box to openSpiritGuide");
  assert.ok(app.includes("const openSpiritGuide = () =>"), "there must be an openSpiritGuide opener in the App");
  assert.ok(app.includes("setSpiritGuideRequest((n) => n + 1)"), "opening the spirit guide must bump the guide request, so the garden scrolls to it");
  assert.ok(app.includes('guideRequest={spiritGuideRequest}'), "the garden must receive the guide request");
  // The id and the scroll live in LifeGardenPage, which is
  // defined before the App in the file — check the whole source.
  assert.ok(src.includes('id="spirit-guide"'), "the garden must mark the name & spirit guide section to scroll to");
  assert.ok(src.includes('document.getElementById("spirit-guide")'), "the garden must scroll to the spirit guide section on a search request");
});
