# Bin Bunny screens

The live, clickable version is the design canvas: https://claude.ai/artifact/8M5CmirRD8Rc1njsVFTfbG

The `screens/` folder holds the source of each artboard so the build has the exact sizes, colours and copy without opening the canvas.

## Files in `screens/`

| File | Screen | Size |
| --- | --- | --- |
| `Main.dc.html` | Brand board | 1280 × 800 |
| `Onboarding.dc.html` | 1 Welcome | 390 × 844 |
| `Report.dc.html` | 2 Junk report | 390 × 844 |
| `Home.dc.html` | 3 Home | 390 × 844 |
| `Review.dc.html` | 4 Review a pack | 390 × 844 |
| `Cleared.dc.html` | 5 Cleared | 390 × 844 |
| `Paywall.dc.html` | 6 Pro | 390 × 844 |

## How to read a `.dc.html` file

- It is HTML with inline styles. Every size, colour, radius and font is written on the element it applies to.
- Sizes are CSS pixels on a 390 × 844 frame. Treat them as iOS points.
- An `<a href="Home.dc.html">` is a prototype link: that control leads to that screen.
- `<sc-for>` repeats a row over a list defined in the script block at the bottom of the file. `{{name}}` pulls a value from that script.
- The files do not open on their own in a browser. They need the canvas to render. To get pictures, export from the canvas.
- Numbers on the screens are sample data. Prices are the test prices from the plan.

## What each screen must have

| Screen | Purpose | Must have |
| --- | --- | --- |
| 1 Welcome | Introduce Bin Bunny and its three promises | Stays on the phone; you confirm every delete; 30 days to undo. One button. A note to choose Full Access |
| Photo access | iOS dialog | If access is limited or denied, an explainer with a button to Settings |
| Scan | Show the library being searched | Live counters; the first pack within a minute; safe to leave and return |
| 2 Junk report | The first payoff | Total junk count, five biggest packs, Start cleaning, Share my numbers |
| 3 Home | The daily loop | Bin Bunny with a line, streak chip, today's three packs, clears left, every other pack visible, a Pro button |
| 4 Review a pack | Decide what goes | Count, size and age; safety-rail banner; three-column grid, all selected; tap to keep; Feed button |
| iOS confirmation | System dialog | Nothing to design |
| 5 Cleared | The reward | Shred animation, numbers, streak, how to empty Recently Deleted, next pack |
| 6 Pro | The upgrade | Headline, three benefits, yearly and lifetime, a stay-free line, Restore, Terms, Privacy |
| Settings | Not drawn yet | Notification time, age filters, never-suggest list, privacy, restore purchase |

Photo access, Scan and Settings have no artboard yet. Build them from the rows above and the tokens in `brand/tokens/theme.ts`.

## Which mascot state goes where

| Screen | State |
| --- | --- |
| Welcome, Home at rest | Idle |
| Scan | Sniffing |
| Home with packs waiting, notifications | Hungry |
| Cleared, during the animation | Shredding |
| Cleared, after the animation; daily clears used up | Full |
| Home after a missed day | Asleep |
