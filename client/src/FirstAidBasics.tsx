// First Aid Basics — a basic first aid manual (Richard, 2026-12-05).
// Opened from the vertical oval button that sits along the side
// of Feeling Unwell and Peace of Mind on Home — First / Aid /
// Basics, stacked. It is an in-app page, like the Arcade, not a
// new tab and not a top tab. The A B Cs tie together what is
// already in the Arcade: drowning (Ring Toss), choking (Balloon
// Pop), and CPR. The steps are the same short steps as in the
// games, and the links are the same links, with the URLs in the
// links only — never spelled out as text to read. This is a
// basic guide, not medical training: it says so plainly, and it
// points to a first aid course and to the local fire department
// for CPR classes.
import { useState } from "react";

export function FirstAidBasicsPage({ onGoHome }: { onGoHome: () => void }) {
  const [drowningOpen, setDrowningOpen] = useState(false);
  const [chokingOpen, setChokingOpen] = useState(false);
  const [cprOpen, setCprOpen] = useState(false);

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">First Aid Basics</p>
      <div className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="First Aid Basics — a basic first aid manual">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">First Aid Basics — the A B Cs</h2>
        <p className="mt-2 leading-relaxed text-[var(--text)]">
          If someone is hurt or suddenly ill, stay calm and remember three things: check, call, care. Check the scene
          is safe for you, call 911 — or point at one person and tell them to call — and care for the person, within
          your training, until help arrives. This is a basic guide, not medical training.
        </p>

        {/* The A B Cs — open at the top, short and plain. */}
        <h3 className="mt-5 font-display text-xl font-black text-[#2e2117]">The A B Cs</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-[var(--text)]">
          <li><strong>A — Airway.</strong> Is the airway open? Tilt the head back gently and lift the chin, unless a head, neck or spinal injury is suspected.</li>
          <li><strong>B — Breathing.</strong> Look, listen and feel for normal breathing, for no more than 10 seconds. Gasping is not normal breathing.</li>
          <li><strong>C — Circulation.</strong> If they are not breathing normally, start CPR and use an AED if there is one. If they are bleeding badly, press hard on the wound to stop the bleeding.</li>
        </ul>
        <p className="mt-3 leading-relaxed text-[var(--text)]">
          Learn more:
        </p>
        <ul className="mt-1 space-y-2">
          <li>
            <a href="https://www.redcross.org/take-a-class/resources/articles/the-three-cs-of-first-aid-check-call-care?srsltid=AfmBOoprTPqhTPQ4-dUiAcMZB9PHyZoGXK6F9rmGBPjwz3DnZfBxmAPe" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
              Red Cross — Check, Call, Care: 3 Emergency Action Steps
            </a>
          </li>
        </ul>

        {/* Drowning — tap to expand, the same steps and links as
            in Ring Toss. */}
        <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            aria-expanded={drowningOpen}
            onClick={() => setDrowningOpen((open) => !open)}
            className="min-h-11 w-full rounded-[var(--radius)] px-4 py-2 text-left font-bold text-[var(--text)]"
          >
            {drowningOpen ? "▾" : "▸"} What to do if you see someone drowning
          </button>
          {drowningOpen && (
            <div className="px-4 pb-4">
              <p className="leading-relaxed text-[var(--text)]">
                Call 911 first — or point at one person and tell them to call.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-[var(--text)]">
                <li><strong>Reach</strong> — from shore, reach with a pole, branch, rope or towel. Stay on land.</li>
                <li><strong>Throw</strong> — throw something that floats: a ring, a life jacket, a cooler.</li>
                <li><strong>Row</strong> — if they are too far out and a boat is there, row to them.</li>
                <li><strong>Go</strong> — only as a last resort, and only if you are trained. Don&apos;t go in otherwise.</li>
              </ul>
              <p className="mt-3 leading-relaxed text-[var(--text)]">
                Learn more:
              </p>
              <ul className="mt-1 space-y-2">
                <li>
                  <a href="https://www.redcross.org/content/dam/redcross/training-services/whale-tales/pdfs/Lesson_8_FINAL.pdf" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    Red Cross — Reach or Throw, Don&apos;t Go
                  </a>
                </li>
                <li>
                  <a href="https://www.iowadnr.gov/news-release/2015-06-26/7-tips-prevent-drowning" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    Iowa DNR — 7 Tips to Prevent Drowning
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Choking — tap to expand, the same steps and links as
            in Balloon Pop. */}
        <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            aria-expanded={chokingOpen}
            onClick={() => setChokingOpen((open) => !open)}
            className="min-h-11 w-full rounded-[var(--radius)] px-4 py-2 text-left font-bold text-[var(--text)]"
          >
            {chokingOpen ? "▾" : "▸"} What to do if someone is choking
          </button>
          {chokingOpen && (
            <div className="px-4 pb-4">
              <p className="leading-relaxed text-[var(--text)]">
                Call 911 first — or point at one person and tell them to call.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-[var(--text)]">
                <li>If they can cough forcefully, let them cough.</li>
                <li><strong>5 back blows</strong> — bend them forward, heel of hand between the shoulder blades.</li>
                <li><strong>5 abdominal thrusts</strong> — fist just above the belly button, pull inward and upward (Heimlich).</li>
                <li>Alternate 5 back blows and 5 abdominal thrusts until the blockage comes out or they become unresponsive.</li>
                <li>If they become unresponsive, start CPR.</li>
                <li>Pregnant or obese: chest thrusts instead of abdominal thrusts.</li>
              </ul>
              <p className="mt-3 leading-relaxed text-[var(--text)]">
                Learn more:
              </p>
              <ul className="mt-1 space-y-2">
                <li>
                  <a href="https://www.redcross.org/take-a-class/resources/learn-first-aid/adult-child-choking?srsltid=AfmBOoouqNacTb_ClgNlDaIfQdj8Zg4UmI5ivmiDjMFXYpXjC4DljsqK" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    Red Cross — Adult &amp; Child Choking
                  </a>
                </li>
                <li>
                  <a href="https://international.heart.org/en/news-and-events/2025/oct-cpr-guidelines-top-highlights" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    American Heart Association — 2025 CPR Guideline Highlights
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* CPR — tap to expand, the same steps and links as in
            the CPR game, with the breathing-tube note and the
            fire-department blurb. */}
        <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            aria-expanded={cprOpen}
            onClick={() => setCprOpen((open) => !open)}
            className="min-h-11 w-full rounded-[var(--radius)] px-4 py-2 text-left font-bold text-[var(--text)]"
          >
            {cprOpen ? "▾" : "▸"} What to do — CPR instructions
          </button>
          {cprOpen && (
            <div className="px-4 pb-4">
              <p className="leading-relaxed text-[var(--text)]">
                Call 911 first — or point at one person and tell them to call.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-[var(--text)]">
                <li>Hands-only CPR, for a teen or adult who suddenly collapses: call 911, then push hard and fast in the centre of the chest.</li>
                <li><strong>Heel of one hand in the centre of the chest</strong>, other hand on top, fingers laced and off the chest, elbows locked, shoulders over your hands.</li>
                <li><strong>Push hard and fast</strong> — at least 2 inches deep, no more than 2.4, 100 to 120 compressions a minute. Let the chest come all the way back up after each push.</li>
                <li>Keep going until help arrives. Switch rescuers every about 2 minutes, if you can.</li>
                <li>If you have a breathing tube / pocket mask and you know how to use it, use it — it puts a barrier between you and the person while you give rescue breaths. Hands-only CPR, compressions with no breaths, still helps if you have no tube or are not trained in breaths.</li>
              </ul>
              <p className="mt-3 leading-relaxed text-[var(--text)]">
                You can check with your local fire department for CPR classes near you.
              </p>
              <p className="mt-3 leading-relaxed text-[var(--text)]">
                Learn more:
              </p>
              <ul className="mt-1 space-y-2">
                <li>
                  <a href="https://www.redcross.org/get-help/how-to-prepare-for-emergencies/hands-only-cpr.html?srsltid=AfmBOoo42-sAI6lP_QCiEwlEp4Px7Uf96zGKxrlgVna_-l3pCJHqpcSk" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    Red Cross — Hands-Only CPR
                  </a>
                </li>
                <li>
                  <a href="https://international.heart.org/en/news-and-events/2025/oct-cpr-guidelines-top-highlights" target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
                    American Heart Association — 2025 CPR Guideline Highlights
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>

        <p className="mt-4 leading-relaxed text-[var(--text)]">
          This manual is a basic guide, not medical training. To learn these skills properly, take a first aid and CPR
          course — and you can check with your local fire department for CPR classes near you.
        </p>

        <button type="button" onClick={() => { onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-4 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
      </div>
    </div>
  );
}
