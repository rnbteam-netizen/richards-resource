import { useEffect, useRef } from "react";
import { recordFlyerView } from "./api";
import welcomeCottage from "./assets/welcome-cottage.jpg";

// Flyer cover (2026-12-08): the approved flyer rebuilt as a native app
// page — the first screen inside the app, shown only to first-time
// visitors. The URL line at the bottom is the ONLY door: tapping it
// calls onEnter, which claims the welcome and takes the visitor Home.
// There are no buttons. Viewing this cover sets nothing — a visitor
// who leaves without tapping sees it again on their next visit.
export function FlyerCover({ onEnter }: { onEnter: () => void }) {
  const recordedRef = useRef(false);
  useEffect(() => {
    if (recordedRef.current) return;
    recordedRef.current = true;
    void recordFlyerView();
  }, []);

  return (
    <main className="min-h-screen bg-[var(--bg)] px-5 py-8 text-center text-black">
      <h1 className="text-3xl font-bold">Richard's Resource</h1>
      <p className="mt-2 text-lg">Making the World 🌎 a Happier Place ❤️</p>
      <p className="mt-4 text-xl font-semibold">Free Private Life Survival Guide</p>
      <img
        src={welcomeCottage}
        alt="A cosy cottage"
        className="mx-auto mt-5 w-full max-w-md rounded-2xl"
      />
      <p className="mt-5">Life's not always easy. So here's your free Life survival guide.</p>
      <p className="mt-3 font-semibold">Who is it for? Humans.</p>
      <p className="mt-3">
        Free. Private. No fuss. No ads. No selling. We don't ask for any personal information. No name, no email, no phone number, no set-up account. We don't share your data. This is your personal journey... BUT YOU ARE NOT ALONE. Help is at your fingertips.
      </p>
      <p className="mt-5 text-xl font-semibold">What's inside?</p>
      <p className="mt-2">Packed full of self-help and external resources for a happier life ❤️</p>
      <p className="mt-2">Something for everyone.</p>
      <p className="mt-5">
        In crisis: call or text 988 (Suicide &amp; Crisis Lifeline) in the US, or call 911 in an emergency. Crisis Text Line: text HOME to 741741.
      </p>
      <p className="mt-3">This is not medical advice.</p>
      <p className="mt-6">
        <a
          href="https://richardsresource.com"
          onClick={(e) => {
            e.preventDefault();
            onEnter();
          }}
          className="inline-block min-h-12 px-2 py-3 text-lg font-bold underline"
        >
          https://richardsresource.com
        </a>{" "}
        • richardsresource3@gmail.com
      </p>
      <p className="mt-4">Yours for free, enjoy and share ✌️</p>
      <p className="mt-6 text-sm">© 2026 Richard's Resource. All rights reserved.</p>
    </main>
  );
}

