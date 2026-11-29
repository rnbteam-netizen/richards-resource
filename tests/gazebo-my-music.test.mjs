// My music in the gazebo (Richard, 2026-11-29):
//   "Can I play my own music?" — yes, six slots, "My music 1"
//   to "My music 6", the visitor's own songs from their phone.
//   "Is there a save button?" — NO: choosing a song saves it
//   automatically on the visitor's own phone (IndexedDB, local
//   only), like Cozy Room photos save when you choose them.
//   Tap "My music 1", choose a song, done — it stays there
//   until they Clear/Remove it. No separate Save button.
// Source-level tests, plus the pure helpers in my-music.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { MY_MUSIC_COUNT, myMusicLabel, isMyMusicAudioFile } from "../client/src/my-music.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const myMusic = readFileSync(path.join(root, "client", "src", "my-music.ts"), "utf8");
// The gazebo stop in the Map — the figure with the pic, the
// caption, and the enlarged view. The slice runs to the end of
// the gazebo figure (the comment after it), not a fixed length.
const gazeboStart = src.indexOf('{open && stop.id === "gazebo"');
const gazeboEnd = src.indexOf("Gazebo pic is now above the stop button", gazeboStart);
const gazebo = src.slice(gazeboStart, gazeboEnd === -1 ? gazeboStart + 14000 : gazeboEnd);
const enlarged = gazebo.slice(gazebo.indexOf('aria-label="The gazebo, enlarged"'));
// The My music helpers live just before LifeGardenPage's
// return — state, file handling, play/stop, and the section
// renderer. Assertions about behaviour check that block.
const myMusicComment = src.indexOf("// My music in the gazebo (Richard, 2026-11-29)");
const myMusicBlock = src.slice(myMusicComment, src.indexOf("\n  return (", myMusicComment));

test("there are six My music slots, labelled exactly My music 1 to My music 6", () => {
  assert.equal(MY_MUSIC_COUNT, 6, "there must be six My music slots");
  assert.deepEqual(
    Array.from({ length: MY_MUSIC_COUNT }, (_, i) => myMusicLabel(i)),
    ["My music 1", "My music 2", "My music 3", "My music 4", "My music 5", "My music 6"],
    "the slots must be labelled exactly My music 1 to My music 6",
  );
  assert.ok(gazebo.includes("My music in the gazebo"), "the gazebo must have a My music section");
  assert.ok(src.includes("Array.from({ length: MY_MUSIC_COUNT }"), "the slots must be rendered from the six-slot count");
});

test("choosing a song saves it automatically — there is NO save button", () => {
  // Richard, 2026-11-29: "Is there a save button?" — no.
  // Choosing is the saving, like Cozy Room photos.
  assert.ok(src.includes("No save button needed"), "the gazebo must say plainly there is no save button");
  assert.ok(src.includes("choosing a song saves it on your phone"), "choosing must be explained as the saving");
  assert.ok(!gazebo.includes("Save my music"), "there must be no Save my music button");
  assert.ok(!gazebo.includes("Save music"), "there must be no Save music button");
  assert.ok(!gazebo.includes("Save song"), "there must be no Save song button");
  assert.ok(!myMusicBlock.includes("Save my music") && !myMusicBlock.includes(">Save<"), "the My music helpers must not build a Save button either");
  // After choosing, the visitor is told it is saved.
  assert.ok(src.includes("saved on your phone"), "choosing a song must say it is saved on your phone");
});

test("a slot chooses a song, then plays it, then stops it — and can be cleared", () => {
  assert.ok(gazebo.includes('type="file"'), "there must be a file picker for choosing a song");
  assert.ok(gazebo.includes('accept="audio/*"'), "the picker must ask for audio files only");
  assert.ok(src.includes("tap to choose a song"), "an empty slot must say tap to choose a song");
  assert.ok(src.includes("tap it again to play it or stop it"), "a filled slot must play on tap and stop on tap again");
  assert.ok(src.includes("Remove"), "a filled slot must have a Remove to empty it again");
  assert.ok(src.includes("Remove ${label}"), "the Remove must name the slot it empties");
  assert.ok(src.includes("toggleMyMusic(slot)"), "tapping a filled slot must toggle play/stop");
  assert.ok(src.includes("chooseMyMusicSlot(slot)"), "tapping an empty slot must open the picker");
});

test("one song at a time, and it stops when you leave the gazebo", () => {
  assert.ok(src.includes("One song at a time: My music stops a background tone"),
    "playing My music must stop a background tone");
  assert.ok(myMusicBlock.includes("stopMyMusic();"), "playing a background tone must stop My music");
  assert.ok(src.includes("myMusicAudioRef.current.pause()"), "leaving the gazebo must pause My music");
  assert.ok(src.includes("setMyMusicPlaying(null)"), "leaving the gazebo must clear the playing slot");
  assert.ok(src.includes("audio.onended = () => setMyMusicPlaying(null)"), "a song ending must clear the playing slot");
});

test("My music is local only — IndexedDB on this phone, nothing uploaded, no points", () => {
  assert.ok(myMusic.includes("indexedDB"), "songs must be kept in IndexedDB, not localStorage — audio files are too big for localStorage");
  assert.ok(!myMusic.includes("localStorage.getItem") && !myMusic.includes("localStorage.setItem"),
    "the music store must never read or write localStorage");
  assert.ok(!myMusic.includes("fetch("), "the music store must never fetch anything");
  assert.ok(!myMusic.includes("XMLHttpRequest"), "the music store must never upload anything");
  assert.ok(src.includes("Nothing is uploaded or sent anywhere"), "the gazebo must say nothing is uploaded or sent anywhere");
  assert.ok(src.includes("no points for choosing"), "the gazebo must not promise points for My music");
  assert.ok(!myMusicBlock.includes("award("), "My music must not award points");
});

test("the browser fallback says plainly when a song could not be kept", () => {
  assert.ok(src.includes("your browser could not keep this song, so it will play this visit only"),
    "a song the browser could not keep must be plainly marked this-visit-only");
  assert.ok(src.includes("Choose it again next time"), "a this-visit-only song must say to choose it again next time");
});

test("only audio files count as songs", () => {
  assert.ok(isMyMusicAudioFile({ type: "audio/mpeg", name: "song.mp3" }), "an audio/mpeg file must count");
  assert.ok(isMyMusicAudioFile({ type: "", name: "song.wav" }), "a .wav name must count even with no type");
  assert.ok(!isMyMusicAudioFile({ type: "image/jpeg", name: "photo.jpg" }), "a photo must not count as a song");
  assert.ok(!isMyMusicAudioFile({ type: "text/plain", name: "notes.txt" }), "a text file must not count as a song");
  assert.ok(src.includes("That file is not a song"), "a non-song must be refused plainly");
});

test("the background tones are unchanged, and the volume slider serves My music too", () => {
  assert.ok(gazebo.includes("Choose background tones in the gazebo"), "the background tones chooser must stay");
  assert.ok(gazebo.includes("Background tone ${i + 1}"), "the tones must still be numbered Background tone 1 to 3");
  assert.ok(gazebo.includes("Background tones volume"), "the volume slider must keep its label");
  assert.ok(gazebo.includes("It also sets the volume for My music"), "the slider must plainly say it also sets My music's volume");
});

test("My music is in the enlarged gazebo view too", () => {
  assert.ok(enlarged.includes("myMusicSection(true)"), "the enlarged view must render the My music section");
  assert.ok(enlarged.includes("It also sets the volume for My music"), "the enlarged volume must say it serves My music too");
});
