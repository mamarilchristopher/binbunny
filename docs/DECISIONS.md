# Decisions

Decisions made during the build, newest last. Dates are Manila time. The fixed product decisions live in `01-build-handoff.md`; this file records what the build itself settled.

## 2026-12-11

| # | Decision | Why |
| --- | --- | --- |
| 1 | iOS bundle identifier is `com.binbunny.app` | Chris chose it. It is permanent and never shown to users |
| 2 | Code lives in the private repo `mamarilchristopher/binbunny`. Each build thread works on a branch from `main` and opens one draft PR | Project rule |
| 3 | Expo SDK 58 (React Native 0.88.2, React 19.3, TypeScript 6.0), started from the `default@sdk-58` template | SDK 58 was the newest stable SDK. The app runs as a development build, so the lag in Expo Go for SDK 58 does not matter |
| 4 | Screens live in `src/app/` (Expo Router), not `app/` as the handoff layout shows. Everything else follows the handoff layout under `src/` | `src/app/` is the SDK 58 template's convention |
| 5 | Minimum iOS 18.0 through the built-in `ios.deploymentTarget` key in `app.json` | Fixed decision in the handoff. SDK 56 and later have this key built in, so `expo-build-properties` is not needed |
| 6 | iPhone only: `ios.supportsTablet` is false | iPhone first. iPad layouts are out of scope |
| 7 | Light appearance only (`userInterfaceStyle: light`) | The brand has no dark palette yet |
| 8 | `ios.config.usesNonExemptEncryption` is false | The app uses only the encryption built into iOS (HTTPS). This skips the export-compliance question on every build |
| 9 | `eas.json` uses `appVersionSource: remote`, and production builds auto-increment the build number | EAS keeps the build number, so it never needs a manual edit |
| 10 | The brand pack is kept unchanged in `brand/`. Expo images go to `assets/images/` under the template's names. `theme.ts` is copied unchanged to `src/theme/theme.ts` | Use the brand files as they are |
| 11 | The iOS icon is the brand 1024 PNG. The template's Icon Composer file was removed. The optional dark-mode icon is not wired yet | Keeps M0 small. Revisit with Apple's current icon guidance before the store build |
| 12 | Development dependencies: `eslint` and `eslint-config-expo`, installed by `npx expo lint` | Lint runs before TypeScript work is called done |
| 13 | Added `expo-dev-client` | Listed in the handoff's first commands; needed for a development build |
| 14 | Approved by Chris for M1 to M3: `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito`, `@shopify/flash-list`, `react-native-svg` | Brand fonts, the photo grid, and the mascot. `react-native-svg` is native, so it goes into the next cloud build |
| 15 | Swift module contract: add `listAssets(offset, limit)` (newest first) and `getSupportedLabels()`. The contract is then frozen | M1's grid needs a list of photos outside any pack. M2 must print Apple's label list on iOS 18 and iOS 26 |
| 16 | M1 to M3 are written ahead in a second draft PR that builds on the M0 PR, so one cloud build after M0 covers all of them | Saves cloud builds. The Swift code cannot be compiled until that build runs |

### M1 to M3, written ahead (2026-12-11)

