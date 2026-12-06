// First Aid Basics (Richard, 2026-12-05): first "a vertical
// oval. Three word / First / Aid / Basics / and place it along
// the sides of feeling unwell and peace of mind?" — confirmed
// "Exactly". But the oval did not show at all, on either phone:
// the flex row squeezed it to nothing, the same bottleneck as
// the CPR hand pictures. So (Richard, 2026-12-05) it is now a
// horizontal button, mixed in with the other tab buttons. The
// button opens a basic first aid manual, in the app, not a new
// tab: the A B Cs, drowning, choking, and CPR, tying together
// what is already in the Arcade. Source-level tests: the checks
// run on the visible JSX, not on the code comments that record
// Richard's instruction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { searchApp } from "../client/src/search.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = readFileSync(path.join(root, "client", "src", "App.tsx"), "utf8");
const manual = readFileSync(path.join(root, "client", "src", "FirstAidBasics.tsx"), "utf8");

// The home page only — the oval and the tabs list live there.
const home = app.slice(app.indexOf("function HomePage("), app.indexOf("function ResourcesPage("));

const RED_CROSS_FIRST_AID =
  "https://www.redcross.org/take-a-class/resources/articles/the-three-cs-of-first-aid-check-call-care?srsltid=AfmBOoprTPqhTPQ4-dUiAcMZB9PHyZoGXK6F9rmGBPjwz3DnZfBxmAPe";
const RED_CROSS_DROWNING =
  "https://www.redcross.org/content/dam/redcross/training-services/whale-tales/pdfs/Lesson_8_FINAL.pdf";
const IOWA_DNR_URL = "https://www.iowadnr.gov/news-release/2015-06-26/7-tips-prevent-drowning";
const RED_CROSS_CHOKING =
  "https://www.redcross.org/take-a-class/resources/learn-first-aid/adult-child-choking?srsltid=AfmBOoouqNacTb_ClgNlDaIfQdj8Zg4UmI5ivmiDjMFXYpXjC4DljsqK";
const RED_CROSS_CPR =
  "https://www.redcross.org/get-help/how-to-prepare-for-emergencies/hands-only-cpr.html?srsltid=AfmBOoo42-sAI6lP_QCiEwlEp4Px7Uf96zGKxrlgVna_-l3pCJHqpcSk";
const AHA_2025_URL = "https://international.heart.org/en/news-and-events/2025/oct-cpr-guidelines-top-highlights";

const manualJsx = manual.slice(manual.indexOf("export function FirstAidBasicsPage"));

test("The First Aid Basics button is horizontal, on one line, full width on its own row", () => {
  assert.ok(home.includes('aria-label="First Aid Basics"'), "the button must be labelled First Aid Basics");
  const start = home.indexOf('aria-label="First Aid Basics"');
  const button = home.slice(start, home.indexOf("</button>", start));
  assert.ok(
    button.includes("First Aid Basics"),
    "the label must read 'First Aid Basics' on one line",
  );
  assert.ok(!button.includes(">First</span>"), "the words must not be stacked, one per line");
  assert.ok(!button.includes("rounded-[999px]"), "the button must not be a vertical oval");
  assert.ok(!button.includes("w-24"), "the button must not be a narrow side column");
  assert.ok(button.includes("w-full"), "the button must be full width");
  assert.ok(button.includes("shrink-0"), "the button must not be shrinkable to nothing");
  assert.ok(button.includes("✚"), "the button must carry the ✚ mark");
  assert.ok(
    button.includes("The A B Cs"),
    "the button must say what the manual covers",
  );
  assert.ok(home.includes("setFirstAidOpen(true)"), "tapping the button must open the manual");
});

test("The button sits mixed in with the other tab buttons, on its own row", () => {
  // No flex row squeezing a side item: the only such row was
  // the one that held the oval beside Feeling Unwell / Peace
  // of Mind, and it must be gone from the tabs list.
  assert.ok(!home.includes("flex items-stretch gap-3"), "no flex row must squeeze the First Aid button");
  const wellbeing = home.indexOf('onClick={() => onGo("wellbeing")}');
  const peace = home.indexOf('onClick={() => onGo("peace")}');
  const firstAid = home.indexOf('aria-label="First Aid Basics"');
  const longevity = home.indexOf('onClick={() => onGo("longevity")}', firstAid);
  assert.ok(wellbeing > 0 && peace > wellbeing, "Feeling Unwell and Peace of Mind must be in the tabs list");
  assert.ok(firstAid > peace, "First Aid Basics must come after Peace of Mind");
  assert.ok(longevity > firstAid, "Longevity must keep its place, just after First Aid Basics");
});

