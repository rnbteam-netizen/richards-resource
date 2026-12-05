// Balloon Pop — the Arcade's second game (Richard, 2026-12-05).
// Balloons float on the screen and you tap them to pop them.
// Or use your cursor. You get one second per balloon. Period.
// (Richard's words, 2026-12-05, voice call — that is all the
// explanation the game gives. No layered-balloons talk, no
// fine print.)
// Tap, mouse, or keyboard: arrow keys or Tab move the cursor
// between balloons, Space or Enter pops the focused one — for
// laptop players who do not like touching the screen.
// +10 points per balloon, and +50 more if you finish a screen
// before the time runs out. If the time runs out first, you keep
// the points for the balloons you did pop, but you do NOT get
// the +50 bonus for that screen. Play again / start over after
// a timeout, and after finishing a run. Balloon Pop points are
// capped per action a day (40 pops, 400 max, and 4 bonuses, 200
// max — 600 max a day), like Ring Toss — the server decides, so
// a pop after the cap still pops the balloon, it just pays no
// more points that day.
// 3D rule (Richard, 2026-12-05): balloons can be layered,
// one in front of the other, offset — and a balloon hiding
// behind another cannot be popped until the front one is
// popped first. Only the visible part counts: a tap pops the
// frontmost balloon at that point, never a hidden one. The
// play area handles every tap itself (hitTap, in
// balloonpop.ts), so a tap in the corner of a balloon's box,
// outside the round balloon, pops nothing.
import { useEffect, useRef, useState } from "react";
import { usePoints, localDay } from "./App";
import { sounds } from "./sound";
import {
  balloonPositions,
  hitTap,
  isScreenComplete,
  isLastScreen,
  isTimedOut,
  popPoints,
  screenBalloonCount,
  screenSeconds,
  timeLeftSeconds,
  BALLOON_POP_BONUS_POINTS,
  BALLOON_POP_POINTS,
  type Balloon,
} from "./balloonpop";

function BalloonFigure({ balloon, popped }: { balloon: Balloon; popped: boolean }) {
  if (popped) {
    return (
      <span className="flex h-16 w-14 items-center justify-center text-2xl font-black text-[var(--accent)]" aria-hidden="true">
        💥
      </span>
    );
  }
  return (
    <svg width="56" height="76" viewBox="0 0 56 76" role="img" aria-label="A balloon — tap to pop it">
      {/* String, hanging below. */}
      <path d="M28 62 Q24 68 28 74" stroke="#6f5a44" strokeWidth="2" fill="none" />
      {/* The balloon itself, with a little shine. */}
      <ellipse cx="28" cy="32" rx="24" ry="28" fill={balloon.color} stroke="#2e2117" strokeWidth="1.5" />
      <ellipse cx="20" cy="22" rx="6" ry="9" fill="#ffffff" opacity="0.45" />
      <path d="M24 60 L32 60 L28 66 Z" fill={balloon.color} stroke="#2e2117" strokeWidth="1" />
    </svg>
  );
}

