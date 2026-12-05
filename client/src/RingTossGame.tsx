// Ring Toss — the Arcade game (Richard, 2026-12-05). Just for fun.
// A person in the lake needs a ring, and you toss them one from
// the bank. Tap only, phone only, nothing complicated.
// Success takes timing, aim, AND distance — all three, as Richard
// asked. Difficulty rises every level, and you have to complete
// the mission to advance: level 1 is 1 person to save, level 2 is
// 2 people, level 3 is 3 people, and so on — faster, farther,
// more people, and more points for finishing each
// mission (+100 per rescue, plus a flat +100 mission bonus for
// finishing the level and getting to the next one, Richard,
// 2026-12-05). No boats (Richard, 2026-12-05, voice call): level
// 2 is just two people in the water, level 3 is three people in
// the water — no canoe, no rowboat. No choppy water — Richard said
// that seems kind of hard to simulate, so it is skipped on purpose.
// No money, no ads, no account, nothing to buy. Ring-toss points
// are capped at 8 scored awards a day (800 max), like the Happy
// Button — the server decides, so a rescue after the cap still
// saves the person, it just pays no more points that day.
// Keep it simple — no long explanation, people can figure it out.
import { useEffect, useRef, useState } from "react";
import { usePoints, localDay } from "./App";
import { sounds } from "./sound";
import { levelConfig, missionBonusPoints, swimmerAtLanding, tossHits, RING_TOSS_POINTS, type RingTossLevel } from "./ringtoss";
import ringTossLake from "./assets/ring-toss-lake.webp";

type Swimmer = {
  id: number;
  x: number;
  direction: 1 | -1;
  saved: boolean;
  shirt: string;
};

const SHIRTS = ["#c95a8a", "#5b9bbf", "#6aa84f", "#d99a4e"];

function startSwimmers(level: RingTossLevel): Swimmer[] {
  return Array.from({ length: level.people }, (_, i) => ({
    id: i,
    // Spread the people across the lake, not all in one spot.
    x: 20 + i * (60 / Math.max(1, level.people - 1 || 1)),
    direction: i % 2 === 0 ? 1 : -1,
    saved: false,
    shirt: SHIRTS[i % SHIRTS.length] ?? "#c95a8a",
  }));
}

/** The red-and-white life ring, with "Richard's Resource" written on it. */
export function LifeRing({ size = 64, label = "Richard's Resource life ring" }: { size?: number; label?: string }) {
  const id = useRef(`rr-${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label}>
      <defs>
        <path id={`${id}-arc`} d="M 50,50 m -34,0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0" fill="none" />
      </defs>
      <circle cx="50" cy="50" r="44" fill="#fff" stroke="#c0392b" strokeWidth="3" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="#c0392b" strokeWidth="16" strokeDasharray="69 207" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="#c0392b" strokeWidth="16" strokeDasharray="69 207" transform="rotate(90 50 50)" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="#c0392b" strokeWidth="16" strokeDasharray="69 207" transform="rotate(180 50 50)" />
      <circle cx="50" cy="50" r="44" fill="none" stroke="#c0392b" strokeWidth="16" strokeDasharray="69 207" transform="rotate(270 50 50)" />
      <circle cx="50" cy="50" r="24" fill="#bfe3f7" stroke="#c0392b" strokeWidth="2" />
      <text fontSize="8.2" fontWeight="bold" fill="#c0392b" letterSpacing="0.5">
        <textPath href={`#${id}-arc`}>RICHARD'S RESOURCE •</textPath>
      </text>
    </svg>
  );
}

/** A person in the water, waving for help — head, shoulders and
 *  raised arms above the water, drawn to look like a real person
 *  rather than a cartoon face. The figure is centred on its
 *  spot in the water, with a water line across its chest, so
 *  the person reads as IN the water, not standing on the bank
 *  or running along the bottom of the screen. */
