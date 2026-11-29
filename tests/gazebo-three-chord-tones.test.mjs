// Gazebo background tones, three slow chords (Richard,
// 2026-11-29): the six single-note tunes did not fit —
// "The notes seem disjointed and not melodic. Distraction.
// No flow to them. Maybe spaced too far apart." Tone 5 got
// too loud, and the tones were not soothing like the bell.
// So, Richard's choice (1 and 2 together): slow chords, not
// single notes — three notes together, held about five
// seconds, the next chord melting in as the last one fades,
// notes half a second apart, long fade, bell-like, quiet.
// Narrowed to three tones, for the visitor to tap any one
// of, anytime — there is no favourite to pick, no permanent
// choice. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const sound = readFileSync(path.join(root, "client", "src", "sound.ts"), "utf8");
const myMusic = readFileSync(path.join(root, "client", "src", "my-music.ts"), "utf8");
const gazeboStart = src.indexOf('{open && stop.id === "gazebo"');
const gazebo = src.slice(gazeboStart, gazeboStart + 16000);

test("there are exactly three background tones, numbered 1 to 3, never named", () => {
  assert.ok(sound.includes('export type GazeboMusicKind = "tone1" | "tone2" | "tone3";'),
    "the engine must list exactly three tone kinds");
  for (const id of ["tone1", "tone2", "tone3"]) {
    assert.ok(sound.includes(`{ id: "${id}" }`), `the tone list must include ${id}`);
  }
  assert.equal((sound.match(/\{ id: "/g) ?? []).length, 3, "there must be exactly three tones, no more");
  // The old six instrument tones are gone.
  for (const id of ["piano", "harp", "harmonica", "guitar", "violins", "oboe"]) {
    assert.ok(!sound.includes(`{ id: "${id}" }`), `the old tone ${id} must be gone`);
  }
  assert.ok(!sound.includes("Background tone 6"), "there must be no sixth tone anywhere in the engine");
  assert.ok(!sound.includes("Background tone 4"), "there must be no fourth tone anywhere in the engine");
  assert.ok(!sound.includes("Background tone 5"), "there must be no fifth tone anywhere in the engine");
  // The chooser renders the list from the engine, numbered.
  assert.ok(gazebo.includes("Choose background tones in the gazebo"), "the gazebo must have a background-tones chooser");
  assert.ok(gazebo.includes("GAZEBO_MUSIC_KINDS.map((kind, i)"), "the chooser must list the tones from the engine");
  assert.ok(gazebo.includes("Background tone ${i + 1}"), "the chooser must number the tones, not name them");
  assert.ok(!src.includes("Background tone 4"), "the app must not show a fourth tone");
  assert.ok(!src.includes("Background tone 5"), "the app must not show a fifth tone");
  assert.ok(!src.includes("Background tone 6"), "the app must not show a sixth tone");
});

test("each tone is a slow chord progression, not single notes one after another", () => {
  assert.ok(sound.includes("export function gazeboMusicChords(kind: GazeboMusicKind): GazeboMusicChord[]"),
    "each tone must be a list of chords");
  assert.ok(sound.includes("export type GazeboMusicChord = { frequenciesHz: number[]; startMs: number; durationMs: number }"),
    "a chord must carry several frequencies at once, not one note");
  // Four chords a tone, three notes a chord.
  const chords = sound.slice(sound.indexOf("export function gazeboMusicChords"), sound.indexOf("export function gazeboMusicVoice"));
  const chordRows = [...chords.matchAll(/\["[^"]+", "[^"]+", "[^"]+"\]/g)];
  assert.equal(chordRows.length, 12, "there must be twelve chords in total — four per tone, three notes each");
  // The three progressions are genuinely different: warm C
  // major, soft low F major, gentle lift G major.
  assert.ok(chords.includes('["C4", "E4", "G4"]'), "tone 1 must open on a C major chord");
  assert.ok(chords.includes('["A3", "C4", "E4"]'), "tone 1 must move to A minor");
  assert.ok(chords.includes('["F3", "A3", "C4"]'), "tone 2 must open on an F major chord");
  assert.ok(chords.includes('["Bb3", "D4", "F4"]'), "tone 2 must move through B flat");
  assert.ok(chords.includes('["G3", "B3", "D4"]'), "tone 3 must open on a G major chord");
  assert.ok(chords.includes('["D4", "FSharp4", "A4"]'), "tone 3 must move to a D major chord");
  // The new chord notes are in the frequency table.
  assert.ok(sound.includes("F3: 174.61"), "the table must have F3 for the low chords");
  assert.ok(sound.includes("Bb3: 233.08"), "the table must have B flat for tone 2");
  assert.ok(sound.includes("FSharp4: 369.99"), "the table must have F sharp for tone 3");
  // The old single-note phrase model is gone.
  assert.ok(!sound.includes("gazeboMusicPhrase"), "the old single-note phrase function must be gone");
  assert.ok(!sound.includes("GazeboMusicNote"), "the old single-note type must be gone");
});

test("the chords are close together, held long, with a long fade — no disjointed jump", () => {
  // A chord every 5 seconds, its notes half a second apart,
  // each note ringing 5.5 seconds, so a chord is still fading
  // as the next one begins.
  assert.ok(sound.includes("GAZEBO_CHORD_MS = 5000"), "a chord must start every 5 seconds");
  assert.ok(sound.includes("GAZEBO_CHORD_NOTE_STAGGER_MS = 500"), "a chord's notes must start half a second apart");
  assert.ok(sound.includes("GAZEBO_CHORD_NOTE_DURATION_MS = 5500"), "each note must ring for about 5.5 seconds");
  assert.ok(sound.includes("GAZEBO_MUSIC_LOOP_MS = 20000"), "the four-chord phrase must loop every 20 seconds");
  assert.ok(!sound.includes("GAZEBO_MUSIC_LOOP_MS = 15000"), "the old 15-second loop must be gone");
  // A slow attack, not a sharp strike: the chord note rises
  // over about 0.4 seconds, then fades long.
  assert.ok(sound.includes("linearRampToValueAtTime(volume, startAt + 0.4)"), "a chord note must rise slowly, about 0.4 seconds");
  assert.ok(sound.includes("private playChordNote("), "chord notes must have their own soft player");
});

test("the tones are quiet — well below the old Tone 5, which got too loud", () => {
  // Old Tone 5 was violins at gain 0.16, plus a soft octave
  // above. The new voice is one sine at 0.06 a note.
  assert.ok(sound.includes('return { type: "sine", gain: 0.06 };'), "the chord voice must be a soft sine at gain 0.06");
  assert.ok(!sound.includes('gain: 0.16'), "no tone may keep the old loud gain 0.16");
  assert.ok(!sound.includes('gain: 0.18'), "no tone may keep the old loud gain 0.18");
  assert.ok(!sound.includes("frequencyHz * 2"), "no tone may add a loud octave above any more");
  assert.ok(!sound.includes('type: "sawtooth"'), "no tone may be reedy sawtooth any more");
  // The volume slider still caps at 0.4, default 0.22.
  assert.ok(sound.includes("GAZEBO_MUSIC_VOLUME_DEFAULT = 0.22"), "the tones must still play at 0.22 by default");
  assert.ok(sound.includes("GAZEBO_MUSIC_VOLUME_MAX = 0.4"), "the tones volume must still top out at 0.4");
});

test("the visitor taps any one of the three, anytime — no favourite to pick", () => {
  // Tap to play, tap again to stop, switch anytime: the same
  // chooser behaviour as before, just three tones now.
  assert.ok(gazebo.includes("tap it again to stop") || gazebo.includes("tap it again, or leave the gazebo, to stop"),
    "the chooser must say tapping the playing tone again stops it");
  assert.ok(gazebo.includes("Playing background tone"), "the chooser must show which tone is playing");
  // No favourite anywhere in the gazebo: no setting, no
  // saved favourite, no "pick your favourite". (Comments
  // explaining that are stripped first, so the test checks
  // the code, not its own explanation.)
  const soundCode = sound.replace(/^\/\/.*$/gm, "");
  assert.ok(!gazebo.toLowerCase().includes("favourite"), "the gazebo must not ask for a favourite");
  assert.ok(!gazebo.toLowerCase().includes("favorite"), "the gazebo must not ask for a favorite");
  assert.ok(!soundCode.toLowerCase().includes("favourite"), "the sound engine must not store a favourite");
  assert.ok(!soundCode.toLowerCase().includes("favorite"), "the sound engine must not store a favorite");
});

test("the bell and My music are unchanged — only the background tones changed", () => {
  assert.ok(sound.includes("GAZEBO_BELL_FREQUENCIES_HZ: [number, number, number] = [2093, 3136, 4186]"),
    "the tiny bell must still strike at 2093 Hz");
  assert.ok(sound.includes("GAZEBO_BELL_GAIN = 0.07"), "the bell must stay soft");
  assert.ok(myMusic.includes("MY_MUSIC_COUNT"), "My music must still be there");
  assert.ok(src.includes("My music 1") || src.includes("myMusicLabel"), "the six My music slots must still be there");
  assert.ok(gazebo.includes("My music"), "the gazebo must still offer My music alongside the tones");
  assert.ok(gazebo.includes("Background tones volume"), "the volume slider must stay, serving tones and My music");
});
