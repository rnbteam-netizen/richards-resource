// CPR — the Arcade's third game (Richard, 2026-12-05):
// "we want to get our CPR game built." The sequence, in
// order: call 911 first, then the hand-position choice,
// then a bell and 30 seconds of compressions, 100 to 120
// a minute, 2 inches deep, with a hum while it is right
// and a gonk when it is too slow or too fast. Win at 30
// seconds, +500 points. The CPR instructions live inside
// the CPR box, tap to expand, with the Red Cross and AHA
// links, the breathing-tube note, and the blurb about
// checking with your local fire department for CPR classes
// near you. Source-level tests: the checks run on the
// visible JSX and the pure game math, not on the code
// comments that record Richard's instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  CPR_POINTS,
  CPR_DURATION_SECONDS,
  CPR_DAILY_CAP_WINS,
  CPR_GAME_RATE_MIN_PER_MINUTE,
  CPR_GAME_RATE_MAX_PER_MINUTE,
  CPR_RATE_MIN_PER_MINUTE,
  CPR_RATE_MAX_PER_MINUTE,
  CPR_HAND_OPTIONS,
  classifyPace,
  didWinCpr,
  estimateDepthInches,
  isCompressionRight,
  isCorrectHand,
  isDepthRight,
  ratePerMinute,
} from "../client/src/cpr.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = readFileSync(path.join(root, "client", "src", "CprGame.tsx"), "utf8");
const arcade = readFileSync(path.join(root, "client", "src", "ArcadePage.tsx"), "utf8");
const sound = readFileSync(path.join(root, "client", "src", "sound.ts"), "utf8");
const actions = readFileSync(path.join(root, "server", "src", "actions.ts"), "utf8");
const schema = readFileSync(path.join(root, "server", "src", "schema.ts"), "utf8");

// Visible JSX only — the header comments record Richard's
// instruction in his words, so they are not part of the check.
const gameJsx = game.slice(game.indexOf("export function CprGame"));
const arcadeJsx = arcade.slice(arcade.indexOf("export function ArcadePage"));

const RED_CROSS_URL =
  "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/hands-only-cpr.html?srsltid=AfmBOoo42-sAI6lP_QCiEwlEp4Px7Uf96zGKxrlgVna_-l3pCJHqpcSk";
const AHA_URL =
  "https://international.heart.org/en/news-and-events/2025/oct-cpr-guidelines-top-highlights";

test("CPR is a real third game in the Arcade — no 'CPR is coming' anywhere", () => {
  assert.ok(arcadeJsx.includes("CprGame"), "the Arcade must render the CPR game");
  assert.ok(arcadeJsx.includes('setGame("cpr")'), "the Arcade must have a CPR button that opens the game");
  assert.ok(arcadeJsx.includes("CPR"), "the Arcade landing page must name CPR");
  assert.ok(!arcadeJsx.includes("More games coming — CPR is next"), "the Arcade must not say CPR is coming — CPR is built now");
  assert.ok(!arcadeJsx.includes("CPR is coming"), "the Arcade must not say CPR is coming anywhere");
  assert.ok(!arcadeJsx.includes("CPR is next"), "the Arcade must not say CPR is next anywhere");
  assert.ok(!arcadeJsx.toLowerCase().includes("three games"), "the Arcade must not count the games");
  assert.ok(arcadeJsx.includes(">Pick a game, just for fun.</h2>"), "the Arcade heading stays just 'Pick a game, just for fun.'");
});

test("The 911 step comes first and precedes the hand choice", () => {
  // Phase order in the component: call911 is the first phase,
  // and the hand choice only opens from the 911 step.
  assert.ok(gameJsx.includes('useState<Phase>("call911")'), "CPR must start on the Call 911 step");
  assert.ok(gameJsx.includes("Step 1 — Call 911"), "the first step must be Call 911");
  assert.ok(gameJsx.includes("Point to someone"), "the 911 step must say to point to someone");
  assert.ok(gameJsx.includes("you call 911"), "the 911 step must say 'you call 911'");
  assert.ok(gameJsx.includes("Nobody else here"), "the 911 step must cover nobody else being around");
  assert.ok(gameJsx.includes("you are on your own"), "the 911 step must say you are on your own when nobody else is there");
  assert.ok(gameJsx.includes("Step 2 — Pick the right hand position"), "the hand choice is step 2, after 911");
  // The 911 buttons are the only way into the hands phase.
  const call911At = gameJsx.indexOf('phase === "call911"');
  const handsAt = gameJsx.indexOf('phase === "hands"');
  assert.ok(call911At !== -1 && handsAt !== -1 && call911At < handsAt, "the 911 step must come before the hand choice in the game");
  assert.ok(gameJsx.includes('setPhase("hands")'), "the 911 step must lead to the hand choice");
});

