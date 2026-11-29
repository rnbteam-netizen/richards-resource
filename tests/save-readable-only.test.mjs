// Save readable only (Richard, 2026-11-29, with a screenshot of the
// section): "Save data to my phone, shows code. Not sure that's in
// our best interest" — then "Lets save readable only". The old
// "Save my data to my phone" button saved a backup file (JSON); open
// it and it looks like code. That button is gone. One button only:
// "Save a readable copy to my phone", plain text you can read, same
// content (plans, logs, points totals, day marks), as a .txt file.
// There is deliberately NO Restore button (see the comment above the
// save section): the file is the visitor's own copy to keep, not a
// promise the app can't keep — removing the JSON export breaks no
// restore, because there never was one. Source-level tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const section = src.slice(
  src.indexOf("function YourDataSection"),
  src.indexOf("function TabPointsChip"),
);

test("the JSON backup is gone from the save section — readable only", () => {
  assert.ok(!section.includes("saveJson"), "the JSON save handler must be gone");
  assert.ok(!section.includes("buildBackup"), "the JSON backup builder must be gone");
  assert.ok(!section.includes(".json"), "no .json file may be offered in the save section");
  assert.ok(!section.includes("JSON"), "no JSON wording may appear in the save section");
  assert.ok(!section.includes("Save a readable copy instead"), "there is no second button any more, so no 'instead'");
  assert.ok(!section.includes("The first button"), "no first-button / second-button wording");
  assert.ok(!section.includes("The second"), "no first-button / second-button wording");
});

test("one plain button: Save a readable copy to my phone, full width", () => {
  assert.ok(section.includes("Save a readable copy to my phone"), "the one button must be 'Save a readable copy to my phone'");
  const at = section.indexOf("Save a readable copy to my phone");
  assert.ok(section.slice(at - 600, at).includes("<button"), "the readable copy must be a real button");
  assert.ok(section.slice(at - 600, at).includes("w-full"), "the button must be full width, easy to tap");
  assert.ok(section.slice(at - 600, at).includes("onClick={saveReadable}"), "the button must save the readable copy");
  assert.equal(section.match(/<button/g)?.length, 1, "exactly one button in the save section");
});

test("the saved file is plain text, same content, and the wording says so", () => {
  assert.ok(section.includes("richards-resource-backup-${localDay()}.txt"), "the saved file must be a .txt file");
  assert.ok(section.includes("buildReadableCopy(currentData())"), "the saved copy must be the readable copy");
  assert.ok(section.includes('"text/plain"'), "the download must be plain text");
  assert.ok(section.includes("This saves a plain-text copy you can read, with your plans, logs, points totals and day marks."),
    "the explanation must say plain-text, readable, and list what is in it");
  assert.ok(section.includes("It's a plain, readable copy you can open anywhere."),
    "the Saved confirmation must name the .txt file as a plain, readable copy");
  assert.ok(section.includes("Plans and logs"), "the 'Plans and logs save when you tap their Save / Log button' line must stay");
  assert.ok(section.includes("The honest limit:"), "the 'The honest limit' line must stay");
});