function SwimmerFigure({ shirt, saved }: { shirt: string; saved: boolean }) {
  return (
    <div className="relative flex flex-col items-center" aria-hidden="true">
      {saved ? (
        <span className="mb-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-[var(--text)]">Saved! ✓</span>
      ) : (
        <span className="mb-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-[var(--crisis)]">Help!</span>
      )}
      <svg width="52" height="58" viewBox="0 0 52 58">
        {/* Raised arms, waving. */}
        <path d="M18 34 L8 16" stroke="#e8b98a" strokeWidth="6" strokeLinecap="round" />
        <path d="M34 34 L44 16" stroke="#e8b98a" strokeWidth="6" strokeLinecap="round" />
        {/* Shoulders and chest, just above the water. */}
        <path d="M14 58 L14 44 Q26 34 38 44 L38 58 Z" fill={shirt} />
        {/* Head. */}
        <circle cx="26" cy="26" r="11" fill="#e8b98a" />
        <path d="M15 26 Q16 14 26 14 Q36 14 37 26 Q32 19 26 19 Q20 19 15 26 Z" fill="#5b4632" />
        <circle cx="22" cy="27" r="1.4" fill="#2e2117" />
        <circle cx="30" cy="27" r="1.4" fill="#2e2117" />
        <path d="M22 32 Q26 35 30 32" stroke="#2e2117" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
      {/* Water line across the chest — the person is in the water. */}
      <div className="absolute bottom-1 left-1/2 h-3 w-16 -translate-x-1/2 rounded-full bg-[#7fb8dd]/85" />
    </div>
  );
}