test("The hand choice: three positions, only the centre one is right, wrong does not proceed", () => {
  assert.equal(CPR_HAND_OPTIONS.length, 3, "there must be three hand positions to choose from");
  assert.equal(CPR_HAND_OPTIONS.filter((o) => o.correct).length, 1, "exactly one hand position must be right");
  const correct = CPR_HAND_OPTIONS.find((o) => o.correct);
  assert.equal(correct.id, "center", "the right hand position must be the centre of the chest");
  assert.ok(correct.label.includes("centre of the chest"), "the right position must say centre of the chest");
  assert.ok(correct.description.includes("elbows locked"), "the right position must say elbows locked");
  assert.ok(correct.description.includes("shoulders over your hands"), "the right position must say shoulders over your hands");
  assert.ok(isCorrectHand("center"), "the centre position must count as correct");
  assert.ok(!isCorrectHand("stomach"), "hands on the stomach must not count as correct");
  assert.ok(!isCorrectHand("side"), "hands side by side must not count as correct");
  assert.ok(gameJsx.includes("If you pick the wrong one, you do not go any further"), "the game must say a wrong pick does not go any further");
  assert.ok(gameJsx.includes("you get a try again"), "a wrong pick must give a try again");
  assert.ok(gameJsx.includes("Tries so far"), "wrong picks must be counted so the player can see them");
  // Richard, 2026-12-05: "No hand pics. We can just remove
  // the phrase choose the correct pic" — the hand choice must
  // not claim there are pictures to pick from.
  assert.ok(!gameJsx.includes("Three pictures"), "the hand choice must not say 'Three pictures'");
  const step2At = gameJsx.indexOf("Step 2 — Pick the right hand position");
  const step2HeadingEnd = gameJsx.indexOf("</p>", step2At);
  const step2ParaAt = gameJsx.indexOf("<p", step2HeadingEnd);
  const step2ParaEnd = gameJsx.indexOf("</p>", step2ParaAt);
  const step2Para = gameJsx.slice(step2ParaAt, step2ParaEnd);
  assert.ok(step2Para.includes("Pick the correct one."), "the hand choice must still say to pick the correct one");
  assert.ok(!step2Para.toLowerCase().includes("picture"), "the hand choice must not mention pictures");
  assert.ok(!/\bpic\b/i.test(step2Para), "the hand choice must not mention a pic");
});

