# Build handoff: Bin Bunny v1 for iPhone

> Copy of the Build handoff tab of the live doc, saved 11 December 2026. Live version: https://claude.ai/artifact/2vWx7FKFpSkrGbEcYVCiRp

2026-12-11 · Chris

This file briefs the build threads. The initial build is done when a real iPhone can scan a photo library, show pack counts and clear one pack into Recently Deleted. The plan tab holds the reasoning; this tab holds what to build and how.

## What to build, in order

| Milestone | Outcome | Done when |
| --- | --- | --- |
| M0 Setup | Accounts, repo and a blank app running on an iPhone | The development build opens on an iPhone and shows a text change made on the PC within seconds |
| M1 Photo engine | Permission, library listing, thumbnails | The app shows the photo count and a smooth grid of the newest 500 photos |
| M2 Recognition | Signals per photo, pack counts | A scan of a real library finishes, and each pack shows a count and sample photos |
| M3 Clear a pack | Review grid, safety rails, delete flow | One pack is cleared into Recently Deleted on iOS 18 and on iOS 26 or later |
| Gate | Spike results recorded | 8 or more packs reach 95% precision; first result in under 60 seconds; full-scan time measured |
| M4 Daily loop | Home, Bin Bunny states, streak, notification, junk report | A tester can run three days of missions without help |
| M5 Money | Three free clears a day, Pro purchase | A sandbox purchase unlocks unlimited clears and restores on reinstall |
| M6 Beta | TestFlight build, store listing, privacy label | Waitlist testers install from TestFlight |

The initial build is M0 to M3. M4 to M6 start only after the gate passes.

## Fixed decisions

These are settled. A build thread should not reopen them without a new fact.

| Topic | Decision |
| --- | --- |
| Product | Bin Bunny, a photo cleanup app that clears junk in keyword batches called packs |
| Platform | iPhone first. Android comes later and is not part of this build |
| Minimum iOS | iOS 18. The test phones cannot run iOS 17, and the newer Vision API needs 18 |
| Market | Worldwide, in English, tuned for the US |
| Framework | React Native with Expo, in TypeScript, plus one local Swift module for photos and recognition |
| Recognition | Apple Vision on the phone. No bundled model in the initial build |
| Privacy | No photo, thumbnail, text or vector leaves the phone. No account |
| Deleting | Review grid, then the iOS confirmation. Photos go to Recently Deleted only |
| Safety rails | Skip faces, favourites, album photos, edited photos and anything marked keep |
| Free and Pro | Free clears three packs a day. Pro is unlimited. Every pack and count is visible to all |
| Name | Bin Bunny, pending a trademark search |

## Working setup: no Mac

The app is written on a Windows PC, compiled on Expo's cloud Macs and tested on real iPhones. There is no Mac and no usable simulator for recognition.

| Fact | What it means for the build |
| --- | --- |
| Test phones are iPhone 16 Pro Max and 17 Pro Max | Keep one iPhone 16 Pro Max on iOS 18 and never update it. It is the only minimum-version test device |
| All test phones are the largest size | Layouts must flex. Check a small-screen layout on an Expo cloud simulator if access is available |
| TypeScript changes reach the phone in seconds | Do everything possible in TypeScript |
| Swift or config changes need a new cloud build | Design the Swift module API first, then batch native changes into few builds |
| Expo's free plan allows up to 15 iOS builds a month, in a low-priority queue ([Expo pricing](https://expo.dev/pricing)) | Budget builds. The Starter plan, listed at US$19 a month, is worth it during M1 to M3 |
| No Xcode debugger | Swift code logs through events to the JavaScript side, with a debug screen in the app |
| Apple's classifier and aesthetics requests do not run in the iOS Simulator ([Apple forum](https://developer.apple.com/forums/thread/757286)) | Recognition is tested only on real iPhones |
| Installing a build on an iPhone needs a paid Apple Developer membership ([Expo](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid)) | Enrollment is the first task and can take days |

### Setup checklist

