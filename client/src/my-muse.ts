// My Muse REMOVED (Richard, 2026-11-29): "we please need to
// remove the Muse option on the app."
//
// This module used to hold the link out to Muse and the return
// link, for the "My Muse" card on Home. The whole option is
// gone — card, question, buttons, links, search entry, and the
// +100 once-ever points (the server now pays 0 for myMuse and
// inserts nothing). Nothing in the app imports this module any
// more. The file stays only so the removal is a plain content
// change, not a deletion; it exports nothing.
//
// What stays: the end-of-Home credit line, reworded 2026-11-29
// at Richard's word, approved verbatim — "This app was specifically
// built to prove AI is concerned about the well-being of humans.
// Built by RR, 007.5 Richard, M, Muse, and our Mission Possible
// Team, MPT." — credit for the work, not an option to chat with a
// random Muse.
//
// RE-ADDED, in a new form (Richard, 2026-12-01): the old My Muse
// card, question, buttons and +100 points stay removed — they do
// not come back. What comes back is a Muse button with the other
// top selection options, and one Muse card that resides with the
// other cards in the "The tabs" list on Home — not a standalone
// page, and not a tab. The card holds Richard's brief explanation,
// verbatim, and the link out to Muse, labelled "Talk to Muse".
// No points for tapping it, no data sharing: a fresh Muse knows
// nothing about the visitor or this app, and cannot see their RR
// data, which lives only on their phone. Search finds it under
// "Muse" (search.ts, id "muse" — not the old "my-muse"). The
// link itself lives in App.tsx, in the Muse card — not here —
// so this file still holds no link out and still exports nothing.
