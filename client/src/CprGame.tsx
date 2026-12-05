// CPR — the Arcade's third game (Richard, 2026-12-05).
// Just for fun, and it might save somebody's life someday.
// The sequence, in order, as Richard confirmed:
//   1. Call 911 first — before anything else. If somebody
//      else is there, point to that person and say "you
//      call 911". If nobody else is around, you are on
//      your own.
//   2. Hand-position choice: three pictures of different
//      hand positions, pick the correct one. Wrong, and you
//      do not go any further — you get a try again.
//   3. A bell when you pick the right hand, then you can
//      start compressions.
//   4. Compressions, 30 seconds: push hard and fast in the
//      centre of the chest, 100 to 120 a minute, 2 inches
//      deep (no more than 2.4), full recoil. A phone cannot
//      measure real force, so depth is a proxy from the tap
//      (see cpr.ts) — the game says so plainly.
//   5. Sound: a solid humming sound while you are doing it
//      right; too slow or too fast, a gonk / bomp. Get it
//      right again, and the humming sound comes back.
//   6. Do it correctly for 30 seconds, and you win:
//      +500 points, capped per game like Ring Toss /
//      Balloon Pop — the server decides, so a win after
//      the cap still counts in the game.
// The CPR instructions live inside this box, tap to
// expand, same pattern as the drowning link in Ring Toss
// and the choking link in Balloon Pop — short steps, call
// 911, Hands-Only CPR, and the Red Cross and American
// Heart Association links. The URLs are in the links only
// — never spelled out as text to read.
import { useEffect, useRef, useState } from "react";
import { usePoints, localDay } from "./App";
import { sounds } from "./sound";
import {
  CPR_POINTS,
  CPR_DURATION_SECONDS,
  CPR_HAND_OPTIONS,
  CPR_WIN_MIN_CORRECT,
  CPR_WIN_MIN_ACCURACY,
  classifyPace,
  cprTimeLeftSeconds,
  didWinCpr,
  estimateDepthInches,
  isCorrectHand,
  isCprTimeUp,
  isDepthRight,
} from "./cpr";

type Phase = "call911" | "hands" | "compressions" | "won" | "notYet";