| # | Decision | Why |
| --- | --- | --- |
| 17 | The Swift module lives in `modules/bin-bunny-photos`, made with `create-expo-module --local` (template 58.0.9). Swift 5 language mode, iOS 18.0 minimum, links Photos, Vision and SQLite | Expo autolinks local modules from `modules/`. Swift 5 mode keeps strict-concurrency checks as warnings while the code is still uncompiled |
| 18 | TypeScript loads the module with `requireOptionalNativeModule`. A build without it shows a "make a new development build" screen instead of crashing | New JavaScript can reach an old build through the dev server |
| 19 | Each photo counts in one pack only. When it matches several, the most specific pack wins: shopping, chat, receipts, tickets, codes, menus, documents, signs, blurry, then old screenshots | Pack counts add up to the report's total, and a photo never shows in two review grids |
| 20 | Safety rails and age filters are applied when packs are read, not when photos are scanned. `trashAssets` checks every rail again, in Swift, right before it deletes | A new favourite, album or keep takes effect at once, without a rescan |
| 21 | A photo that was never scanned and is not a screenshot is never deleted. A face-detection failure counts as a face | Without a face check the face rail cannot be met |
| 22 | "Edited" means `adjustmentsState == .userAdjusted` (iOS 18). Camera adjustments such as Photographic Styles do not count. The metadata pass logs both counts so this can be checked on a real library | `hasAdjustments` is also true for camera-applied styles, which would hide most recent photos on iPhone 16 and 17 |
| 23 | "In an album" means any album of the album type: made by the user, shared or synced. Smart albums such as Recents and Favourites do not count | The safer reading of the rail |
| 24 | Only photos in the user's own library are listed (`includeAssetSourceTypes = .typeUserLibrary`). Live Photos and bursts are never scanned or suggested | Shared and synced photos cannot be deleted by the app. Live Photos and bursts are out of scope for v1 |
| 25 | Photo size reads PhotoKit's `fileSize` key, guarded so a missing key returns 0. iOS 27 adds a public `dataSize`; switch to it once EAS builds with the iOS 27 SDK | No public API on iOS 18 to 26. Open risk: App Review could question the private key |
| 26 | The index file sits in Application Support and is excluded from iCloud and computer backups | Signals derived from photos stay on this phone |
| 27 | Recognition uses a thumbnail about 384 px on its long side, with network access off. Photos only in iCloud are skipped and counted as "not on the phone" | Handoff scan pipeline; no download of originals |
| 28 | Text recognition runs at the accurate level with language correction off, only on screenshots, utility images and text-like labels. Text becomes counts and flags in memory and is never stored or logged | Rule: no recognised text leaves the phone or is kept |
| 29 | The scan pauses in Low Power Mode, when the phone is hot, and when the app goes to the background. It resumes on its own when that ends | Handoff scan pipeline, step 6 |
| 30 | `trashAssets` has no pack argument, so a clear is recorded under each photo's current pack | Keeps the frozen contract |
| 31 | Tapping a photo in the review grid saves `keep` straight away, so a kept photo is never suggested again. "Select all" clears the keeps | Matches the `decisions` table in the handoff |
| 32 | Grid thumbnails use expo-image with `ph://` addresses and a memory-only cache. expo-image's loader may download an iCloud original to show it; that is Apple's own sync, and nothing is sent from the phone | Handoff: try expo-image first, add a native thumbnail view only if scrolling is not smooth |
| 33 | The mascot uses the brand pack's 512 px PNG poses with a small Reanimated sway. The per-part SVG animation waits for M4 | Keeps M3 small. `react-native-svg` is in this build so M4 needs no new native build for it |
| 34 | Only the six font files in use are bundled (per-weight imports) | Smaller app |
| 35 | `PHPhotoLibraryPreventAutomaticLimitedAccessAlert` is on. Limited access shows the explainer with Settings and a "Continue with the photos I picked" button | The app explains limited access itself |
| 36 | The Cleared screen leaves out the streak and daily-clears tiles | Those belong to M4 and M5 |
| 37 | Dev tools (logs, scan controls, label list, the M1 photo grid) show only in development builds | No Xcode debugger in this setup |

### Browser demo (2026-12-11)

