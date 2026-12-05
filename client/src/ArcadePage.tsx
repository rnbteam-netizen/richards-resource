// The Arcade — just for fun (Richard, 2026-12-05).
// The app is kind of serious most of it, so the Arcade is a
// little landing page with a choice, not one game straight
// away: Ring Toss, and Balloon Pop, kept separate, each with
// its own button in here. CPR is next — coming soon, no button
// for it yet. Same overlay pattern as the garden and the Cozy
// Room, not a new top tab. No money, no ads, no account,
// nothing to buy.
import { useState } from "react";
import { RingTossGame } from "./RingTossGame";
import { BalloonPopGame } from "./BalloonPopGame";

export function ArcadePage({ onGoHome }: { onGoHome: () => void }) {
  const [game, setGame] = useState<"menu" | "ringToss" | "balloonPop">("menu");

  // Picking a game does NOT scroll to the window top (0, 0)
  // — that is the nav buttons, and Richard said Play Again
  // must not land him there (2026-12-05). Each game scrolls
  // to its own card when it mounts, so picking one lands
  // directly on the game itself.
  const goMenu = () => {
    setGame("menu");
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  };

  if (game === "ringToss") {
    return <RingTossGame onGoHome={onGoHome} onGoArcade={goMenu} />;
  }
  if (game === "balloonPop") {
    return <BalloonPopGame onGoHome={onGoHome} onGoArcade={goMenu} />;
  }

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">The Arcade — just for fun</p>
      <div className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="The Arcade — choose a game">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">Pick a game — just for fun</h2>
        <p className="mt-2 leading-relaxed text-[var(--text)]">
          The app is kind of serious most of it, so here is a little fun. Two games so far, kept separate —
          pick one, play it, and come back here any time to try the other.
        </p>

        <div className="mb-5 mt-4">
          <button type="button" onClick={() => { setGame("ringToss"); }} style={{ backgroundColor: "#dceef7", borderColor: "#4a90b8" }} className="felt-card felt-pressable w-full rounded-[var(--radius)] border-4 p-6 text-left">
            <p className="flex items-center gap-3 font-display text-2xl font-black text-[#2e2117] sm:text-3xl">
              <span aria-hidden="true">🛟</span>
              Ring Toss
            </p>
            <p className="mt-2 text-lg font-bold leading-snug text-[#2e2117]">Someone is in the lake and needs a ring. Tap the lake, toss the ring, save them.</p>
            <p className="mt-1 leading-relaxed text-[#6f5a44]">One person swimming along, then two in a canoe that tipped over, then three in a sinking rowboat — each level harder, each rescue worth +100 points.</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-widest text-[#4a90b8]">Tap to play Ring Toss →</p>
          </button>
        </div>

        <div className="mb-5">
          <button type="button" onClick={() => { setGame("balloonPop"); }} style={{ backgroundColor: "#fbe3ee", borderColor: "#c95a8a" }} className="felt-card felt-pressable w-full rounded-[var(--radius)] border-4 p-6 text-left">
            <p className="flex items-center gap-3 font-display text-2xl font-black text-[#2e2117] sm:text-3xl">
              <span aria-hidden="true">🎈</span>
              Balloon Pop
            </p>
            <p className="mt-2 text-lg font-bold leading-snug text-[#2e2117]">Balloons float on the screen — tap them to pop them, before the time runs out.</p>
            <p className="mt-1 leading-relaxed text-[#6f5a44]">Start with 5 balloons and 5 seconds, then 8, then 12, then 18, then 30 — the last screen — same 5 seconds every screen. Each balloon is +10 points, and finishing a screen pays a +50 bonus.</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-widest text-[#c95a8a]">Tap to play Balloon Pop →</p>
          </button>
        </div>

        <p className="text-center text-sm text-[var(--dim)]">More games coming — CPR is next. No money, no ads, nothing to buy, just for fun.</p>

        <button type="button" onClick={() => { onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-4 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
      </div>
    </div>
  );
}
