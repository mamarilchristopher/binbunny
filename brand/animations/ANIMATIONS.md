# Bin Bunny animations

Made 11 December 2026 from the brand pack's own vector parts. Nine clips: five loops, one for each resting state, and four one-shots for the moments between them. `Bin-Bunny-animation-showreel.mp4` plays them all in order with labels.

This file replaces the earlier `bin-bunny-shredding-notes.md`.

Added 11 December 2026, at Chris's request: `munch-carrot` and `shred-munch-loop`, drawn by `source/anims.py` from the same parts. The bites play 1.5 times faster than drawn (`BITE_SPEED`); Chris picked that speed from a preview. The carrot's leaves are Ink because the palette has no green. Only `shred-munch-loop` is in the app (`assets/mascot/anim`); its MP4 and the one-shot's files are not stored, as the script renders them.

Also added 11 December 2026: `rummaging-loop`, from Chris's pose reference and approved from a preview. The app shows "rummaging" where it said "sniffing", so this loop replaces `sniffing-loop` on Scan. Its still for Reduce Motion is `assets/mascot/bin-bunny-rummaging-512.png`, the loop's first frame cropped to the mascot's box. `sniffing-loop` and its still stay in the folder but are no longer in the app.

Added 11 December 2026 for Play fetch, approved by Chris: `fetch-catch` (a left swipe feeds a photo) and `sad-keep` (a right swipe keeps it). Both start and end on idle's first frame, pixel for pixel, so they can restart on every swipe. In the app as `assets/mascot/anim/bin-bunny-fetch-catch-transparent.webp` and `bin-bunny-sad-keep-transparent.webp`, played by `FetchBunny`. Reduce Motion stills: `bin-bunny-fetch-512.png` (t = 0.56 s), `bin-bunny-sad-512.png` (t = 0.95 s) and `bin-bunny-idle-clip-512.png` (idle at 0 s), all cut the same way as the rummaging still, so they line up with each other.

Changed 12 December 2026, at Chris's request: the full pose now shows the same smile and two upper front teeth as idle and the logo. The old tilted paper scrap at the corner of its mouth read as a crooked lower tooth. `full-loop`, `shred-munch-loop` and `munch-carrot` were rendered again; all joins below still match.