test("Tapping the button opens the First Aid Basics manual, in the app", () => {
  assert.ok(
    home.includes("const [firstAidOpen, setFirstAidOpen] = useState(false)"),
    "the manual must start closed",
  );
  assert.ok(
    home.includes("if (firstAidOpen) {"),
    "opening it must show the manual view",
  );
  assert.ok(
    home.includes("<FirstAidBasicsPage onGoHome="),
    "the manual must be the in-app FirstAidBasicsPage, not a new tab",
  );
  assert.ok(
    manualJsx.includes("First Aid Basics — the A B Cs"),
    "the manual must be titled First Aid Basics",
  );
  assert.ok(
    manualJsx.includes("← Back to Home"),
    "the manual must have a way back to Home",
  );
});

test("The manual has the A B Cs, open at the top", () => {
  assert.ok(manualJsx.includes("The A B Cs"), "the manual must have the A B Cs");
  assert.ok(manualJsx.includes("<strong>A — Airway.</strong>"), "A must be Airway");
  assert.ok(manualJsx.includes("<strong>B — Breathing.</strong>"), "B must be Breathing");
  assert.ok(manualJsx.includes("<strong>C — Circulation.</strong>"), "C must be Circulation");
  assert.ok(manualJsx.includes("check, call, care"), "the manual must start with check, call, care");
  assert.ok(manualJsx.includes("Call 911"), "the manual must say to call 911");
  assert.ok(
    manualJsx.includes("This is a basic guide, not medical training"),
    "the manual must say plainly it is not medical training",
  );
});

test("The manual has the drowning, choking and CPR sections, tap to expand", () => {
  for (const [name, state] of [
    ["What to do if you see someone drowning", "drowningOpen"],
    ["What to do if someone is choking", "chokingOpen"],
    ["What to do — CPR instructions", "cprOpen"],
  ]) {
    assert.ok(manualJsx.includes(name), `the manual must have a '${name}' section`);
    assert.ok(
      manualJsx.includes(`const [${state}, set${state[0].toUpperCase()}${state.slice(1)}] = useState(false)`),
      `the '${name}' section must start collapsed`,
    );
    assert.ok(manualJsx.includes(`aria-expanded={${state}}`), `the '${name}' section must be tap to expand`);
  }
  assert.ok(manualJsx.includes("<strong>Reach</strong>"), "drowning must list Reach");
  assert.ok(manualJsx.includes("<strong>Throw</strong>"), "drowning must list Throw");
  assert.ok(manualJsx.includes("<strong>Row</strong>"), "drowning must list Row");
  assert.ok(manualJsx.includes("<strong>Go</strong>"), "drowning must list Go");
  assert.ok(manualJsx.includes("5 back blows"), "choking must list 5 back blows");
  assert.ok(manualJsx.includes("5 abdominal thrusts"), "choking must list 5 abdominal thrusts");
  assert.ok(manualJsx.includes("100 to 120"), "CPR must say 100 to 120 a minute");
  assert.ok(manualJsx.includes("2 inches deep"), "CPR must say 2 inches deep");
  assert.ok(
    manualJsx.includes("breathing tube / pocket mask"),
    "CPR must carry the breathing-tube note",
  );
  assert.ok(
    manualJsx.includes("You can check with your local fire department for CPR classes near you."),
    "CPR must carry the fire-department blurb",
  );
});