| # | Decision | Why |
| --- | --- | --- |
| 38 | A browser demo of M0 to M3 runs on drawn sample photos (docs/DEMO.md). It lives in `.web.ts` files only, so the stand-in engine and the sample images never ship in the iPhone app | Chris asked to see a working prototype while the Apple Developer membership waits for approval. Expo Go for SDK 58 is not in the App Store yet |
| 39 | The demo's stand-in engine has the same functions and events as the Swift module. The scan is a timer and deleting only hides photos on the page | The screens run unchanged, so the demo shows the real app flow |
| 40 | The sample photos are drawn by a script from shapes and invented text. None comes from a real photo library | No real photos anywhere, and nothing to license |
| 41 | The demo draws look-alikes of the iOS photo-access prompt, delete confirmation, share sheet and Settings, each with a note that iOS shows the real one | The page runs in a frame that blocks alert() and confirm(), and the notes make clear where iOS takes over in the app |
| 42 | Web output is a single page (`web.output: single`) and async routes are off | The demo is one static page with relative paths. Async routes were web-only, so the iPhone build is unchanged |
| 43 | New `+not-found` screen that sends any unknown address to the start screen | The demo opens at the hosting page's own address. On the phone it also catches unknown `binbunny://` links |
| 44 | The Welcome and Cleared screens scroll | On short screens, or with larger iOS text sizes, their content ran under the buttons |


### Animations (2026-12-11)

| # | Decision | Why |
| --- | --- | --- |
| 45 | The mascot plays the brand's animated clips: transparent animated WebP, 720 px, from `brand/animations`. They play in expo-image, which the app already has, so no Lottie or video package was added. This replaces the small Reanimated sway from decision 33 | Chris supplied the clips and asked for them where they fit. WebP sits on any background with no visible box |
| 46 | The clips decode with libwebp (`useAppleWebpCodec={false}`) instead of Apple's WebP decoder | expo-image's docs say Apple's decoder may blend animated images wrongly or play them at the wrong frame rate. To be checked on the phone |
| 47 | Where each clip plays: Welcome plays `hello` once, then `idle-loop`. Scan plays `sniffing-loop`, then `hungry-loop` when the scan is done. Cleared plays `shredding` once, then `full-loop`. Photo access and the "make a new build" screen play `asleep-loop`. The small mascot beside speech bubbles plays the loop for its state | Matches the table in `brand/animations/ANIMATIONS.md` for the screens that exist in M0 to M3 |
| 48 | `shredding` plays only on the Cleared screen, which opens after iOS confirms the delete. The count and size fade in at 2.6 s, when the clip's face changes to Full | Brand rule for the clip, and its timeline |
| 49 | With Reduce Motion on, the mascot shows the still 512 px pose for its state and skips the one-shots. Cleared then shows its old static scraps. Loops stop when their screen is not in front or the app is in the background | Brand rules for the clips. Saves work while nothing is watching |
| 50 | The clip view is 1.5 times the mascot's size and set back by a quarter of it on the left and 0.4 of it on top, so the mascot lands in the same spot as the still pose. The extra space may overlap nearby layout | Every clip shares one canvas, with the mascot's box at 66.7% of its width, 1/6 in and 4/15 down |
| 51 | `celebrate` and `wake-up` are stored in `assets/mascot/anim` but not used yet. The MP4 copies and the showreel are not in the repo | Streaks and missed days come in M4. One format ships, and only clips the code loads are bundled into the app |

### Word search, pulled into v1 (2026-12-11)

