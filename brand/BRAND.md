# Bin Bunny brand pack

Version 1.0, 11 December 2026. Logo direction A, "Peek". `brand-sheet.png` shows everything on one page.

## The idea

Bin Bunny is a hyperactive rabbit that lives in the bin and cannot leave junk alone. The mark is a cream rabbit peeking over the rim of a blue bin. **The bent right ear is the signature shape.** Keep it in every drawing of the character.

## Name

- Write it **Bin Bunny**: two words, both capitalised. In running copy it is never "BinBunny", "Binbunny" or "BIN BUNNY".
- Handles, the bundle identifier and the repo use `binbunny`.
- The character and the app share the name. The character is "it".

## Files

### Logo (`logo/`)

| File | Use |
| --- | --- |
| `bin-bunny-mark.svg` | The mascot mark in full colour. Default choice. Also the base for animation |
| `bin-bunny-lockup-horizontal.svg` | Mark plus wordmark. Primary logo for headers, the waitlist page and store art |
| `bin-bunny-lockup-stacked.svg` | Mark above wordmark, for square spaces |
| `bin-bunny-lockup-badge.svg` | App-icon tile plus wordmark, for busy backgrounds and "get the app" rows |
| `bin-bunny-wordmark.svg` | Wordmark alone, Ink |
| `bin-bunny-mark-one-colour-ink.svg` | Single colour, transparent background. For stamps, receipts, one-colour print |
| `bin-bunny-mark-one-colour-white.svg` | The same, white, for dark or coloured backgrounds |
| `*-on-dark.svg`, `bin-bunny-wordmark-cream.svg` | Versions with a Cream wordmark for Ink backgrounds |
| `png/` | The same artwork as transparent PNGs: mark at 1024, 512 and 256; everything else at 1024 or 1600 wide |

The full-colour mark also works directly on Ink. On any other strong colour, use a one-colour mark or the badge lockup.

### App icon (`app-icon/`)

| File | Use |
| --- | --- |
| `bin-bunny-app-icon.svg` | Source. Square, no rounded corners; iOS rounds them |
| `bin-bunny-app-icon-1024.png` | App Store size, no transparency |
| `bin-bunny-app-icon-512.png`, `-180`, `-120`, `-60` | Convenience sizes for mock-ups and web |
| `bin-bunny-app-icon-dark-transparent-1024.png` | Optional. The mark on a transparent background, for a dark-mode icon variant. Check Apple's and Expo's current icon docs before wiring it in |

The icon background is Icon orange `#FF8A2B`. That colour is used nowhere else.

### Ready for Expo (`expo-assets/`)

| File | What it is |
| --- | --- |
| `icon.png` | 1024 app icon |
| `splash-icon.png` | Mark on transparent, for the splash screen. Set the splash background to Cream `#FFF6E9` |
| `adaptive-icon.png` | Android foreground with the mark inside the safe zone. Set its background colour to `#FF8A2B`. Not needed for the iPhone build |
| `favicon.png` | 48 px, for a web build |

Copy these over the placeholder images the Expo template creates and keep the template's file names if they differ. The names follow the template as I know it; confirm against the project `create-expo-app` generates.

### Mascot states (`mascot/`)

Six key poses, each an SVG on a 200 × 200 grid, with 512 px PNGs in `mascot/png/`.

| State | File | When it shows |
| --- | --- | --- |
| Idle | `bin-bunny-idle.svg` | Home, at rest. Same drawing as the mark |
| Sniffing | `bin-bunny-sniffing.svg` | Scanning the library |
| Hungry | `bin-bunny-hungry.svg` | Packs are waiting; notification nudge |
| Shredding | `bin-bunny-shredding.svg` | Right after iOS confirms a delete, never before |
| Full | `bin-bunny-full.svg` | Pack cleared; daily clears used up |
| Asleep | `bin-bunny-asleep.svg` | Streak broken or nothing to do. It dozes; it does not scold |

Every state keeps the same bin, paws and ear shapes, so the app can swap faces or animate between poses. Each file has three groups to animate: `head` (ears, head and face), `bin` (bin, rim and paws) and `extras` (scraps, sparkles or Zs, when the state has them). Ear wiggle, the dive and flying scraps are code animation on top of these poses.

### Tokens (`tokens/`)

- `theme.ts`: colours, font names, sizes, radii and spacing for the app. Drop it into the repo.
- `tokens.json`: the same values for any other tool.

