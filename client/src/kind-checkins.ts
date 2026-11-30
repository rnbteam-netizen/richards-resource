// REMOVED (Richard, 2026-11-30): "we want to please remove
// the kind check ins from RR."
//
// This module used to hold the opt-in prompts — the ask, the
// frequency choice, the due card, and the browser note. The
// whole option is gone. Nothing in the app imports this
// module any more. The file stays only so the removal is a
// plain content change, not a deletion; it exports nothing.
//
// What stays: the self Check in — the top "Check in" button,
// +50 points, up to 4 times a day, and the Check in card on
// Home that shows what a check-in earned today. Points
// already earned stay earned. Old saved settings under the
// old localStorage key are simply never read again.