| # | Decision | Why |
| --- | --- | --- |
| 52 | Word search moves from v2 into v1. The Report screen gets a "Search by word" field and the top word chips; a Search screen lists every word with its count. The words are the "words to search to clear out photo albums" list from the Threads post, plus today's date ("December 11") for photos taken on this day in earlier years | Chris asked for it: the post is what the app is built on, and searching words is its main draw |
| 53 | Two functions join the Swift contract: `getSearchCounts(queries)` and `getSearchAssets(query, offset, limit)`. A query is labels with a minimum confidence, flags, `onThisDay` and `minAgeDays`. The word list and what each word searches live in `src/features/search/words.ts` | Tuning a word's labels needs no new build. No EAS build has run yet, so the addition costs no extra build. Chris approved on 2026-12-11; the contract is frozen again |
| 54 | The scan saves each photo's top 12 classifier labels in `label_hits` and fixed word flags in `flag_hits`. Text flags (`TextFlags` in `Search.swift`) store the word's id only, never the text. Text is still read only on screenshots, utility images and text-like labels, so text words mostly find screenshots and paper. `scanVersion` is now 2 | Handoff: keyword flags, never the recognised text. Reading text on every photo would slow the scan |
| 55 | Search results pass the same safety rails as packs and leave out the last 7 days. Nothing starts selected: you tap photos or Select all. Leaving a photo out saves no keep, so it can show up again | A word can find photos people want to keep, such as pets or food. Packs start selected because each one must pass the 95% precision gate first |
| 56 | Typing matches a word's name or other meanings (dog finds Pet), and also any classifier label by name on that phone (bicycle). Typed text is never matched against recognised text | No second model is needed for this, and no text is stored to search |
| 57 | Several words have no classifier label of their own (label, price tag, menu, tarmac, runway, pet, town, venue, QR code). They use text flags or nearby labels instead, such as Tarmac = airport and airplane | The published label list (1,303 labels, first classifier version) has no such names. Check the real list on each iOS version in Dev tools |
| 58 | The browser demo gets 31 more drawn photos in no pack (`other-NN`). The drawing script tags every sample with the labels and flags the phone's scan would plausibly give it, and every ninth sample is dated today in an earlier year. The 90 earlier images are unchanged. No real app's name or look is drawn | Shows word search in the demo without real photos |
| 59 | Not built: on iOS 27, Apple's photo picker can open already searching a word (`PHPickerSearchText`), using Photos' own search. It would cover any word and dates, but the person picks each photo in Apple's picker, and it needs one more contract function and iOS 27 | A possible way to search any word without a second model. Left for Chris to decide |

### Snacks, skipping and sharing (2026-12-11)