## Colour

| Name | Hex | Use |
| --- | --- | --- |
| Cream | `#FFF6E9` | App background |
| Paper | `#FFFFFF` | Cards |
| Ink | `#1B1F3B` | Text, borders, outlines |
| Carrot | `#FF7A1A` | Primary buttons and pack icons |
| Icon orange | `#FF8A2B` | App icon background only |
| Bin blue | `#2457E6` | Selection, links, the chosen plan |
| Bin blue light | `#4B78FF` | The bin's rim, small accents |
| Blush | `#FFB27A` | Chips, big numbers on Ink, ears and cheeks |
| Sky tint | `#E4ECFF` | Info banners |
| Sand line | `#E9DCC8` | Quiet borders |
| Deep slate | `#3A405C` | Body text on Cream |
| Slate | `#5B6178` | Secondary text |

### Text contrast

Computed with the WCAG formula. Body text needs 4.5 or more.

| Text on background | Ratio | Verdict |
| --- | --- | --- |
| Ink on Cream | 15.0 | Pass |
| Deep slate on Cream | 9.5 | Pass |
| Slate on Cream | 5.7 | Pass |
| Slate on Paper | 6.1 | Pass |
| **Ink on Carrot** | 6.2 | Pass. This is the button pairing |
| **White on Carrot** | 2.6 | **Fail. Never put white text on Carrot** |
| Cream on Ink | 15.0 | Pass |
| Blush on Ink | 9.1 | Pass |
| Bin blue on Cream | 5.5 | Pass |
| White on Bin blue | 5.9 | Pass |

## Type

- **Fredoka** 700 for headings and numbers, 26 to 40 pt. Fredoka 600 for buttons, 17 to 19 pt.
- **Nunito** 400 to 800 for everything else, 13 to 17 pt.
- Both are on Google Fonts. In the app, load them with `expo-font` and the `@expo-google-fonts/fredoka` and `@expo-google-fonts/nunito` packages. Confirm the package and export names when you install.
- **The wordmark is artwork, not typed text.** Its letters are Poppins Medium outlines with rounded corners, saved as paths. Use the files. The pack contains no font files.

## Shape

- Screen padding 24. Corner radius 18 on buttons and cards, 14 on small rows, 12 on photo tiles.
- Interactive cards and buttons carry a 2 pt Ink border.
- Primary button: Carrot fill, Ink text, 56 pt tall. Secondary: clear fill, Ink border, 48 pt tall.
- Touch targets are at least 44 pt.
- Illustration style: flat colour, Ink outline about 2.5% of the drawing's width, round joins, no gradients or shadows.

## Using the logo

- **Clear space:** keep a quarter of the mark's width free on every side.
- **Smallest sizes:** mark 24 px; horizontal lockup 120 px wide; app icon as the platform sets it.
- **Backgrounds:** full colour on Cream, Paper or Ink. One-colour white on Bin blue, Carrot or photos. Badge lockup when unsure.

Do not:

- Recolour the mark, swap the bin colour or change the outline weight
- Straighten or remove the bent ear
- Stretch, rotate, add shadows, glows or gradients
- Retype the wordmark in another font
- Put the Cream wordmark on a light background, or the Ink wordmark on a dark one
- Draw the rabbit outside the bin in a logo. Out-of-bin poses belong to in-app animation

## Voice

- Short, specific and playful. Bin Bunny talks about clutter, never about personal photos.
- Always a number: "I found 86 menu photos. Three minutes?"
- No scolding. A missed day reads: "I dozed off. Three packs are waiting."
- No claims about speeding up or boosting the phone, battery or memory.
- Words the product uses: **pack** (a batch of one kind of clutter), **clear** (delete a pack), **feed** (the button that sends a pack to the bin), **the bin** (Recently Deleted, where photos wait about 30 days).

## Status and cautions

- **No trademark search has been done for BIN BUNNY.** Do it before spending on launch art. It is an open item in the build handoff.
- The artwork was drawn by Claude in chat. How AI-assisted artwork can be protected differs by country; raise it with whoever handles the trademark filing.
- Poppins, Fredoka and Nunito are published on Google Fonts under open licences. Confirm the licence on each font's page before shipping.
- Four other logo directions were explored (Ears only, Soft, Monogram, Dive). They stay on the design canvas for reference and are not part of this pack.
