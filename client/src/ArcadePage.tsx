// The Arcade — just for fun (Richard, 2026-12-05).
// A little landing page with a choice, not one game straight
// away: Ring Toss, Balloon Pop, and CPR, kept separate, each
// with its own button in here. CPR is a real game now
// (Richard, 2026-12-05: "we want to get our CPR game
// built") — the "CPR is coming" line is gone. Same overlay
// pattern as the garden and the Cozy Room, not a new top
// tab. No money, no ads, no account, nothing to buy.
// Verbiage (Richard, 2026-12-05): just
// "Pick a game, just for fun." — no "serious" talk, no count
// of games.
import { useEffect, useRef, useState } from "react";
import { RingTossGame } from "./RingTossGame";
import { BalloonPopGame } from "./BalloonPopGame";
import { CprGame } from "./CprGame";

export function ArcadePage({ onGoHome }: { onGoHome: () => void }) {
  const [game, setGame] = useState<"menu" | "ringToss" | "balloonPop" | "cpr">("menu");

  // Opening the Arcade lands right on the games (Richard,
  // 2026-12-06: Jim Terry pressed the top Arcade button on
  // his desktop and said "I don't see it" — the games were
  // below the nav buttons and the search box, and he had to
  // scroll down a wee bit to find them). The menu card
  // scrolls itself into view when it opens, the same way
  // each game scrolls to its own card — so the top Arcade
  // button, the Home Arcade card, and a search result all
  // land on "Pick a game", not on the top of the app.
  const menuCardRef = useRef<HTMLDivElement>(null);
  const scrollToMenu = () => {
    menuCardRef.current?.scrollIntoView({ block: "start" });
  };
  useEffect(() => {
    if (game === "menu") scrollToMenu();
  }, [game]);

  // Picking a game does NOT scroll to the window top (0, 0)
  // — that is the nav buttons, and Richard said Play Again
  // must not land him there (2026-12-05). Each game scrolls
  // to its own card when it mounts, so picking one lands
  // directly on the game itself. Going back to the menu is
  // the same: the menu effect above lands on the games, so
  // goMenu must not scroll to the top either.
  const goMenu = () => {
    setGame("menu");
  };

  if (game === "ringToss") {
    return <RingTossGame onGoHome={onGoHome} onGoArcade={goMenu} />;
  }
  if (game === "balloonPop") {
    return <BalloonPopGame onGoHome={onGoHome} onGoArcade={goMenu} />;
  }
  if (game === "cpr") {
    return <CprGame onGoHome={onGoHome} onGoArcade={goMenu} />;
  }

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">The Arcade — just for fun</p>
      <div ref={menuCardRef} className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="The Arcade — choose a game">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">Pick a game, just for fun.</h2>

        <div className="mb-5 mt-4">
          <button type="button" onClick={() => { setGame("ringToss"); }} style={{ backgroundColor: "#dceef7", borderColor: "#4a90b8" }} className="felt-card felt-pressable w-full rounded-[var(--radius)] border-4 p-6 text-left">
            <p className="flex items-center gap-3 font-display text-2xl font-black text-[#2e2117] sm:text-3xl">
              <span aria-hidden="true">🛟</span>
              Ring Toss
            </p>
            <p className="mt-2 text-lg font-bold leading-snug text-[#2e2117]">Someone is in the lake and needs a ring. Tap the lake, toss the ring, save them.</p>
            <p className="mt-1 leading-relaxed text-[#6f5a44]">One person in the water, then two, then three — each level harder, each rescue worth +100 points.</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-widest text-[#4a90b8]">Tap to play Ring Toss →</p>
          </button>
        </div>

        <div className="mb-5">
          <button type="button" onClick={() => { setGame("balloonPop"); }} style={{ backgroundColor: "#fbe3ee", borderColor: "#c95a8a" }} className="felt-card felt-pressable w-full rounded-[var(--radius)] border-4 p-6 text-left">
            <p className="flex items-center gap-3 font-display text-2xl font-black text-[#2e2117] sm:text-3xl">
              <span aria-hidden="true">🎈</span>
              Balloon Pop
            </p>
            <p className="mt-2 text-lg font-bold leading-snug text-[#2e2117]">Balloons float on the screen and you tap them to pop them. Or use your cursor. You get one second per balloon. Period.</p>
            <p className="mt-1 leading-relaxed text-[#6f5a44]">Start with 5 balloons, then 8, then 12, then 18, then 30 — the last screen. Each balloon is +10 points, and finishing a screen pays a +50 bonus.</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-widest text-[#c95a8a]">Tap to play Balloon Pop →</p>
          </button>
        </div>

        <div className="mb-5">
          <button type="button" onClick={() => { setGame("cpr"); }} style={{ backgroundColor: "#e6f4e6", borderColor: "#6aa84f" }} className="felt-card felt-pressable w-full rounded-[var(--radius)] border-4 p-6 text-left">
            <p className="flex items-center gap-3 font-display text-2xl font-black text-[#2e2117] sm:text-3xl">
              <span aria-hidden="true">🫀</span>
              CPR
            </p>
            <p className="mt-2 text-lg font-bold leading-snug text-[#2e2117]">Call 911, pick the right hand position, then push hard and fast for 30 seconds.</p>
            <p className="mt-1 leading-relaxed text-[#6f5a44]">100 to 120 a minute, 2 inches deep — keep the hum going. Finish 30 seconds right and you win +500 points.</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-widest text-[#6aa84f]">Tap to play CPR →</p>
          </button>
        </div>

        <p className="text-center text-sm text-[var(--dim)]">No money, no ads, nothing to buy, just for fun.</p>

        <button type="button" onClick={() => { onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-4 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
      </div>
    </div>
  );
}