test("One guide picture above Step 2 shows the right position — the real photo Richard chose — and the three choice boxes are words only", () => {
  // Richard, 2026-12-06: the tiny pictures inside the
  // three little choice boxes never came out right —
  // squished beside the text, pale on pale, arms as 12 px
  // stubs — so they are gone. Instead, ONE big picture
  // above Step 2 shows the correct positioning, as a
  // guide, not a choice to click: they see the right hands
  // first, then pick the matching box below. The proper
  // visual is the one that sticks in people's heads.
  // No per-choice picture component any more.
  assert.ok(!game.includes("function HandFigure"), "there must be no per-choice hand picture component any more");
  assert.ok(!game.includes("<HandFigure"), "no hand choice must render a picture");
  // The one guide picture: the real photo Richard chose
  // and cropped (2026-12-06) — hands stacked in the
  // centre of the chest, manikin head to the left, arms
  // straight down, fingers laced. The drawn cartoon that
  // was here before looked like it was pushing on the
  // mid-section and made the app look wonky, so it is
  // gone. The photo is a local file, never a hotlink.
  assert.ok(game.includes("function CorrectPositionGuide"), "there must be one guide picture of the right position");
  assert.ok(game.includes('import cprHandPosition from "./assets/cpr-hand-position.jpg"'), "the guide picture must import the local photo file");
  assert.ok(game.includes("<img"), "the guide picture must be a real photo, not a drawn diagram");
  const guideAt = game.indexOf("function CorrectPositionGuide");
  const guide = game.slice(guideAt, game.indexOf("export function CprGame", guideAt));
  assert.ok(!guide.includes("<svg"), "the guide picture must not be a drawn SVG cartoon any more");
  assert.ok(!guide.includes("http"), "the guide picture must not come from a photo URL on the web");
  assert.ok(guide.includes("src={cprHandPosition}"), "the guide picture must show the local photo");
  assert.ok(guide.toLowerCase().includes("elbows locked"), "the guide must say the elbows are locked");
  assert.ok(guide.toLowerCase().includes("shoulders over your hands"), "the guide must say the shoulders are over the hands");
  assert.ok(guide.includes("fingers laced"), "the guide must say the fingers are laced");
  assert.ok(guide.includes("centre of the chest"), "the guide must say the heel is in the centre of the chest");
  // Big enough to see (Richard, 2026-12-06: "Make sure
  // it's big enough so people can see it please"): full
  // width on its own row, centred, on a white panel with
  // a dark border — never squeezed beside long text in a
  // flex row, where a picture shrinks to almost nothing.
  assert.ok(guide.includes("w-full"), "the guide photo must be full width, not a tiny box picture");
  assert.ok(guide.includes("max-w-[560px]"), "the guide photo must be big — up to 560 wide on a wide screen");
  assert.ok(guide.includes("mx-auto"), "the guide photo must be centred on its own row");
  assert.ok(guide.includes("shrink-0"), "the guide photo must not shrink in a flex row");
  assert.ok(guide.includes('border: "2px solid #2e2117"'), "the guide photo must sit on a white panel with a dark border");
  // The photo file itself must be there, and be a real
  // JPEG of a useful size — not a placeholder.
  const photoPath = path.join(root, "client", "src", "assets", "cpr-hand-position.jpg");
  assert.ok(existsSync(photoPath), "the CPR photo file must exist in client/src/assets/");
  assert.ok(statSync(photoPath).size > 10000, "the CPR photo file must be a real photo, not an empty file");
  // Placement: above the choices, just under "Pick the
  // correct one.", and the three boxes are words only.
  const handsAt = gameJsx.indexOf('phase === "hands"');
  const handsPanel = gameJsx.slice(handsAt, gameJsx.indexOf('phase === "compressions"', handsAt));
  assert.ok(!handsPanel.includes("flex items-center gap-3"), "nothing must be squeezed beside the text in a flex row");
  assert.ok(handsPanel.includes("<CorrectPositionGuide />"), "Step 2 must render the one guide picture");
  const pickAt = handsPanel.indexOf("Pick the correct one.");
  const guideAtPanel = handsPanel.indexOf("<CorrectPositionGuide />");
  const optionsAt = handsPanel.indexOf("CPR_HAND_OPTIONS.map");
  assert.ok(pickAt !== -1 && guideAtPanel > pickAt, "the guide picture must come after 'Pick the correct one.'");
  assert.ok(guideAtPanel !== -1 && optionsAt > guideAtPanel, "the guide picture must come before the three choice boxes");
  assert.ok(!handsPanel.includes("<svg"), "the three choice boxes themselves must contain no picture");
  assert.ok(handsPanel.includes("{option.label}"), "the three choice boxes must still show their words");
  assert.ok(handsPanel.includes("{option.description}"), "the three choice boxes must still show their descriptions");
});

test("A bell rings on the right hand, then the compressions start", () => {
  assert.ok(gameJsx.includes('sounds.playHappySound("bell")'), "the game must ring a bell when the right hand is picked");
  // The bell is in pickHand, on the correct branch, before
  // startCompressions is called.
  const bellAt = gameJsx.indexOf('sounds.playHappySound("bell")');
  const startAt = gameJsx.indexOf("startCompressions()", bellAt);
  assert.ok(bellAt !== -1 && startAt !== -1 && startAt > bellAt, "the bell must ring before the compressions start");
  assert.ok(gameJsx.includes("Now start the compressions"), "the message after the right hand must say to start compressions");
});

