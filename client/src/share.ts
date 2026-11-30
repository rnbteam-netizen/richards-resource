// Share button (Richard, 2026-11-19, Mission Possible; cleaned up
// 2026-11-28): Home only. One tap shares the app with someone who
// could use it — the same warm cottage that is on Home.
//
// The shared image is the PLAIN welcome cottage
// (welcome-cottage.jpg) — the beautiful cottage, nothing baked
// on top of it. It used to be the Mission Possible email header
// (mission-possible-cottage-header.jpg), which has "Free secure
// site • https://richardsresource.com" baked into the top of the
// picture itself. That is where the "Free secure site" line in
// Richard's shared copy came from — not the phone, not the
// browser, our own image. Sharing that header meant the link
// appeared in the picture, again in the text, and again as the
// share URL — three times. The plain cottage has no link in the
// picture, so the recipient sees the cottage, one short line,
// and the link once.
//
// The link is carried ONCE, in the share URL field
// (navigator.share url) — it is NOT also written into the
// shared text, or the recipient's app shows it twice (once
// from the text, once from the url field). The mailto fallback
// has no url field, so the email body carries the link once,
// there and only there. The shared link is exactly
// https://richardsresource.com — no shortener, no tracking
// redirect, no tracking parameters of any kind.
//
// Behaviour: two shares, because Messenger and text messages
// behave differently (Richard, 2026-11-30). Tap "Share via text
// message" and the phone's native share sheet opens
// (navigator.share), sharing the cottage image + the link + the short
// text. Tap "Share via Messenger/Email" and the share sheet opens with
// text + link only, NO picture file: Messenger takes just the
// picture file and drops the text and the link, so the link-only
// share is what lets Messenger keep the link and build the
// cottage card from the page's Open Graph tags. If the phone has
// no share sheet, either way the fallback opens the visitor's own
// email app with a mailto: already filled in — email apps already
// contain Forward, so the visitor can send it on, or forward it,
// from there. Cancelling the share sheet does nothing: it must
// never bounce the visitor into an email they did not ask for.
//
// Sharing sends nothing about the visitor's personal
// information — except, of course, the standard from name the
// message app shows — and it earns +100 points for helping
// others, every time, no limit (Richard, 2026-11-28). The award
// itself is made by the Share button in App.tsx, not here. It
// never gates help:
// the button sits on Home, after the Happy Button, and never blocks
// the true message, the Happy Button, or the crisis box.
import shareCottage from "./assets/welcome-cottage.jpg";

export const SHARE_URL = "https://richardsresource.com";
export const SHARE_TITLE = "Richard's Resource";
export const SHARE_TEXT =
  "Richard's Resource — a free self-help app. We are so Happy you are here.";
export const SHARE_EMAIL_SUBJECT = "Richard's Resource — a free self-help app";
export const SHARE_EMAIL_BODY =
  "Richard's Resource — a free self-help app. We are so Happy you are here. https://richardsresource.com\n\nFree, no account, no fuss.";

export function buildShareMailto(): string {
  return `mailto:?subject=${encodeURIComponent(SHARE_EMAIL_SUBJECT)}&body=${encodeURIComponent(SHARE_EMAIL_BODY)}`;
}

type ShareNavigator = Navigator & {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
};

export async function shareApp(): Promise<"shared" | "cancelled" | "emailed"> {
  const nav = window.navigator as ShareNavigator;
  if (typeof nav.share === "function") {
    try {
      // Attach the cottage image when the phone's share sheet can
      // take a file; if it cannot, share text + link alone. A fetch
      // failure here must never stop the share itself.
      let files: File[] | undefined;
      try {
        const res = await fetch(shareCottage);
        const blob = await res.blob();
        const file = new File([blob], "richards-resource-cottage.jpg", {
          type: blob.type || "image/jpeg",
        });
        if (typeof nav.canShare === "function" && nav.canShare({ files: [file] })) {
          files = [file];
        }
      } catch {
        files = undefined;
      }
      await nav.share({
        title: SHARE_TITLE,
        text: SHARE_TEXT,
        url: SHARE_URL,
        ...(files ? { files } : {}),
      });
      return "shared";
    } catch (err) {
      // The visitor closed the share sheet: that is a no, not a
      // failure — do not bounce them into an email they did not ask for.
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      window.location.href = buildShareMailto();
      return "emailed";
    }
  }
  window.location.href = buildShareMailto();
  return "emailed";
}

// Link-only share (Richard, 2026-11-30): "Share via Messenger/Email".
// Same title, text and link as shareApp, but NO picture file —
// Messenger drops the link when a file is sent with it, and keeps
// the link when only text + link are sent, building the cottage
// card from the Open Graph tags on the page. Same mailto fallback
// and same cancel behaviour as shareApp.
export async function shareLinkOnly(): Promise<"shared" | "cancelled" | "emailed"> {
  const nav = window.navigator as ShareNavigator;
  if (typeof nav.share === "function") {
    try {
      await nav.share({
        title: SHARE_TITLE,
        text: SHARE_TEXT,
        url: SHARE_URL,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      window.location.href = buildShareMailto();
      return "emailed";
    }
  }
  window.location.href = buildShareMailto();
  return "emailed";
}