export function RingTossGame({ onGoHome, onGoArcade }: { onGoHome: () => void; onGoArcade?: () => void }) {
  const { award } = usePoints();
  const today = localDay();
  // Drowning rescue — what to do if you see someone drowning
  // (Richard, 2026-12-05: "Ring toss needs a link for what to
  // do if you see someone drowning", scouting's reach, throw,
  // row, go — and "Don't have to quote me. There are available
  // nice links on the web. Please research"). Both links, as
  // Richard confirmed ("Should we put both?" — "Yes please."):
  // the Red Cross, "Reach or Throw, Don't Go", and Iowa DNR,
  // "7 Tips to Prevent Drowning", which spells out Reach, Throw,
  // Row, Go. The URLs are in the links only — never spelled out
  // as text to read (Richard, 2026-12-05: links should be tapped,
  // not a big long thing to read).
  const [rescueOpen, setRescueOpen] = useState(false);
  // The drowning-rescue section, so the out-of-rings question
  // can open it and scroll to it (Richard, 2026-12-05: if
  // someone is still in the water struggling, "What should I
  // do next to save a drowning person?").
  const rescueRef = useRef<HTMLDivElement>(null);
  // Which rescue the player picked when the rings ran out —
  // Reach, Throw, Row or Go. Row is the right answer here:
  // they can't reach him, and they can't throw anything to
  // him (no rings left), so the answer is actually row.
  const [rescuePick, setRescuePick] = useState<"Reach" | "Throw" | "Row" | "Go" | null>(null);
  const [level, setLevel] = useState(1);
  const config = levelConfig(level);
  const [swimmers, setSwimmers] = useState<Swimmer[]>(() => startSwimmers(levelConfig(1)));
  const [ringsLeft, setRingsLeft] = useState(config.rings);
  const [savedCount, setSavedCount] = useState(0);
  const [levelPoints, setLevelPoints] = useState(0);
  const [flying, setFlying] = useState<{ x: number; y: number; key: number } | null>(null);
  const [message, setMessage] = useState("Tap on the lake where you want the ring to land — lead them a little, they keep moving!");
  const [phase, setPhase] = useState<"playing" | "levelDone" | "gameOver">("playing");
  const swimmersRef = useRef(swimmers);
  swimmersRef.current = swimmers;
  const configRef = useRef(config);
  configRef.current = config;
  const flyingRef = useRef(false);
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

  // The people drift across the lake, turning back at the banks.
  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => {
      setSwimmers((prev) =>
        prev.map((s) => {
          if (s.saved) return s;
          let x = s.x + s.direction * configRef.current.speed * 0.06;
          let direction = s.direction;
          if (x > 94) { x = 94; direction = -1; }
          if (x < 6) { x = 6; direction = 1; }
          return { ...s, x, direction };
        }),
      );
    }, 60);
    return () => window.clearInterval(timer);
  }, [phase, level]);

  const startLevel = (nextLevel: number) => {
    const next = levelConfig(nextLevel);
    setLevel(nextLevel);
    setSwimmers(startSwimmers(next));
    setRingsLeft(next.rings);
    setLevelPoints(0);
    setFlying(null);
    flyingRef.current = false;
    setRescuePick(null);
    setPhase("playing");
    setMessage(`Level ${nextLevel} — ${next.people} ${next.people === 1 ? "person" : "people"} in the water. Tap the lake, toss the ring, save them!`);
    if (typeof window !== "undefined") scrollToGame();
  };

  // Row rescue: the rings have run out and someone is still in
  // the water. Row is the right answer — they can't reach him,
  // and they can't throw anything to him — so rowing out saves
  // them and completes the mission, with the row rescue: +100
  // per person still out there, plus the flat +100 mission
  // bonus, just like a ring rescue (Richard, 2026-12-05:
  // "If they pick row maybe they win").
  const rowRescue = () => {
    const remaining = swimmersRef.current.filter((s) => !s.saved);
    if (remaining.length === 0) return;
    setSwimmers((prev) => prev.map((s) => ({ ...s, saved: true })));
    setSavedCount((n) => n + remaining.length);
    setLevelPoints((n) => n + RING_TOSS_POINTS * remaining.length);
    remaining.forEach(() => award("home", "ringToss", today));
    sounds.playHappySound("bell");
    const bonus = missionBonusPoints(configRef.current);
    award("home", "ringToss", today);
    setLevelPoints((n) => n + bonus);
    setPhase("levelDone");
    setMessage(
      `You rowed out and saved ${remaining.length} ${remaining.length === 1 ? "person" : "people"} — ${RING_TOSS_POINTS * configRef.current.people + bonus} points for this mission.`,
    );
  };

  // What to do next, when the rings have run out: Reach, Throw,
  // Row or Go. Only Row wins. A wrong pick does not win — it
  // says why it won't work here, and opens the drowning
  // instructions so the player can read them and try again.
  const pickRescue = (choice: "Reach" | "Throw" | "Row" | "Go") => {
    if (choice === "Row") {
      rowRescue();
      return;
    }
    setRescuePick(choice);
    setRescueOpen(true);
    // Let the section open first, then scroll to it.
    window.setTimeout(() => rescueRef.current?.scrollIntoView({ block: "start" }), 50);
  };

  const toss = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== "playing" || flyingRef.current) return;
    if (ringsLeft <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const aimX = ((e.clientX - rect.left) / rect.width) * 100;
    const aimY = ((e.clientY - rect.top) / rect.height) * 100;
    const cfg = configRef.current;
    // Work out, right now, where each person will be when the
    // ring lands — timing, aim and distance all count.
    const targets = swimmersRef.current.filter((s) => !s.saved);
    const hit = targets.find((s) =>
      tossHits({ aimX, aimY, swimmerX: s.x, direction: s.direction, level: cfg }),
    );
    const landingX = hit ? swimmerAtLanding(hit.x, cfg.speed, hit.direction, cfg.flightMs) : aimX;
    const landingY = hit ? cfg.swimmerY : aimY;
    sounds.prepareAudio();
    sounds.playHappySound("tap");
    flyingRef.current = true;
    // The ring starts at the bank (bottom centre) and flies to
    // where it lands — set it at the bank first, then move it,
    // so the CSS transition actually animates the flight.
    setFlying({ x: 50, y: 96, key: Date.now() });
    window.setTimeout(() => setFlying((f) => (f ? { ...f, x: landingX, y: landingY } : f)), 30);
    setRingsLeft((n) => n - 1);
    const ringsAfter = ringsLeft - 1;
    window.setTimeout(() => {
      setFlying(null);
      flyingRef.current = false;
      if (hit) {
        const remaining = swimmersRef.current.filter((s) => !s.saved && s.id !== hit.id);
        setSwimmers((prev) => prev.map((s) => (s.id === hit.id ? { ...s, saved: true } : s)));
        setSavedCount((n) => n + 1);
        setLevelPoints((n) => n + RING_TOSS_POINTS);
        // +100 per rescue, up to 8 scored ring-toss awards a day —
        // the server decides, so a rescue after the cap still
        // saves the person.
        award("home", "ringToss", today);
        sounds.playHappySound("bell");
        if (remaining.length === 0) {
          // Mission complete: finishing the mission pays a flat
          // +100 bonus for getting to the next level (Richard,
          // 2026-12-05) — one award, not one per person — so
          // level 1 is 200 in all, level 2 is 300, level 3 is
          // 400, and so on. The server caps scored ring-toss
          // awards at 8 a day, so a bonus after the cap still
          // counts in the game, it just pays no more points
          // that day.
          const bonus = missionBonusPoints(configRef.current);
          award("home", "ringToss", today);
          // The rescue's own +100 was already added above; the
          // mission bonus is on top of it.
          setLevelPoints((n) => n + bonus);
          setPhase("levelDone");
          setMessage(
            `Mission complete! You saved ${configRef.current.people} ${configRef.current.people === 1 ? "person" : "people"} in level ${level} — ${RING_TOSS_POINTS * configRef.current.people + bonus} points for this mission.`,
          );
        } else {
          setMessage(`Saved! ${remaining.length} more to go — and you have ${ringsAfter} ${ringsAfter === 1 ? "ring" : "rings"} left.`);
        }
      } else {
        // Miss: the ring went out and saved nobody — it still
        // makes a sound, a little buzz, so the player knows the
        // throw happened (Richard, 2026-12-05, voice call: "we
        // should probably add a sound a little bell or something
        // a buzz or something for the ring toss"). Throw is the
        // tap tone, a save is the bell, a miss is the buzz.
        sounds.playHappySound("buzz");
        if (ringsAfter <= 0) {
          const stillOut = swimmersRef.current.filter((s) => !s.saved).length;
          if (stillOut > 0) {
            setPhase("gameOver");
            setMessage(`Out of rings — ${stillOut} ${stillOut === 1 ? "person is" : "people are"} still out there. Try this level again?`);
          }
        } else {
          setMessage(`Missed — the ring splashed down short. ${ringsAfter} ${ringsAfter === 1 ? "ring" : "rings"} left. Lead them a little more!`);
        }
      }
    }, cfg.flightMs);
  };

  const savedThisLevel = swimmers.filter((s) => s.saved).length;

  return (
    <div>
      <p className="mb-3 text-center font-display text-xl font-bold text-[var(--accent)]">The Arcade — just for fun</p>
      <div ref={gameCardRef} className="felt-card rounded-[var(--radius)] border-2 border-[var(--sun)] bg-[var(--surface)] p-5" role="region" aria-label="Ring Toss game">
        <h2 className="font-display text-2xl font-black text-[#2e2117]">Ring Toss — save them with a ring</h2>
        <p className="mt-2 leading-relaxed text-[var(--text)]">
          Someone is in the lake and needs a ring. Tap the lake to toss one.
        </p>
        <p className="mt-2 text-sm font-bold text-[var(--text)]" aria-live="polite">
          Level {level} · {savedThisLevel} of {swimmers.length} saved · {ringsLeft} {ringsLeft === 1 ? "ring" : "rings"} left · {savedCount} saved in all
        </p>

        {/* The lake — tap it to toss. */}
        <div
          role="button"
          tabIndex={0}
          aria-label="The lake — tap where you want the ring to land"
          onClick={toss}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              // Keyboard toss: aim at the nearest person still out there.
              const target = swimmersRef.current.find((s) => !s.saved);
              if (target && phase === "playing" && !flyingRef.current && ringsLeft > 0) {
                const rect = e.currentTarget.getBoundingClientRect();
                const evt = {
                  currentTarget: e.currentTarget,
                  clientX: rect.left + (swimmerAtLanding(target.x, configRef.current.speed, target.direction, configRef.current.flightMs) / 100) * rect.width,
                  clientY: rect.top + (configRef.current.swimmerY / 100) * rect.height,
                } as React.MouseEvent<HTMLDivElement>;
                toss(evt);
              }
            }
          }}
          className="relative mt-4 w-full cursor-pointer overflow-hidden rounded-[var(--radius)] border-2 border-[#5b9bbf] focus:outline-2"
          style={{ touchAction: "manipulation", userSelect: "none" }}
        >
          <img src={ringTossLake} alt="A calm lake at sunrise — the ring toss lake" className="block w-full" draggable={false} />
          {swimmers.map((s) => (
            <div
              key={s.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left] duration-75 ease-linear"
              style={{ left: `${s.x}%`, top: `${config.swimmerY}%`, opacity: s.saved ? 0.85 : 1 }}
            >
              <SwimmerFigure shirt={s.shirt} saved={s.saved} />
            </div>
          ))}
          {flying && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all ease-out"
              style={{ left: `${flying.x}%`, top: `${flying.y}%`, transitionDuration: `${config.flightMs}ms` }}
            >
              <LifeRing size={56} />
            </div>
          )}
          {/* The bank, where you stand to throw. */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
            <LifeRing size={72} label="Your ring — red and white, Richard's Resource" />
          </div>
        </div>

        <p className="mt-3 min-h-[2.6em] text-center font-bold leading-snug text-[var(--text)]" aria-live="polite">{message}</p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-semibold text-[var(--dim)]">Rings left:</span>
          {Array.from({ length: Math.max(0, ringsLeft) }, (_, i) => (
            <LifeRing key={i} size={34} label="A ring left to throw" />
          ))}
          {ringsLeft === 0 && <span className="text-sm font-semibold text-[var(--dim)]">none — try again</span>}
        </div>

        {phase === "levelDone" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--leaf)] bg-[var(--leaf-soft)] p-4 text-center" role="status">
            <p className="font-display text-xl font-black text-[#2e2117]">Mission complete!</p>
            <p className="mt-1 leading-relaxed text-[var(--text)]">
              You saved {config.people} {config.people === 1 ? "person" : "people"} in level {level} — {levelPoints} points
              for this mission ({config.people * RING_TOSS_POINTS} for the rescues, plus a {missionBonusPoints(config)}-point mission bonus).
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text)]">
              Next mission: {levelConfig(level + 1).people} {levelConfig(level + 1).people === 1 ? "person" : "people"} to save.{" "}
              Farther away, moving faster, and more people to save.
            </p>
            <button type="button" onClick={() => startLevel(level + 1)} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white">
              Next mission — level {level + 1} →
            </button>
          </div>
        )}
        {phase === "gameOver" && (
          <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] p-4 text-center">
            <p className="font-bold leading-relaxed text-[var(--text)]">
              Someone is still in the water struggling.
            </p>
            <p className="mt-2 font-bold leading-relaxed text-[var(--text)]">
              What should I do next to save a drowning person?
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["Reach", "Throw", "Row", "Go"] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => pickRescue(choice)}
                  className="felt-btn min-h-12 rounded-[var(--radius)] bg-[var(--accent)] px-4 font-bold text-white"
                >
                  {choice}
                </button>
              ))}
            </div>
            {rescuePick === "Reach" && (
              <p className="mt-3 font-bold leading-relaxed text-[var(--text)]" role="status">
                Reach won&apos;t work — you can&apos;t reach him from here. Read the drowning instructions below and try again.
              </p>
            )}
            {rescuePick === "Throw" && (
              <p className="mt-3 font-bold leading-relaxed text-[var(--text)]" role="status">
                Throw won&apos;t work — you have no rings left to throw. Read the drowning instructions below and try again.
              </p>
            )}
            {rescuePick === "Go" && (
              <p className="mt-3 font-bold leading-relaxed text-[var(--text)]" role="status">
                Go — don&apos;t go in unless you are trained. That&apos;s not the answer here. Read the drowning instructions below and try again.
              </p>
            )}
            <button type="button" onClick={() => startLevel(level)} className="felt-btn mt-3 min-h-12 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-bold text-[var(--text)]">
              Try level {level} again
            </button>
          </div>
        )}
        {/* What to do if you see someone drowning — tap to expand.
          Collapsed by default, so it is one short line, not a big
          block to read. The steps are the scouting way, Reach,
          Throw, Row, Go, from the two links below — and call 911
          first, or point at one person and tell them to call. */}
        <div ref={rescueRef} className="mt-4 rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)]">
          <button
            type="button"
            aria-expanded={rescueOpen}
            onClick={() => setRescueOpen((open) => !open)}
            className="min-h-11 w-full rounded-[var(--radius)] px-4 py-2 text-left font-bold text-[var(--text)]"
          >
            {rescueOpen ? "▾" : "▸"} What to do if you see someone drowning
          </button>
          {rescueOpen && (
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
        {onGoArcade && (
          <button type="button" onClick={() => { onGoArcade(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
            ← Back to The Arcade
          </button>
        )}
        <button type="button" onClick={() => { onGoHome(); if (typeof window !== "undefined") window.scrollTo(0, 0); }} className="mt-3 min-h-11 w-full rounded-[var(--radius)] border-2 border-[var(--border)] bg-[var(--surface)] px-4 font-semibold text-[var(--text)]">
          ← Back to Home
        </button>
        <p className="mt-3 text-center text-sm text-[var(--dim)]">
          Just for fun — no money, no ads, nothing to buy. Each rescue is +100 points, and finishing a mission pays a bonus
          of +100 for getting to the next level — up to 8 scored ring-toss points a day (800 max).
        </p>
      </div>
    </div>
  );
}