test("Compressions: 30 seconds, guidelines 100 to 120 a minute, game hum relaxed to 90 to 130, 2 to 2.4 inches, hum right and gonk wrong", () => {
  assert.equal(CPR_DURATION_SECONDS, 30, "the exercise must last 30 seconds");
  // The guidelines do not change: 100 to 120 a minute.
  assert.equal(CPR_RATE_MIN_PER_MINUTE, 100, "the guidelines must stay 100 a minute");
  assert.equal(CPR_RATE_MAX_PER_MINUTE, 120, "the guidelines must stay 120 a minute");
  assert.equal(ratePerMinute(600), 100, "600 ms apart must be 100 a minute");
  assert.equal(ratePerMinute(500), 120, "500 ms apart must be 120 a minute");
  // The game range is relaxed to 90 to 130 a minute, for
  // the hum / gonk — any CPR is better than none, and we
  // want folks to succeed.
  assert.equal(CPR_GAME_RATE_MIN_PER_MINUTE, 90, "the game hum range must start at 90 a minute");
  assert.equal(CPR_GAME_RATE_MAX_PER_MINUTE, 130, "the game hum range must go to 130 a minute");
  assert.equal(classifyPace(550), "right", "550 ms apart must be right — 100 to 120 a minute");
  assert.equal(classifyPace(650), "right", "650 ms apart must be right — about 92 a minute, inside the relaxed 90 to 130");
  assert.equal(classifyPace(480), "right", "480 ms apart must be right — about 125 a minute, inside the relaxed 90 to 130");
  assert.equal(classifyPace(700), "tooSlow", "700 ms apart must be too slow — about 86 a minute, below 90");
  assert.equal(classifyPace(400), "tooFast", "400 ms apart must be too fast — about 150 a minute, above 130");
  assert.ok(isDepthRight(2.2), "2.2 inches must be in the green zone");
  assert.ok(!isDepthRight(1.2), "1.2 inches must be too shallow");
  assert.ok(!isDepthRight(2.8), "2.8 inches must be too deep");
  assert.ok(isCompressionRight({ intervalMs: 550, durationMs: 120 }), "a 550 ms tap held 120 ms must be a right compression");
  assert.ok(!isCompressionRight({ intervalMs: 700, durationMs: 120 }), "a too-slow tap must not be right");
  assert.ok(!isCompressionRight({ intervalMs: 550, durationMs: 10 }), "a light flick must not be right — too shallow");
  assert.ok(estimateDepthInches({ force: 0.6 }) >= 2 && estimateDepthInches({ force: 0.6 }) <= 2.4, "a firm touch force must read in the green zone");
  assert.ok(gameJsx.includes("startCprHum"), "a right compression must start the humming sound");
  assert.ok(gameJsx.includes("playCprGonk"), "a wrong compression must play the gonk sound");
  assert.ok(gameJsx.includes("stopCprHum"), "the hum must stop on a wrong tap and when the game ends");
  assert.ok(sound.includes("startCprHum"), "the sound engine must have a CPR hum");
  assert.ok(sound.includes("playCprGonk"), "the sound engine must have a CPR gonk");
  assert.ok(sound.includes("CPR_GONK"), "the gonk must have its own constants, distinct from the hum");
  assert.ok(gameJsx.includes("Depth — green is 2 to 2.4 inches"), "the game must show a depth meter with the green zone");
  assert.ok(gameJsx.includes("cannot measure real force"), "the game must say plainly that a phone cannot measure real force");
});

test("Winning: 30 seconds right wins, +500 points, with its own daily cap", () => {
  assert.ok(didWinCpr(50, 55), "50 right of 55 must win");
  assert.ok(didWinCpr(40, 50), "40 right of 50 must win — the minimum");
  assert.ok(!didWinCpr(39, 50), "39 right must not win — below the minimum");
  assert.ok(!didWinCpr(40, 60), "40 right of 60 must not win — below 70% right");
  assert.ok(!didWinCpr(0, 0), "no compressions must not win");
  assert.equal(CPR_POINTS, 500, "a CPR win must pay 500 points");
  assert.equal(CPR_DAILY_CAP_WINS, 2, "CPR must cap at 2 scored wins a day");
  assert.ok(actions.includes("cpr: 500"), "the server must price a CPR win at 500");
  assert.ok(actions.includes(">= 2"), "the server must cap CPR at 2 wins a day");
  assert.ok(schema.includes('"cpr"'), "the server pointActions must include cpr");
  assert.ok(gameJsx.includes('award("home", "cpr", today)'), "a CPR win must award the cpr action");
  assert.ok(gameJsx.includes("You did it — you win!"), "a win must say you win");
  assert.ok(gameJsx.includes("Try the 30 seconds again"), "a run that does not win must offer another try");
});