Added 12 December 2026 for the carrot easter egg, picked by Chris from three options each: `beg-carrots` (Chris's mix of "pretty please" and "carrot eyes"), `carrot-feast` (the "typewriter" feast, then a settle into the bin belly up) and `lounging-loop` ("lounging belly up"). Chris's rule: keep it rare and short, so `beg-carrots` plays once when carrot photos turn up and again only on a tap, never on a timer, and `carrot-feast` plays once after iOS confirms the carrot snack. The unpicked options are in git history (`source/carrot_egg.py`, commit 4721b70). In the app as `assets/mascot/anim/bin-bunny-beg-carrots-transparent.webp`, `bin-bunny-carrot-feast-transparent.webp` and `bin-bunny-lounging-loop-transparent.webp`. Reduce Motion stills, cut the same way as the rummaging still: `bin-bunny-begging-512.png` (`beg-carrots` at 0.86 s) and `bin-bunny-lounging-512.png` (`lounging-loop` at 0 s).

## The set

| Clip | Type | Length | Where it plays | Starts on | Ends on |
| --- | --- | --- | --- | --- | --- |
| `hello` | One-shot | 2.3 s | Welcome screen, first open | Empty bin | Idle |
| `idle-loop` | Loop | 4.0 s | Welcome after `hello`; Home at rest | Idle | Idle |
| `sniffing-loop` | Loop | 2.0 s | Scan | Sniffing | Sniffing |
| `hungry-loop` | Loop | 2.0 s | Home when packs are waiting | Hungry | Hungry |
| `shredding` | One-shot | 3.5 s | Cleared, only after iOS confirms the delete | Idle | Full |
| `full-loop` | Loop | 3.0 s | Cleared after `shredding`; Home when the day's clears are used up | Full | Full |
| `celebrate` | One-shot | 1.6 s | Streak milestone; a suggestion, also fits a finished Pro purchase | Idle | Idle |
| `asleep-loop` | Loop | 4.0 s | Home after a missed day | Asleep | Asleep |
| `wake-up` | One-shot | 2.0 s | When the user comes back to a sleeping Bin Bunny | Asleep | Idle |
| `munch-carrot` | One-shot | 3.0 s | Inside `shred-munch-loop`. Spots a carrot in the bin, dives for it, four quick bites, tosses the leaves back in | Full | Idle |
| `shred-munch-loop` | Loop | 6.5 s | Cleared, only after iOS confirms the delete: `shredding` then `munch-carrot`, round and round | Idle | Idle |
| `rummaging-loop` | Loop | 3.6 s | Scan, in place of `sniffing-loop`. Head down in the bin, tail up, back feet kicking, clutter flung out; then a hop out, a flip and a head-first dive back in | Tail up | Tail up |
| `fetch-catch` | One-shot | 1.0 s | Play fetch, on every feed. A mini carrot flies up from the photo, Bin Bunny catches it in its mouth and eats it in two quick chomps | Idle | Idle |
| `sad-keep` | One-shot | 1.6 s | Play fetch, on every keep. After a keep: ears droop, worried brows, a small frown, a tear and a sigh, then it perks back up | Idle | Idle |
| `beg-carrots` | One-shot | 2.0 s | The haul's Carrot snack card: once when carrot photos turn up, again on a tap. Paws clasped, the eyes pop into carrots, three quick hops, a hopeful head tilt with a drool drop, then back to idle | Idle | Idle |
| `carrot-feast` | One-shot | 4.1 s | Cleared, only after iOS confirms the carrot snack. Three carrots drop into the bin; it grabs one at a time and eats each end to end, cheeks filling up, a gulp and a sigh; then it flops back in the bin belly up | Idle | Lounging |
| `lounging-loop` | Loop | 3.6 s | Cleared after `carrot-feast`. Lying back in the bin like a bathtub, one paw over the rim, round belly rising and falling, toes wiggling, one small burp | Lounging | Lounging |

## What chains cleanly

These joins were tested by rendering both frames and comparing them. Each pair is identical, pixel for pixel, before encoding:

- Every loop: its last frame leads straight into its first.
- `hello` → `idle-loop`
- `wake-up` → `idle-loop`
- `celebrate` → `idle-loop`
- `shredding` → `full-loop`
- `shredding` → `munch-carrot` → `shredding`, which is how `shred-munch-loop` is made
- `idle-loop` → `beg-carrots` → `idle-loop`
- `idle-loop` → `carrot-feast` → `lounging-loop`

Other changes have no clip of their own: Idle to Hungry, Idle to Sniffing, anything to Asleep, and `asleep-loop` into `wake-up`. Cross-fade those over about 150 ms.

The first frame of `idle-loop` and `shredding` is the same drawing as `mascot/bin-bunny-idle.svg`. The first frame of `full-loop` is the same as `mascot/bin-bunny-full.svg`.

## Files

| Folder | Format | Notes |
| --- | --- | --- |
| `mp4/` | 1080 × 1080, 30 fps, H.264, no sound | On a Cream background. 3.4 MB for all nine |
| `webp/` | 720 × 720 animated WebP, transparent | Loops repeat forever; one-shots play once. 8.0 MB for all nine |
| `source/` | Two Python files | The exact timings and easing for every clip. Use them as the reference for a code-driven version |

Ship one format, not both. MP4 is less than half the size. WebP sits on any background with no visible box.

The MP4 background decodes to RGB 254, 246, 232. Cream is 255, 246, 233. One level of difference is the limit of 8-bit video.

## Placing a clip

Every clip uses the same square canvas, so one view can swap between them without the mascot moving.

- The mascot's 200 × 200 box is 66.7% of the clip's width, 16.7% in from the left and 26.7% down from the top.
- To show the mascot at 176 pt, as on the Cleared screen, show the clip at 264 pt.
- The space around the mascot is there for scraps, sparkles and Zs. Let it overlap neighbouring layout rather than cropping it.

## Rules

- `shredding` and `shred-munch-loop` play only after iOS confirms the delete, never before.
- If the phone has Reduce Motion switched on, skip the one-shots and show the still pose for the state instead of a loop.
- A missed day shows `asleep-loop`. Nothing in the set scolds.
- Loops are for a visible, active screen. Pause them when the app is in the background.

## Shredding timeline

| Time (s) | What happens |
| --- | --- |
| 0.00 to 0.15 | Idle |
| 0.15 to 0.35 | Looks up, hungry face, ears perk |
| 0.30 to 1.15 | Five cards fall into the bin: receipt, screenshot, photo, receipt, screenshot |
| 0.35 to 0.60 | Bin Bunny dives into the bin; only the ear tips show |
| 1.05 to 2.12 | The bin rumbles and shredded strips fly out |
| 2.15 to 2.55 | Pops back up with the shredding face, with a small overshoot |
| 2.62 | Face changes to Full |
| 2.68 to 3.10 | Two sparkles |
| 3.10 to 3.50 | Still hold on the Full pose |

The numbers on the Cleared screen can fade in from about 2.6 s.

## Limits

- The clips were checked as still frames at each beat and with the join tests above. They were not watched in motion. Watch them on a phone before settling speeds and lengths.
- `shredding` always shows five cards, whatever the size of the pack.
- No sound. Add sounds in the app so they respect the silent switch.
- A code-driven version, the plan in the build handoff, can later tie the cards to the real pack and react to taps. These clips are the quick route and the reference for that version.

## Wiring it in Expo

- MP4: a video view from `expo-video` with controls hidden. Loop the loops; play one-shots once, then switch to the clip they end on.
- WebP: an image view from `expo-image`, which plays animated WebP.
- Check both against the current Expo docs before use, as with every API in the handoff.

## Re-rendering

`source/anim.py` holds `shredding`; `source/anims.py` holds the rest and imports the first. They draw each frame as SVG and need Python, `rsvg-convert` and `ffmpeg`. To change a speed or a length, edit the scene's numbers and render again.