export function BalloonPopGame({ onGoHome, onGoArcade }: { onGoHome: () => void; onGoArcade?: () => void }) {
  const { award } = usePoints();
  const today = localDay();
  // Choking rescue — what to do if someone is choking
  // (Richard, 2026-12-05: "For the balloon game it might
  // be a good place for choking instructions", and "Yes,
  // please" to researching the links). Both links, as
  // Richard confirmed for the Ring Toss rescue links:
  // the Red Cross, Adult & Child Choking, and the
  // American Heart Association, 2025 CPR Guideline
  // Highlights. The URLs are in the links only — never
  // spelled out as text to read (Richard, 2026-12-05:
  // links should be tapped, not a big long thing to read).
  const [chokingOpen, setChokingOpen] = useState(false);
  const [screen, setScreen] = useState(1);
  const count = screenBalloonCount(screen);
  const [balloons, setBalloons] = useState<Balloon[]>(() => balloonPositions(screenBalloonCount(1), 1));
  const [popped, setPopped] = useState<Set<number>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(screenSeconds(count));
  const [phase, setPhase] = useState<"playing" | "screenDone" | "timedOut">("playing");
  const [screenPoints, setScreenPoints] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [message, setMessage] = useState("Balloons float on the screen and you tap them to pop them. Or use your cursor. You get one second per balloon. Period.");
  // The cursor: which balloon the keyboard / mouse is on. Arrow
  // keys or Tab move it between balloons, Space or Enter pops
  // the one it is on — for laptop players who do not like
  // touching the screen. The focused balloon gets a visible
  // ring, so you can see where the cursor is.
  const [focusedId, setFocusedId] = useState<number | null>(0);
  const startedAtRef = useRef(Date.now());
  // The game card itself — Play Again must land directly back
  // on the game (Richard, 2026-12-05, voice call: "if I hit
  // play again I'm not starting at the very top of the app,
  // where all our buttons are. I should navigate directly
  // back to the game"). So restarting scrolls to this card,
  // never to the window top (0, 0), which is the nav buttons.
  const gameCardRef = useRef<HTMLDivElement>(null);
  const scrollToGame = () => {
    gameCardRef.current?.scrollIntoView({ block: "start" });
  };
  // When the game first opens (from the Arcade menu), land on
  // the game itself too — not on the top of the app.
  useEffect(() => {
    scrollToGame();
  }, []);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const poppedRef = useRef(popped);
  poppedRef.current = popped;
  const countRef = useRef(count);
  countRef.current = count;

  // The clock: one second per balloon, so the time on a screen
  // is its balloon count in seconds — 5 seconds on screen 1,
  // 8 on screen 2, 12, 18, and 30 on screen 5.
  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setSecondsLeft(timeLeftSeconds(elapsed, countRef.current));
      if (isTimedOut(elapsed, countRef.current) && phaseRef.current === "playing") {
        const done = isScreenComplete(poppedRef.current.size, countRef.current);
        if (!done) {
          setPhase("timedOut");
          setMessage(
            `Time's up — you popped ${poppedRef.current.size} of ${countRef.current} balloons. You keep those points, but no +50 bonus this screen. Play again?`,
          );
        }
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [phase, screen]);

  const startScreen = (nextScreen: number) => {
    const nextCount = screenBalloonCount(nextScreen);
    // Scroll to the game FIRST, then start the clock — the
    // timer must not run while the player is scrolling down
    // to the balloons (Richard, 2026-12-05).
    if (typeof window !== "undefined") scrollToGame();
    setScreen(nextScreen);
    setBalloons(balloonPositions(nextCount, nextScreen));
    setPopped(new Set());
    setSecondsLeft(screenSeconds(nextCount));
    setPhase("playing");
    setScreenPoints(0);
    setFocusedId(0);
    startedAtRef.current = Date.now();
    setMessage(
      nextScreen === 1
        ? "Balloons float on the screen and you tap them to pop them. Or use your cursor. You get one second per balloon. Period."
        : isLastScreen(nextScreen)
          ? `Screen ${nextScreen} — ${nextCount} balloons, ${nextCount} seconds. This is the last screen — good luck!`
          : `Screen ${nextScreen} — ${nextCount} balloons, ${nextCount} seconds. Good luck!`,
    );
  };

  const startOver = () => {
    setTotalPoints(0);
    startScreen(1);
  };

  const pop = (id: number) => {
    if (phase !== "playing") return;
    if (popped.has(id)) return;
    sounds.prepareAudio();
    // One pop sound per balloon (Richard, 2026-12-05) —
    // a distinct pop, not the Happy Button tap tone. The
    // bell rings only when the whole screen is finished
    // in time, below — never on a single pop, and never
    // when the time runs out.
    sounds.playHappySound("pop");
    const next = new Set(popped);
    next.add(id);
    setPopped(next);
    // Move the cursor on to the next balloon still there, so
    // keyboard play keeps flowing without re-aiming.
    const remaining = balloons.filter((b) => !next.has(b.id));
    setFocusedId(remaining.length > 0 ? remaining[0]?.id ?? null : null);
    setScreenPoints((n) => n + BALLOON_POP_POINTS);
    setTotalPoints((n) => n + BALLOON_POP_POINTS);
    // +10 per balloon, up to 40 scored pops a day — the server
    // decides, so a pop after the cap still pops the balloon.
    award("home", "balloonPop", today);
    if (isScreenComplete(next.size, count)) {
      // Finished the screen in time: +50 bonus, up to 4 scored
      // bonuses a day — the server decides, like the pops.
      award("home", "balloonBonus", today);
      sounds.playHappySound("bell");
      setScreenPoints((n) => n + BALLOON_POP_BONUS_POINTS);
      setTotalPoints((n) => n + BALLOON_POP_BONUS_POINTS);
      setPhase("screenDone");
      setMessage(
        isLastScreen(screen)
          ? `You popped them all — ${count} balloons, ${popPoints(count)} points, plus a ${BALLOON_POP_BONUS_POINTS}-point bonus for finishing the screen — and that's every screen!`
          : `You popped them all — ${count} balloons, ${popPoints(count)} points, plus a ${BALLOON_POP_BONUS_POINTS}-point bonus for finishing the screen!`,
      );
    } else {
      setMessage(`Pop! ${next.size} of ${count} popped — ${count - next.size} to go, and ${secondsLeft} seconds left.`);
    }
  };

  // One tap handler for the whole play area, so the 3D rule
  // is decided by hitTap (frontmost balloon at that point
  // only), not by which rectangular button the browser
  // happens to put on top. A tap on a hidden balloon's
  // covered part pops the front balloon; a tap on its
  // visible part pops it; a tap outside every balloon pops
  // nothing.
  const playAreaRef = useRef<HTMLDivElement>(null);
  const handlePlayAreaTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    const rect = playAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const id = hitTap(balloons, popped, x, y);
    if (id !== null) pop(id);
  };

  // The cursor: moving the mouse over a balloon puts the
  // cursor on it, so you can see where you are before you click.
  const handlePlayAreaMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    const rect = playAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const id = hitTap(balloons, popped, x, y);
    if (id !== null) setFocusedId(id);
  };

  // Keyboard play: arrow keys or Tab move the cursor between
  // balloons, Space or Enter pops the focused one.
  const moveFocus = (step: 1 | -1) => {
    const available = balloons.filter((b) => !popped.has(b.id));
    if (available.length === 0) return;
    const current = available.findIndex((b) => b.id === focusedId);
    const nextIndex = current === -1 ? 0 : (current + step + available.length) % available.length;
    const next = available[nextIndex];
    if (next) setFocusedId(next.id);
  };
  const handlePlayAreaKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (phase !== "playing") return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "Tab") {
      e.preventDefault();
      moveFocus(e.shiftKey ? -1 : 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      moveFocus(-1);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (focusedId !== null && !popped.has(focusedId)) pop(focusedId);
    }
  };

  const poppedCount = popped.size;

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">The Arcade — just for fun</p>
      <div ref={gameCardRef} className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="Balloon Pop game">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">Balloon Pop — tap them all!</h2>
        <p className="mt-2 leading-relaxed text-[var(--text)]">
          Balloons float on the screen and you tap them to pop them. Or use your cursor. You get one second per balloon. Period.
        </p>
        <p className="mt-2 text-sm font-bold text-[var(--text)]" aria-live="polite">
          Screen {screen} · {poppedCount} of {count} popped · {secondsLeft} seconds left · {totalPoints} points in this run
        </p>
        {/* Time bar — it shrinks as the time runs down. */}
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-warm)]" role="progressbar" aria-valuenow={secondsLeft} aria-valuemin={0} aria-valuemax={screenSeconds(count)} aria-label="Time left on this screen">
          <div className="h-full bg-[var(--accent)] transition-[width] duration-200" style={{ width: `${(secondsLeft / screenSeconds(count)) * 100}%` }} />
        </div>

        {/* The play area — a warm sunrise sky, balloons floating on it.
            One tap handler for the whole area (see handlePlayAreaTap):
            the balloons themselves do not take taps, so a tap is
            judged by the frontmost balloon at that point, never by
            a hidden balloon underneath. */}
        <div
          ref={playAreaRef}
          onClick={handlePlayAreaTap}
          onMouseMove={handlePlayAreaMouseMove}
          onKeyDown={handlePlayAreaKeyDown}
          tabIndex={0}
          className="relative mt-4 w-full cursor-pointer overflow-hidden rounded-[var(--radius)] border-2 border-[#e8b64c] focus:outline-2"
          style={{
            minHeight: "340px",
            touchAction: "manipulation",
            userSelect: "none",
            background: "linear-gradient(180deg, #fde9c8 0%, #fbe3ee 55%, #dceef7 100%)",
          }}
          role="group"
          aria-label="Balloons to pop — tap a balloon, move the mouse to it, or use the arrow keys or Tab to move the cursor and Space or Enter to pop it."
        >
          {balloons.map((b) => (
            <div
              key={b.id}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${b.x}%`, top: `${b.y}%`, zIndex: b.z }}
            >
              <span
                className={
                  focusedId === b.id && !popped.has(b.id) && phase === "playing"
                    ? "block rounded-full ring-4 ring-[var(--accent)] ring-offset-2 ring-offset-white/60"
                    : "block"
                }
              >
                <BalloonFigure balloon={b} popped={popped.has(b.id)} />
              </span>
            </div>
          ))}
        </div>

        <p className="mt-3 min-h-[2.6em] text-center font-bold leading-snug text-[var(--text)]" aria-live="polite">{message}</p>

        {phase === "screenDone" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--leaf)] bg-[var(--leaf-soft)] p-4 text-center" role="status">
            <p className="font-display text-xl font-black text-[#2e2117]">{isLastScreen(screen) ? "You finished all the screens!" : `Screen ${screen} done!`}</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              You popped all {count} balloons — {screenPoints} points for this screen ({popPoints(count)} for the
              balloons, plus a {BALLOON_POP_BONUS_POINTS}-point bonus for finishing in time).
              {isLastScreen(screen)
                ? " That's all five screens — 5, 8, 12, 18, and 30 balloons, all popped in time. Well done!"
                : ` Next screen: ${screenBalloonCount(screen + 1)} balloons — one second per balloon.`}
            </p>
            {!isLastScreen(screen) && (
              <button type="button" onClick={() => startScreen(screen + 1)} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
                Next screen — {screenBalloonCount(screen + 1)} balloons →
              </button>
            )}
            <button type="button" onClick={startOver} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
              Play again — start over at screen 1
            </button>
          </div>
        )}
        {phase === "timedOut" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--amber-soft)] p-4 text-center" role="status">
            <p className="font-display text-xl font-black text-[#2e2117]">Time&apos;s up!</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              You popped {poppedCount} of {count} balloons — you keep those {popPoints(poppedCount)} points, but
              no +50 bonus this screen, because the time ran out first. That&apos;s the rule, and it&apos;s fair.
            </p>
            <button type="button" onClick={() => startScreen(screen)} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
              Try screen {screen} again
            </button>
            <button type="button" onClick={startOver} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
              Play again — start over at screen 1
            </button>
          </div>
        )}
        {/* What to do if someone is choking — tap to expand.
          Collapsed by default, so it is one short line, not a big
          block to read. The steps are the 2025 AHA / Red Cross
          way: 5 back blows, then 5 abdominal thrusts, alternate
          until the blockage comes out or they become
          unresponsive — and call 911 first, or point at one
          person and tell them to call. */}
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
        {onGoArcade && (
          <button type="button" onClick={() => { onGoArcade(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
            ← Back to The Arcade
          </button>
        )}
        <button type="button" onClick={() => { onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
        <p className="mt-3 text-center text-sm text-[var(--dim)]">
          Each balloon is +10 points, and finishing a screen pays a bonus of +50 — up to 40 scored pops (400 max) and 4 scored bonuses (200 max) a day, 600 max in all.
          Screen 1 pays 100 in all: 5 balloons, 50 points, plus the 50 bonus.
        </p>
      </div>
    </div>
  );
}