test("The end of the 30 seconds tells them how many compressions they did — on the win screen and the try-again screen", () => {
  // The win panel, in the JSX.
  const wonAt = gameJsx.indexOf('phase === "won"');
  const wonPanel = gameJsx.slice(wonAt, gameJsx.indexOf('phase === "notYet"', wonAt));
  assert.ok(wonPanel.includes("you did {taps} compressions in 30 seconds"), "the win screen must say how many compressions they did in 30 seconds");
  assert.ok(wonPanel.includes("{correctTaps} of them right"), "the win screen must still say how many of them were right");
  // The try-again panel, in the JSX.
  const notYetAt = gameJsx.indexOf('phase === "notYet"');
  const notYetPanel = gameJsx.slice(notYetAt);
  assert.ok(notYetPanel.includes("You did {taps} compressions in 30 seconds"), "the try-again screen must say how many compressions they did in 30 seconds");
  // The end-of-round messages, in the timer, say it too.
  assert.ok(gameJsx.includes("You did ${total} compressions in 30 seconds"), "the end-of-round message must say how many compressions they did in 30 seconds");
  // The guidelines in the game text are unchanged.
  assert.ok(gameJsx.includes("100 to 120 a minute"), "the game text must still give the 100 to 120 a minute guideline");
  assert.ok(gameJsx.includes("100 to 120 compressions a minute"), "the instructions must still give the 100 to 120 guideline");
});

test("CPR instructions: tap to expand, in the CPR box, with the steps, the breathing-tube note, the fire-department blurb, and both links", () => {
  assert.ok(gameJsx.includes("What to do — CPR instructions"), "CPR must have a tap-to-expand instructions section in the CPR box");
  assert.ok(gameJsx.includes("aria-expanded={instructionsOpen}"), "the instructions must be a tap-to-expand button with aria-expanded");
  assert.ok(gameJsx.includes("const [instructionsOpen, setInstructionsOpen] = useState(false)"), "the instructions must start collapsed");
  assert.ok(gameJsx.includes("{instructionsOpen && ("), "the instructions must only show once the section is expanded");
  assert.ok(gameJsx.includes("Call 911 first"), "the instructions must say to call 911 first");
  assert.ok(gameJsx.includes("Hands-only CPR"), "the instructions must name Hands-Only CPR");
  assert.ok(gameJsx.includes("100 to 120 compressions a minute"), "the instructions must give 100 to 120 a minute");
  assert.ok(gameJsx.includes("at least 2 inches deep"), "the instructions must give at least 2 inches deep");
  assert.ok(gameJsx.includes("Switch rescuers every about 2 minutes"), "the instructions must say to switch rescuers every about 2 minutes");
  assert.ok(gameJsx.includes("breathing tube / pocket mask"), "the instructions must mention a breathing tube / pocket mask");
  assert.ok(gameJsx.includes("If you have a breathing tube"), "the instructions must say to use a breathing tube if you have one and know how");
  assert.ok(
    gameJsx.includes("You can check with your local fire department for CPR classes near you."),
    "the instructions must say you can check with your local fire department for CPR classes near you",
  );
  assert.ok(gameJsx.includes(`href="${RED_CROSS_URL}"`), "the Red Cross link must be present with its exact URL");
  assert.ok(gameJsx.includes(`href="${AHA_URL}"`), "the American Heart Association link must be present with its exact URL");
  assert.ok(gameJsx.includes("Red Cross — Hands-Only CPR"), "the Red Cross link must be labelled by source");
  assert.ok(gameJsx.includes("American Heart Association — 2025 CPR Guideline Highlights"), "the American Heart Association link must be labelled by source");
  assert.ok(gameJsx.includes('target="_blank"'), "the CPR links must open in a new tab");
  for (const url of [RED_CROSS_URL, AHA_URL]) {
    const occurrences = gameJsx.split(url).length - 1;
    assert.equal(occurrences, 1, `the URL ${url} must appear exactly once, in its href`);
  }
  const linkTexts = [...gameJsx.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  assert.ok(linkTexts.length >= 2, "the instructions section must have at least two links");
  assert.ok(linkTexts.every((text) => !text.includes("http")), "no link text must spell out a URL");
});