test("All six manual links are present, labelled by source, and the URLs are never spelled out as text", () => {
  const urls = [
    RED_CROSS_FIRST_AID,
    RED_CROSS_DROWNING,
    IOWA_DNR_URL,
    RED_CROSS_CHOKING,
    RED_CROSS_CPR,
    AHA_2025_URL,
  ];
  for (const url of urls) {
    assert.ok(
      manualJsx.includes(`href="${url}"`),
      `the link ${url} must be present with its exact URL`,
    );
  }
  assert.ok(
    manualJsx.includes("Red Cross — Check, Call, Care"),
    "the first-aid link must be labelled by source",
  );
  assert.ok(manualJsx.includes("Red Cross — Reach or Throw, Don"), "the drowning Red Cross link must be labelled");
  assert.ok(manualJsx.includes("Iowa DNR — 7 Tips to Prevent Drowning"), "the Iowa DNR link must be labelled");
  assert.ok(manualJsx.includes("Red Cross — Adult &amp; Child Choking"), "the choking link must be labelled");
  assert.ok(manualJsx.includes("Red Cross — Hands-Only CPR"), "the CPR link must be labelled");
  assert.ok(
    manualJsx.includes("American Heart Association — 2025 CPR Guideline Highlights"),
    "the AHA link must be labelled",
  );
  assert.ok(manualJsx.includes('target="_blank"'), "the manual links must open in a new tab");
  const linkTexts = [...manualJsx.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  assert.ok(linkTexts.length >= 6, "the manual must have at least six links");
  assert.ok(
    linkTexts.every((text) => !text.includes("http")),
    "no link text must spell out a URL",
  );
});

test("Search finds First Aid Basics — 'first aid', 'abc', 'drowning', 'choking'", () => {
  const firstAid = searchApp("first aid");
  assert.ok(firstAid.length > 0, "“first aid” must find something");
  assert.equal(firstAid[0].id, "first-aid-basics", "“first aid” must rank First Aid Basics first");
  assert.equal(firstAid[0].openFirstAid, true, "the First Aid Basics result must carry the openFirstAid flag");
  assert.ok(searchApp("abc").some((r) => r.id === "first-aid-basics"), "“abc” must find First Aid Basics");
  assert.ok(searchApp("drowning").some((r) => r.id === "first-aid-basics"), "“drowning” must find First Aid Basics");
  assert.ok(searchApp("choking").some((r) => r.id === "first-aid-basics"), "“choking” must find First Aid Basics");
});

// The top pill (Richard, 2026-12-05): the lower button alone
// did not show where Richard looks — he looks at the top pill
// row, and the lower button sits ~15 cards down Home. So First
// Aid Basics is a top NavTabButton too, after Arcade, last in
// the nav, following the Arcade / Gazebo / Muse pattern. White
// background with a red cross, the universal first aid symbol.
test("First Aid Basics is a top pill button, after Arcade, white with a red cross", () => {
  const navStart = app.indexOf('<nav aria-label="Sections"');
  const nav = app.slice(navStart, app.indexOf("</nav>", navStart));
  assert.ok(navStart > 0, "the top nav must exist");
  const arcade = nav.indexOf("Arcade");
  const pillStart = nav.indexOf('ariaLabel="First Aid Basics');
  assert.ok(pillStart > arcade, "the First Aid pill must come after Arcade, last in the nav");
  const pillTag = nav.lastIndexOf("<NavTabButton", pillStart);
  const pill = nav.slice(pillTag, nav.indexOf("</NavTabButton>", pillStart));
  assert.ok(pill.includes("onClick={openFirstAid}"), "the top pill must open the manual with openFirstAid");
  assert.ok(pill.includes('bg="#ffffff"'), "the top pill must have a white background");
  assert.ok(pill.includes('border="#b91c1c"'), "the top pill must have a red border");
  assert.ok(pill.includes('fill="#b91c1c"'), "the top pill must carry the red cross symbol");
  assert.ok(pill.includes("First Aid Basics"), "the top pill must be labelled First Aid Basics");
  assert.ok(
    pill.includes('active={firstAidNavActive && tab === "home" && !siteMapOpen && !cozyRoomOpen}'),
    "the top pill must light up while the manual is open",
  );
  // The lower "The tabs" button stays too, like Arcade / Gazebo
  // / Muse — both a top button and a Home card.
  assert.ok(home.includes('aria-label="First Aid Basics"'), "the lower First Aid button must stay");
});

test("The top pill lights up in openFirstAid and clears in the other nav handlers", () => {
  assert.ok(
    app.includes("const [firstAidNavActive, setFirstAidNavActive] = useState(false)"),
    "there must be a firstAidNavActive state",
  );
  const open = app.slice(app.indexOf("const openFirstAid = () => {"));
  assert.ok(open.includes("setFirstAidNavActive(true)"), "openFirstAid must light the top pill");
  for (const handler of ["const openArcade = () => {", "const openMuse = () => {", "const goToTab = (t: TabId) => {"]) {
    const body = app.slice(app.indexOf(handler), app.indexOf(handler) + 1200);
    assert.ok(body.includes("setFirstAidNavActive(false)"), `${handler} must clear the First Aid pill`);
  }
  assert.ok(
    app.includes("onFirstAidClose={() => setFirstAidNavActive(false)}"),
    "closing the manual must un-light the top pill, like onArcadeClose",
  );
  assert.ok(
    home.includes("onFirstAidClose?.()"),
    "the manual's Back to Home must call onFirstAidClose",
  );
});