| # | Decision | Why |
| --- | --- | --- |
| 60 | The app calls a pack a "snack" in everything people read: "Snacks so far", "Five biggest snacks", "Next snack", "Skip this snack". Code, routes, the Swift contract and the handoff docs keep the word pack | Chris picked Snack: "pack" sounded generic, not Bin Bunny. Renaming code and contract names would cost a build and churn for no one who reads the app |
| 61 | Skip a snack from its review grid ("Skip this snack") or from the Cleared screen's "Up next" card. A skipped snack goes to the back of the queue for this session only; it is not saved and it changes nothing in the library | Chris asked for a skip on the Cleared screen. Nothing about a skip needs to outlive the session |
| 62 | The Cleared screen no longer shares. It shows the shred, the numbers, an "Up next" snack with Skip, "Next snack" and "Done for now". After a word clear it keeps "Search another word" | Chris: numbers for one snack are not worth sharing |
| 63 | Sharing lives on the report, with a "Munched so far" card. The text tells the biggest story it has: since install ("my photo library went from 50,000 to 20,000 photos"), then this session ("I just fed Bin Bunny 120 junk photos"), then what the scan found. Numbers only, never a photo | Chris: people care about a session or since-install total, like 50k down to 20k |
| 64 | One function joins the Swift contract: `getStats()`. It returns the library size at the first full-access metadata pass (saved once in `meta`), the library size now, and the photos and bytes in the `clears` table. Uncompiled | Needed for since-install numbers. Chris approved on 2026-12-11; the contract is frozen again |
| 65 | Not built: a live ranking of trash shredded (global, national, city) | Chris's idea for later. It needs a server, accounts and counts leaving the phone, so it waits for a decision on what may leave the phone, after M5 at the earliest |
| 66 | What Bin Bunny does to junk is "munched" in everything people read: "12 munched", "Munched so far", "It munches." The `shredding` clip, its file names and the code's state name stay as they are | Chris felt snack and shred did not connect, and picked Snack + munched. Munching fits the hungry, Feed and full poses the app already uses |
| 67 | Cleared plays a new loop, `shred-munch-loop` (6.5 s): the shred, then Bin Bunny finds a carrot in the bin, munches it and tosses the leaves back, then the shred again. It replaces `shredding` once, then `full-loop`. Drawn by the brand's own animation script (`munch-carrot` in `anims.py`), with the bites 1.5 times faster than first drawn. The joins match pixel for pixel | Chris's idea, to tie munching to the shred. He approved it from a preview and picked 1.5x. One looping file restarts reliably on the phone and in the browser demo, where chaining one-shot files may not |
| 68 | The carrot's leaves are Ink | The brand palette has no green |
| 69 | Bin Bunny "rummages" through photos instead of "sniffing": "Rummaging through your photos", "Done rummaging", "Still rummaging", "Watch me rummage". The report is "Your junk haul", found things are "dug up", and the clean buttons say "Start munching" and "Keep munching". Junk, Feed, Keep, snack, munched, hungry, full, dozing and "the bin" (Recently Deleted) stay. Lines about iOS, deleting and safety stay plain. The `sniffing` clip and state names stay | Chris found sniffing too doglike (a competitor, Mop It, uses a pug that sniffs out photos) and approved this list with Rummaging on 2026-12-11. Rummaging fits a bunny that lives in a bin |
| 70 | The app says "clutter" instead of "junk": "Your clutter haul", "photos look like clutter", "It rummages through your photos for clutter", and "photos of clutter" in the share text. Code names such as `junkCount` stay | Chris found "junk" a loaded word and chose "clutter" on 2026-12-11. It replaces the junk-food reading noted in decision 69 |
| 71 | Scan plays a new loop, `rummaging-loop` (3.6 s), in place of `sniffing-loop`: head down in the bin, fluffy tail up, back feet kicking, clutter flung out over the rim, then a hop out of the bin, a flip at the top and a head-first dive back in. Its Reduce Motion still is the tail-up pose. The mascot state is renamed `rummaging` | The app says "rummaging" now (decision 69). Chris sent the pose, asked for the hop and the flying clutter, and approved it from a preview on 2026-12-11 |
| 72 | Snacks can be opened and picked straight from the Scan list and the haul. Tap a snack to open its review grid. Tick snacks, or tap "Select all", then "Munch N picked snacks": two or more open together in one review grid ("Your picks"), grouped by snack, all selected, with one Feed and one iOS confirmation. One pick opens its own grid. A photo in two picked snacks shows once. Picks live in the session only and leave once cleared. The haul gets a back button (to Scan when nothing is behind it), and Scan shows one when opened from the haul | Chris asked on 2026-12-11 to open and select snacks from the Scan list, and for Select all and a back button on the haul because some people want to move fast. Chris chose one grid for all picks over one snack at a time (card). It still keeps the review grid and the iOS confirmation before anything goes to Recently Deleted, and the same safety rails apply in Swift |
| 73 | If a play-fetch mode is built (one photo at a time: swipe left to feed, right to keep), each left swipe counts as that photo's review. Fed photos are queued, and one iOS confirmation at the end of the round sends them all to Recently Deleted, with no separate review grid in this mode. Nothing is deleted before that confirmation. The mode itself is not approved yet | Chris asked for left swipes to be instant deletes, since each photo is checked one by one. iOS shows its own confirmation alert for every delete request (Apple, "Requesting Changes to the Photo Library"), so a delete per swipe would mean an alert per swipe. Chris agreed on 2026-12-11 that one confirmation per round is the best middle ground. This narrows "after the review grid" for this mode only |
| 74 | Typed search understands more: plurals (birds, beaches, puppies, children), a short list of close words (ocean or sea finds beach, sea, ocean and shore; kids finds child and baby; sunset finds sunset_sunrise), and suggestions while typing from the phone's own label list (typing "bir" offers Bird). Close words are only used when this phone's label list has them. In the browser demo, an unknown word says the demo only knows its sample photos | Chris expected "beach" and "birds" to work like Photos search (2026-12-11). They failed in the demo because the demo knows only its 90 sample photos' labels; on the phone they match Apple's label list. No Swift change |