function HandFigure({ option }: { option: (typeof CPR_HAND_OPTIONS)[number] }) {
  // A picture of the hand position — not just words. The
  // picture shows the hands, the arms, the elbows and the
  // shoulders, so you can see the position, not just read
  // it (Richard, 2026-12-05). Correct: arms straight down
  // from the shoulders, elbows locked, both hands stacked
  // in the centre of the chest, fingers laced and off the
  // chest. Stomach: arms bent down to hands low on the
  // belly. Side: arms bent out to hands side by side,
  // fingers spread, elbows bent, shoulders back.
  const hands =
    option.id === "center"
      ? [
          { x: 50, y: 52, w: 34, h: 12, rotate: 0 },
          { x: 50, y: 52, w: 30, h: 10, rotate: 0 },
        ]
      : option.id === "stomach"
        ? [
            { x: 50, y: 82, w: 34, h: 12, rotate: 0 },
            { x: 50, y: 82, w: 30, h: 10, rotate: 0 },
          ]
        : [
            { x: 38, y: 52, w: 22, h: 12, rotate: -12 },
            { x: 62, y: 52, w: 22, h: 12, rotate: 12 },
          ];
  // Arms, shoulder to hand — straight and locked for the
  // right position, bent for the two wrong ones. The elbow
  // is the middle point of each bent arm.
  const arms =
    option.id === "center"
      ? [
          { points: "35,44 47,52", elbow: null as { x: number; y: number } | null },
          { points: "65,44 53,52", elbow: null as { x: number; y: number } | null },
        ]
      : option.id === "stomach"
        ? [
            { points: "35,44 42,62 50,82", elbow: { x: 42, y: 62 } },
            { points: "65,44 58,62 50,82", elbow: { x: 58, y: 62 } },
          ]
        : [
            { points: "35,44 30,48 38,52", elbow: { x: 30, y: 48 } },
            { points: "65,44 70,48 62,52", elbow: { x: 70, y: 48 } },
          ];
  return (
    <svg width="120" height="110" viewBox="0 0 100 110" role="img" aria-label={option.label}>
      {/* Head and shoulders. */}
      <circle cx="50" cy="14" r="10" fill="#e8b98a" />
      <path d="M28 110 L28 52 Q50 38 72 52 L72 110 Z" fill="#dceef7" stroke="#2e2117" strokeWidth="1.5" />
      {/* Centre of the chest, where the hands belong. */}
      <circle cx="50" cy="52" r="4" fill="#c0392b" />
      {/* Arms — shoulder to hand, with the elbow marked
          where the arm bends. Straight for the right
          position, elbows locked, shoulders over the hands. */}
      {arms.map((arm, i) => (
        <g key={i}>
          <polyline points={arm.points} fill="none" stroke="#e8b98a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          {arm.elbow && <circle cx={arm.elbow.x} cy={arm.elbow.y} r="3.5" fill="#c0392b" />}
        </g>
      ))}
      {/* Shoulders, where the arms start. */}
      <circle cx="35" cy="44" r="4" fill="#e8b98a" stroke="#2e2117" strokeWidth="1" />
      <circle cx="65" cy="44" r="4" fill="#e8b98a" stroke="#2e2117" strokeWidth="1" />
      {hands.map((h, i) => (
        <rect
          key={i}
          x={h.x - h.w / 2}
          y={h.y - h.h / 2}
          width={h.w}
          height={h.h}
          rx="5"
          fill="#e8b98a"
          stroke="#2e2117"
          strokeWidth="1.5"
          transform={`rotate(${h.rotate} ${h.x} ${h.y})`}
        />
      ))}
      {/* Fingers laced and off the chest, on the right
          position — short lines across the top hand. */}
      {option.id === "center" && (
        <g stroke="#2e2117" strokeWidth="1">
          <line x1="44" y1="47" x2="44" y2="57" />
          <line x1="50" y1="47" x2="50" y2="57" />
          <line x1="56" y1="47" x2="56" y2="57" />
        </g>
      )}
    </svg>
  );
}

