// Cozy Room music + "See my photos" (Richard, 2026-11-29):
//   "Would be nice to add the same tone and music choices to
//   the warm and cozy room, without blocking the view. It's a
//   beautiful room. Frankly I wish the picture of Brian and I
//   standing on the rim of the grand canyon didn't block the
//   view. I don't know... Maybe a small dot (button) says see
//   my pics. Like the see my books."
// And the bell, separately: "it was a tiny bell in my yoga
// class and higher pitched" — raised to 3136 Hz.
// Source-level tests. The Cozy Room gets the same three slow
// chord background tones and the same My music 1–6 as the
// gazebo, in a section below the picture, never over it, so
// the room stays clear. The photos move behind a little
// "See my photos" button — off to start with, tap to see
// them, tap again to hide them. Nothing is deleted, nothing
// is uploaded, no points.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const sound = readFileSync(path.join(root, "client", "src", "sound.ts"), "utf8");
const room = src.slice(src.indexOf("function CozyRoomPage("), src.indexOf("function HomePage("));
const visual = src.slice(src.indexOf("function CozyRoomVisual"), src.indexOf("function CozyRoomPage("));

test("the Cozy Room has the same three background tones as the gazebo, below the picture", () => {
  assert.ok(room.includes('Section title="Music in the Cozy Room"'), "the Cozy Room must have a Music section");
  assert.ok(room.includes("Choose background tones in the Cozy Room"), "the Cozy Room must offer the background tones by name");
  assert.ok(room.includes("GAZEBO_MUSIC_KINDS.map"), "the Cozy Room must offer the same three tones as the gazebo, not a second list");
  assert.ok(room.includes("Play background tone ${i + 1} in the Cozy Room"), "a tone in the Cozy Room must say it plays in the Cozy Room");
  assert.ok(room.includes("tap it again, or leave the Cozy Room, to stop"), "a tone in the Cozy Room must stop on tap or on leaving");
  assert.ok(room.includes("chooseCozyMusic"), "tapping a tone in the Cozy Room must play it through the same engine");
  assert.ok(room.includes("sounds.startGazeboMusic(kind)"), "a Cozy Room tone must play through the same Web Audio engine as the gazebo");
  // Below the picture, never over it: the music section lives
  // after the picture frames section, in the page flow — no
  // absolute overlay over the room picture.
  const musicAt = room.indexOf('Section title="Music in the Cozy Room"');
  const framesAt = room.indexOf('Section title="Your picture frames"');
  assert.ok(framesAt !== -1 && musicAt > framesAt, "the music must sit below the room and the photos, in the page flow, not over the picture");
  assert.ok(!room.slice(musicAt).includes("absolute"), "the music controls must not be absolutely positioned over the room");
});

test("the Cozy Room has the same My music 1–6, sharing the songs kept on this phone", () => {
  assert.ok(room.includes("My music in the Cozy Room"), "the Cozy Room must have My music");
  assert.ok(room.includes("MY_MUSIC_COUNT"), "the Cozy Room must offer the same six My music slots");
  assert.ok(room.includes("loadMyMusicSongs"), "the Cozy Room must load the same songs kept on this phone — a song chosen in the gazebo plays here too");
  assert.ok(room.includes("saveMyMusicSong"), "choosing a song in the Cozy Room must save it on this phone, like the gazebo");
  assert.ok(room.includes("No save button needed"), "the Cozy Room must say plainly there is no save button — choosing is the saving");
  assert.ok(room.includes("Nothing is uploaded or sent anywhere"), "My music in the Cozy Room must say plainly nothing is uploaded");
  assert.ok(room.includes('accept="audio/*"'), "the Cozy Room song picker must accept songs only");
  assert.ok(room.includes("That file is not a song"), "a non-song in the Cozy Room must be refused plainly");
});

test("music stops when you leave the Cozy Room, and one song at a time", () => {
  assert.ok(room.includes("sounds.stopGazeboMusic()"), "leaving the Cozy Room must stop a tone");
  assert.ok(room.includes("cozyMyMusicAudioRef.current.pause()"), "leaving the Cozy Room must stop My music too");
  // One at a time, both ways: a tone stops My music, and My
  // music stops a tone.
  const chooseAt = room.indexOf("const chooseCozyMusic");
  assert.ok(chooseAt !== -1 && room.slice(chooseAt, chooseAt + 600).includes("stopCozyMyMusic()"), "playing a tone in the Cozy Room must stop My music");
  const toggleAt = room.indexOf("function toggleCozyMyMusic");
  assert.ok(toggleAt !== -1 && room.slice(toggleAt, toggleAt + 900).includes("sounds.stopGazeboMusic()"), "playing My music in the Cozy Room must stop a tone");
  assert.ok(room.includes("Background tones volume"), "the Cozy Room must have its own volume slider for the tones");
  assert.ok(room.includes("cozy-music-volume"), "the Cozy Room volume slider must be its own control");
});

test("\"See my photos\": a little button, photos behind it, room clear first", () => {
  assert.ok(room.includes("See my photos"), "the Cozy Room must have a little See my photos button");
  assert.ok(room.includes("Hide my photos"), "tapping it again must hide the photos and show the room clear");
  assert.ok(room.includes("aria-pressed={showPhotos}"), "the button must say whether the photos are showing");
  assert.ok(room.includes("const [showPhotos, setShowPhotos] = useState(false)"), "the photos must be hidden to start with — the room first");
  // The frames section only renders when the visitor asked.
  assert.ok(room.includes("{showPhotos && ("), "the picture frames section must only show when See my photos is on");
  // The room picture itself is clear first: the frame overlays
  // are gated by the same switch, in the main view and enlarged.
  assert.ok(visual.includes("showFrames"), "the room visual must take a showFrames switch");
  assert.ok(visual.includes("showFrames && frames.map"), "the frames over the room picture must only render when the photos are asked for");
  assert.ok(room.includes("showFrames={showPhotos}"), "the Cozy Room page must pass its photo switch to the room picture");
  assert.ok(room.split("showFrames={showPhotos}").length - 1 >= 2, "both the room picture and the enlarged view must hide the frames until asked");
  // Nothing deleted: the photos are still kept, under the same
  // key, and still removable — they are only hidden, not gone.
  // (The key lives just before the Cozy Room page, so check the
  // whole source, not the page slice.)
  assert.ok(src.includes("richards-resource:life-garden:frames:v1"), "the photos must still be kept under their own key");
  assert.ok(room.includes("Remove photo"), "a shown photo must still be removable");
  assert.ok(room.includes("Your picture frames"), "the frames section must still exist, behind the button");
});

test("the bell is the higher tiny yoga bell, and the Cozy Room adds no points and no upload", () => {
  assert.ok(sound.includes("GAZEBO_BELL_FREQUENCIES_HZ: [number, number, number] = [3136, 4704, 6272]"),
    "the bell must be the higher tiny yoga bell — 3136 Hz, harmonics 4704 and 6272 Hz");
  assert.ok(sound.includes("GAZEBO_BELL_GAIN = 0.07"), "the higher bell must stay soft — same gain, not louder");
  assert.ok(!room.includes("award("), "music and photos in the Cozy Room must not award points");
  assert.ok(!room.includes("fetch("), "the Cozy Room music and photos must not fetch or upload anything");
});