- [ ] Enroll in the Apple Developer Program, about US$99 a year. Start today
- [ ] Create an Expo account
- [ ] Install Node LTS, Git and an editor on the PC
- [ ] Pick the bundle identifier, in reverse-domain form. It is permanent
- [ ] Register each test iPhone with `eas device:create` ([Expo guide](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/))
- [ ] After the first install, turn on Developer Mode on each iPhone ([Expo guide](https://docs.expo.dev/guides/ios-developer-mode/))
- [ ] Prepare test libraries: one phone with a large, real, messy library; one with a small seeded set of known junk
- [ ] Back up anything that matters before testing deletes
- [ ] Run a trademark search for BIN BUNNY before design assets are finalised

### First commands

Run these in PowerShell on the PC. Check each against the current Expo docs first; versions are left unpinned on purpose.

```
npm install -g eas-cli
npx create-expo-app@latest binbunny
cd binbunny
npx expo install expo-dev-client
eas login
eas build:configure
eas device:create
eas build --platform ios --profile development
npx expo start --dev-client
```

The Swift module is added later with `npx create-expo-module@latest --local` ([Expo modules guide](https://docs.expo.dev/modules/get-started/)).

## Architecture

TypeScript owns the screens and the daily loop. One Swift module owns everything that touches a photo: listing, recognition, the index and deleting.

### Repository layout

```
binbunny/
  app/                        screens (Expo Router)
  src/components/             BinBunny, PackCard, PhotoGrid, buttons
  src/features/               scan, packs, review, missions, paywall
  src/theme/                  colours, type, spacing
  modules/bin-bunny-photos/   Swift module: library, scan, index, trash
  assets/                     icon, fonts, mascot
  docs/                       this handoff, the plan, DECISIONS.md, BUILDLOG.md
```

### Swift module contract

Agree this contract before writing Swift, because every change to it costs a cloud build.

```ts
type Access = 'notDetermined' | 'denied' | 'restricted' | 'limited' | 'full';

getAccess(): Access
requestAccess(): Promise<Access>
getLibrarySummary(): Promise<{ photos: number; screenshots: number }>

startScan(): void              // resumes where it stopped
pauseScan(): void
getScanState(): { scanned: number; total: number; running: boolean }

getPacks(): Promise<Pack[]>    // { id, count, bytes, sampleIds }
getPackAssets(packId: string, offset: number, limit: number): Promise<Asset[]>
                               // { id, createdAt, width, height, bytes }
setDecision(assetId: string, decision: 'keep' | 'never' | null): Promise<void>
trashAssets(assetIds: string[]): Promise<{
  status: 'deleted' | 'cancelled' | 'timeout' | 'failed';
  count: number;
}>

// events
onScanProgress  { scanned, total }
onPacksChanged  {}
onLog           { level, message }
```

For grid thumbnails, try the Expo image component with the photo-library address of each asset first. If scrolling is not smooth, add a native thumbnail view to the module.

### Index

The index is a SQLite file inside the Swift module. TypeScript never opens it.

| Table | Holds |
| --- | --- |
| assets | Library id, date, pixel and byte size, scan version; flags for screenshot, favourite, in an album, edited |
| signals | Top labels with confidence, utility flag, aesthetics score, face flag, barcode flag, keyword flags |
| pack_hits | Asset id, pack id, score |
| decisions | Asset id, keep or never, date |
| clears | Pack id, count, bytes, date |

Store keyword flags, never the recognised text itself.

### Scan pipeline

1. Fetch image assets, newest first. Screenshots are counted from metadata alone, so the first pack appears at once.
2. For each unscanned asset, load a thumbnail about 384 px on the long side, with network access off.
3. Run Vision on the thumbnail: labels, aesthetics, faces, barcodes.
4. Run text recognition only on screenshots, utility images and document-like labels.
5. Score each pack from the signals and write results in batches.
6. Emit progress. Pause in Low Power Mode or when the phone runs hot. Resume from the last asset.
7. After the first scan, process only new or changed assets, using the library's change notifications.

| Signal | Vision request, iOS 18 Swift API |
| --- | --- |
| Labels such as receipt, document, sign | ClassifyImageRequest |
| Utility flag and overall quality score | CalculateImageAestheticsScoresRequest ([Apple](https://developer.apple.com/documentation/vision/vnimageaestheticsscoresobservation/isutility)) |
| Text | RecognizeTextRequest |
| Barcodes and QR codes | DetectBarcodesRequest |
| Faces | DetectFaceRectanglesRequest |

The utility flag marks photos that are fine technically but not memorable, which is close to this app's definition of junk. Confirm each request name and its availability in Apple's docs before coding.

### Delete flow

1. TypeScript sends the selected ids to `trashAssets`.
2. Swift asks PhotoKit to delete those assets in one change request.
3. iOS shows its own confirmation dialog.
4. On Delete: mark the rows cleared, record the clear, return `deleted`. Only then does the shred animation play.
5. On Don't Allow: return `cancelled`. Nothing changes and the selection stays.
6. If iOS gives no answer within 20 seconds: return `timeout` and show a plain retry message. This covers a reported iOS defect.
7. No other code deletes. The app cannot empty Recently Deleted; it tells the user how.

### Libraries to evaluate

These are candidates. Confirm each supports the current Expo SDK before adding it.

| Need | Candidate |
| --- | --- |
| Navigation | Expo Router |
| Long photo grids | FlashList |
| Gestures and animation | Reanimated with Gesture Handler |
| Daily notification | expo-notifications, scheduled on the device |
| Fonts | Fredoka and Nunito through Expo Google Fonts |
| Mascot | One SVG animated with Reanimated first; Rive later if needed |
| Purchases, in M5 | RevenueCat |

## Packs for v1

A pack is a rule over the stored signals. The rules below are starting points; the spike tunes thresholds and drops any pack that cannot reach 95% precision.

| Pack | Starting rule | Default age filter | Confidence |
| --- | --- | --- | --- |
| Old screenshots | iOS screenshot flag | Older than 30 days | High; no recognition needed |
| Shopping and order screenshots | Screenshot, plus keywords such as order, cart, checkout, shipped, delivered, tracking | Older than 30 days | Medium |
| Chat and comment screenshots | Screenshot with dense text in short rows | Older than 30 days | Experimental |
| Receipts | Label receipt, or utility flag plus total, subtotal or tax beside a currency amount | Older than 6 months | Medium |
| Tickets and passes | Label ticket, or keywords such as boarding, gate, seat, admit | Older than 6 months | Medium |
| QR codes and barcodes | A detected code that fills much of a utility image | Older than 30 days | High |
| Signs | Labels sign or street_sign; not a screenshot | None | Medium |
| Documents, notes and whiteboards | Labels document, printed_page, handwriting or whiteboard, with the utility flag | Older than 6 months | Medium |
| Menus and price tags | Text with several price patterns in a list; no label exists for these | None | Experimental |
| Blurry and accidental shots | Very low aesthetics score, or a nearly black frame | None | Medium |

The label names come from a published list for an older classifier version. Print the supported labels on iOS 18 and iOS 26 during M2 and adjust.

### Safety rails

A photo is never suggested in any pack when one of these is true:

- A face is detected, unless the photo is a screenshot
- It is a favourite
- It sits in an album the user made
- It has been edited
- The user marked it keep or never suggest
- It is a video, a Live Photo or part of a burst. These are out of scope for v1

### Measuring precision

1. For each pack, open 200 suggested photos, or all of them if fewer.
2. Count the photos that clearly belong.
3. Precision is that count divided by the number checked.
4. Repeat on at least five different real libraries.
5. A pack ships when the lowest of those results is 95% or more.

Record the results in `docs/BUILDLOG.md` with the date and iOS version.

## Screens and design system

The look is set on the design canvas, [Bin Bunny: logo and app screens](https://claude.ai/artifact/8M5CmirRD8Rc1njsVFTfbG). It holds the brand board and six iPhone screens, linked as a clickable flow.

### Colour

| Name | Hex | Use |
| --- | --- | --- |
| Cream | #FFF6E9 | App background |
| Paper | #FFFFFF | Cards |
| Ink | #1B1F3B | Text, borders, outlines |
| Carrot | #FF7A1A | Primary buttons and pack icons, with Ink text on top, never white |
| Icon orange | #FF8A2B | App icon background only |
| Bin blue | #2457E6 | Selection, links, the chosen plan |
| Bin blue light | #4B78FF | The bin's rim, small accents |
| Blush | #FFB27A | Chips, big numbers on Ink, the mascot's ears and cheeks |
| Sky tint | #E4ECFF | Info banners |
| Sand line | #E9DCC8 | Quiet borders |
| Deep slate | #3A405C | Body text on Cream |
| Slate | #5B6178 | Secondary text |

### Type and shape

- Headings and numbers: Fredoka 700, 26 to 40 pt
- Buttons: Fredoka 600, 17 to 19 pt
- Everything else: Nunito 400 to 800, 13 to 17 pt
- Screen padding 24; corner radius 18 on buttons and cards, 14 on small rows, 12 on photo tiles
- Interactive cards and buttons carry a 2 pt Ink border
- Primary button: Carrot fill, Ink text, 56 pt tall. Secondary: clear fill, Ink border, 48 pt tall
- Touch targets are at least 44 pt

### Screens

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

The numbers on the canvas are sample data. The prices are the test prices from the plan.

### Bin Bunny

- A cream rabbit peeking out of a blue bin, with one bent ear. The bent ear is the signature shape.
- Six states for v1: idle, sniffing, hungry, shredding, full, asleep.
- Build it as one SVG animated in code: ear wiggle when idle, a dive into the bin when shredding, paper scraps after a clear.
- The shred animation plays only after iOS confirms the delete.

### Voice

- Short, specific and playful. Bin Bunny talks about clutter, never about personal photos.
- Always a number: "I found 86 menu photos. Three minutes?"
- No scolding. A missed day reads: "I dozed off. Three packs are waiting."
- No claims about speeding up or boosting the phone.

### Asset files

| File | Use |
| --- | --- |
| bin-bunny-mark.svg | The mascot, for in-app use and as the animation base |
| bin-bunny-app-icon.svg | App icon source, square, no rounded corners |
| bin-bunny-app-icon-1024.png | App icon at the size the App Store asks for |
| bin-bunny-mark-1024.png | Transparent mascot image for mock-ups and the waitlist page |

> Added to this copy: these four files are part of the full brand pack in `brand/`. It also holds the wordmark, lockups, one-colour marks, the six mascot states, Expo-ready images and `theme.ts`. `brand/BRAND.md` lists every file. "Tab" in this file means the matching file in `docs/`.

## Rules the build must not break

1. No photo, thumbnail, recognised text or vector leaves the phone. The app makes no network call that carries photo data.
2. No analytics or ad code before M5. Anything added later records counts only.
3. One module deletes, and only into Recently Deleted. Nothing is deleted without the review grid and the iOS confirmation.
4. Safety rails are on by default and cannot be switched off in v1.
5. Every API and library is checked against its current docs before use. This handoff comes from research, not from a working build.
6. Native changes are batched. Each cloud build gets a line in `docs/BUILDLOG.md` saying why it was made.
7. Decisions made during the build go in `docs/DECISIONS.md` with the date.
8. The photo-access message reads: "Bin Bunny looks through the photos on this iPhone to find clutter such as old screenshots and receipts. Nothing is uploaded."
9. Store copy makes no speed, battery or memory claims, and leads with packs, not swiping.
10. Scope is the daily pack loop. Duplicates, videos, swipe mode, widgets and Android wait; the plan tab says why.

## Open items

- [ ] Trademark search for BIN BUNNY
- [ ] Apple developer account: individual, with a personal name as seller, or organization
- [ ] Launch storefronts: all at once, or English-speaking markets first
- [ ] Expo plan: free tier, or Starter during M1 to M3
- [ ] Waitlist page, and a reply on the Threads post
- [ ] Analytics choice for M5

### How to run the first build session

1. Open a new chat in the build project and say: "Start M0 from the Build handoff."
2. Work one command at a time. Paste the output back before the next step.
3. Finish M0 before any feature work: a blank app on an iPhone, changing live from the PC.
4. Before M1, review the Swift module contract together and freeze it.
5. End every session by updating `BUILDLOG.md` and `DECISIONS.md`.