export function CprGame({ onGoHome, onGoArcade }: { onGoHome: () => void; onGoArcade?: () => void }) {
  const { award } = usePoints();
  const today = localDay();
  // CPR instructions — what to do, and where to learn more
  // (Richard, 2026-12-05). Tap to expand, collapsed by
  // default. The links are the Red Cross, Hands-Only CPR,
  // and the American Heart Association, 2025 CPR Guideline
  // Highlights — the same AHA link as the choking section
  // in Balloon Pop. If you have a breathing tube / pocket
  // mask and you know how to use it, use it — there is no
  // separate breathing-tube link, the note sits with the
  // CPR link, because no clean one was found. And a little
  // blurb (Richard, 2026-12-05): you can check with your
  // local fire department for CPR classes near you.
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("call911");
  const [handTries, setHandTries] = useState(0);
  const [message, setMessage] = useState("First — call 911. If somebody else is there, point to them and say “you call 911”.");
  const [secondsLeft, setSecondsLeft] = useState(CPR_DURATION_SECONDS);
  const [taps, setTaps] = useState(0);
  const [correctTaps, setCorrectTaps] = useState(0);
  const [lastDepth, setLastDepth] = useState<number | null>(null);
  const [pace, setPace] = useState<"right" | "tooSlow" | "tooFast" | null>(null);
  const [wonPoints, setWonPoints] = useState(0);
  const startedAtRef = useRef(0);
  const lastTapAtRef = useRef(0);
  const pressStartRef = useRef(0);
  const pressForceRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const tapsRef = useRef(taps);
  tapsRef.current = taps;
  const correctRef = useRef(correctTaps);
  correctRef.current = correctTaps;
  const gameCardRef = useRef<HTMLDivElement>(null);
  const scrollToGame = () => {
    gameCardRef.current?.scrollIntoView({ block: "start" });
  };
  useEffect(() => {
    scrollToGame();
  }, []);
  // The hum must never keep playing after the game ends or
  // the player leaves it.
  useEffect(() => {
    return () => sounds.stopCprHum();
  }, []);

  // The clock: 30 seconds of compressions, once they start.
  useEffect(() => {
    if (phase !== "compressions") return;
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setSecondsLeft(cprTimeLeftSeconds(elapsed));
      if (isCprTimeUp(elapsed) && phaseRef.current === "compressions") {
        sounds.stopCprHum();
        const total = tapsRef.current;
        const correct = correctRef.current;
        if (didWinCpr(correct, total)) {
          award("home", "cpr", today);
          sounds.playHappySound("bell");
          setWonPoints(CPR_POINTS);
          setPhase("won");
          setMessage(`You did it — 30 seconds of steady compressions. You did ${total} compressions in 30 seconds, ${correct} of them right. +${CPR_POINTS} points.`);
        } else {
          setPhase("notYet");
          setMessage(
            `30 seconds up — you did ${total} compressions in 30 seconds, ${correct} of them right. You need ${CPR_WIN_MIN_CORRECT} right, and ${Math.round(CPR_WIN_MIN_ACCURACY * 100)}% right, to win. Try again?`,
          );
        }
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [phase, today, award]);

  const startCompressions = () => {
    sounds.prepareAudio();
    setTaps(0);
    setCorrectTaps(0);
    setLastDepth(null);
    setPace(null);
    setSecondsLeft(CPR_DURATION_SECONDS);
    lastTapAtRef.current = 0;
    startedAtRef.current = Date.now();
    setPhase("compressions");
    setMessage("Push hard and fast in the centre of the chest — 100 to 120 a minute, 2 inches deep. Keep the hum going!");
    if (typeof window !== "undefined") scrollToGame();
  };

  const startOver = () => {
    sounds.stopCprHum();
    setHandTries(0);
    setPhase("call911");
    setMessage("First — call 911. If somebody else is there, point to them and say “you call 911”.");
    if (typeof window !== "undefined") scrollToGame();
  };

  const pickHand = (id: string) => {
    sounds.prepareAudio();
    if (isCorrectHand(id)) {
      // A bell when they pick the right hand, then they can
      // start compressions (Richard, 2026-12-05).
      sounds.playHappySound("bell");
      setMessage("Right — heel of one hand in the centre of the chest, other hand on top, elbows locked, shoulders over your hands. Now start the compressions.");
      startCompressions();
    } else {
      // Wrong, and they do not go any further — they get a
      // try again (Richard, 2026-12-05).
      setHandTries((n) => n + 1);
      setMessage("Not that one — try again. The heel of one hand goes in the centre of the chest, the other hand on top.");
    }
  };

  const compress = (durationMs: number, force: number | null) => {
    if (phaseRef.current !== "compressions") return;
    const now = Date.now();
    const intervalMs = lastTapAtRef.current === 0 ? 550 : now - lastTapAtRef.current;
    lastTapAtRef.current = now;
    const thisPace = classifyPace(intervalMs);
    const depth = estimateDepthInches({ durationMs, force });
    const right = thisPace === "right" && isDepthRight(depth);
    setLastDepth(depth);
    setPace(thisPace);
    setTaps((n) => n + 1);
    if (right) {
      setCorrectTaps((n) => n + 1);
      // Solid humming sound while they are doing it right.
      sounds.startCprHum();
    } else {
      // Too slow or too fast — a gonk / bomp, and the hum
      // stops. Get it right again, and the hum comes back.
      sounds.stopCprHum();
      sounds.playCprGonk();
    }
  };

  const depthPercent = lastDepth === null ? 0 : Math.min(100, (lastDepth / 3) * 100);
  const greenLeft = (2 / 3) * 100;
  const greenWidth = ((2.4 - 2) / 3) * 100;

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">The Arcade — just for fun</p>
      <div ref={gameCardRef} className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="CPR game">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">CPR — push hard and fast</h2>
        <p className="mt-2 leading-relaxed text-[var(--text)]">
          Learn hands-only CPR by doing it — call 911, pick the right hand position, then push hard and fast for 30 seconds.
        </p>
        <p className="mt-2 text-sm font-bold text-[var(--text)]" aria-live="polite">
          {phase === "compressions"
            ? `${secondsLeft} seconds left · ${taps} compressions · ${correctTaps} right`
            : phase === "won"
              ? `You won — +${wonPoints} points`
              : "Call 911 first, then hands, then compressions."}
        </p>

        <p className="mt-3 min-h-[2.6em] text-center font-bold leading-snug text-[var(--text)]" aria-live="polite">{message}</p>

        {phase === "call911" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-4 text-center">
            <p className="font-display text-xl font-black text-[#2e2117]">Step 1 — Call 911</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              Before anything else. If somebody else is there, point to that person and say “you call 911”. If nobody else is around, you are on your own.
            </p>
            <button type="button" onClick={() => { sounds.prepareAudio(); setPhase("hands"); setMessage("Now pick the right hand position — heel of one hand in the centre of the chest."); }} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
              👉 Point to someone — “you call 911”
            </button>
            <button type="button" onClick={() => { sounds.prepareAudio(); setPhase("hands"); setMessage("Nobody else here — you are on your own. Now pick the right hand position — heel of one hand in the centre of the chest."); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
              Nobody else here — I&apos;m on my own
            </button>
          </div>
        )}

        {phase === "hands" && (
          <div className="mt-4">
            <p className="text-center font-display text-xl font-black text-[#2e2117]">Step 2 — Pick the right hand position</p>
            <p className="mt-1 text-center leading-relaxed text-[var(--text)]">
              Three pictures — pick the correct one. If you pick the wrong one, you do not go any further — you get a try again.
              {handTries > 0 ? ` Tries so far: ${handTries}.` : ""}
            </p>
            <div className="mt-3 space-y-3">
              {CPR_HAND_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => pickHand(option.id)}
                  className="felt-card felt-pressable w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 text-left"
                >
                  <span className="flex items-center gap-3">
                    <HandFigure option={option} />
                    <span>
                      <span className="block font-display text-lg font-black text-[#2e2117]">{option.label}</span>
                      <span className="mt-1 block leading-relaxed text-[var(--text)]">{option.description}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "compressions" && (
          <div className="mt-4">
            <p className="text-center font-display text-xl font-black text-[#2e2117]">Step 3 — Push hard and fast</p>
            {/* Depth meter — a phone cannot measure real force,
                so this is a proxy from the tap, not a measurement.
                The green zone is 2 to 2.4 inches deep. */}
            <div className="mt-3">
              <p className="text-center text-sm font-bold text-[var(--text)]">
                Depth — green is 2 to 2.4 inches{lastDepth === null ? "" : ` · last push ${lastDepth} inches`}
              </p>
              <div className="relative mt-2 h-4 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-warm)]" role="progressbar" aria-valuenow={lastDepth ?? 0} aria-valuemin={0} aria-valuemax={3} aria-label="Depth of the last compression, in inches — green is 2 to 2.4 inches">
                <div className="absolute top-0 h-full bg-[var(--leaf)] opacity-60" style={{ left: `${greenLeft}%`, width: `${greenWidth}%` }} />
                {lastDepth !== null && (
                  <div className="absolute top-0 h-full w-1.5 bg-[#2e2117]" style={{ left: `${depthPercent}%` }} />
                )}
              </div>
              <p className="mt-1 text-center text-xs text-[var(--dim)]">A phone cannot measure real force — this is a practice guide from your tap, not a measurement.</p>
            </div>
            <p className="mt-3 text-center font-bold text-[var(--text)]" aria-live="polite">
              {pace === "right"
                ? "♪ That hum means you are right — keep going!"
                : pace === "tooSlow"
                  ? "Gonk — too slow. Push faster, 100 to 120 a minute."
                  : pace === "tooFast"
                    ? "Gonk — too fast. Slow down a little, 100 to 120 a minute."
                    : "Tap the chest — 100 to 120 a minute."}
            </p>
            {/* The chest — tap it, again and again, for 30
                seconds. Pointer down starts the press, pointer
                up ends it, so the tap's length feeds the depth
                proxy; a keyboard tap works too, through click. */}
            <button
              type="button"
              aria-label="The chest — tap again and again, 100 to 120 times a minute"
              onPointerDown={(e) => {
                pressStartRef.current = Date.now();
                pressForceRef.current = (e as unknown as { force?: number }).force ?? null;
              }}
              onPointerUp={() => {
                compress(Date.now() - pressStartRef.current, pressForceRef.current);
              }}
              onClick={(e) => {
                // Keyboard taps come through click with no
                // pointer down first — count them as a firm tap.
                if (pressStartRef.current === 0) compress(120, null);
                pressStartRef.current = 0;
                void e;
              }}
              className="felt-card felt-pressable mt-3 flex min-h-56 w-full flex-col items-center justify-center rounded-[var(--radius)] border-4 border-[#c95a8a] bg-[#fbe3ee] p-6"
              style={{ touchAction: "manipulation", userSelect: "none" }}
            >
              <span className="font-display text-3xl font-black text-[#2e2117]" aria-hidden="true">🫀</span>
              <span className="mt-2 font-display text-2xl font-black text-[#2e2117]">Tap the chest</span>
              <span className="mt-1 text-center leading-relaxed text-[var(--text)]">Push hard and fast — 100 to 120 a minute, 2 inches deep, let the chest come all the way back up.</span>
              <span className="mt-2 text-sm font-bold text-[var(--text)]">{secondsLeft} seconds left · {taps} taps</span>
            </button>
          </div>
        )}

        {phase === "won" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--leaf)] bg-[var(--leaf-soft)] p-4 text-center" role="status">
            <p className="font-display text-xl font-black text-[#2e2117]">You did it — you win!</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              30 seconds of steady compressions — you did {taps} compressions in 30 seconds, {correctTaps} of them right — and +{wonPoints} points for finishing CPR.
            </p>
            <button type="button" onClick={startOver} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
              Play again — start over at Call 911
            </button>
          </div>
        )}
        {phase === "notYet" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--amber-soft)] p-4 text-center" role="status">
            <p className="font-display text-xl font-black text-[#2e2117]">Not quite this time</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              You did {taps} compressions in 30 seconds, {correctTaps} of them right. You need {CPR_WIN_MIN_CORRECT} right, and {Math.round(CPR_WIN_MIN_ACCURACY * 100)}% right, to win. The hum means you are right — the gonk means too slow or too fast.
            </p>
            <button type="button" onClick={startCompressions} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
              Try the 30 seconds again
            </button>
            <button type="button" onClick={startOver} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
              Start over — back to Call 911
            </button>
          </div>
        )}

        {/* What to do — CPR instructions, tap to expand.
            Collapsed by default, so it is one short line, not a
            big block to read. The steps are Hands-Only CPR,
            from the two links below — and call 911 first, or
            point at one person and tell them to call. */}
        <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            aria-expanded={instructionsOpen}
            onClick={() => setInstructionsOpen((open) => !open)}
            className="min-h-11 w-full rounded-[var(--radius)] px-4 py-2 text-left font-bold text-[var(--text)]"
          >
            {instructionsOpen ? "▾" : "▸"} What to do — CPR instructions
          </button>
          {instructionsOpen && (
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
        {onGoArcade && (
          <button type="button" onClick={() => { sounds.stopCprHum(); onGoArcade(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
            ← Back to The Arcade
          </button>
        )}
        <button type="button" onClick={() => { sounds.stopCprHum(); onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
        <p className="mt-3 text-center text-sm text-[var(--dim)]">
          Just for fun — no money, no ads, nothing to buy. Finish 30 seconds of steady compressions and you win +{CPR_POINTS} points — up to 2 scored wins a day (1,000 max). A phone cannot measure real force, so the depth is a practice guide from your tap, not a measurement — this game is not medical training.
        </p>
      </div>
    </div>
  );
}
