# Bin Bunny

An iPhone app that finds photo clutter in packs (old screenshots, receipts, QR codes, blurry shots) and clears a pack into Recently Deleted with one confirmation. Everything runs on the phone. Nothing is uploaded.

React Native + Expo (TypeScript), with one local Swift module for photos and recognition. Built on Windows, compiled on Expo's cloud (EAS Build), tested on real iPhones.

## Read first

- `docs/01-build-handoff.md`: what to build, in order (M0 to M6), the Swift module contract, packs and rules
- `brand/BRAND.md` and `src/theme/theme.ts`: colours, type and shape
- `brand/animations/ANIMATIONS.md`: the mascot's animated clips, where each plays and how they chain
- `docs/02-concept-and-plan.md`: the reasoning
- `docs/design/SCREENS.md` and `docs/design/screens/*.dc.html`: each screen
- `docs/DECISIONS.md`: decisions made during the build
- `docs/BUILDLOG.md`: every cloud build and device test
- `docs/TESTPLAN.md`: what to check on the iPhones for M0 to M3
- `docs/DEMO.md`: the browser demo that runs on drawn sample photos, and how to rebuild it

## Folders

```
src/app/                    screens (Expo Router: every file is a screen)
src/components/             shared UI: buttons, mascot, photo tile, pack row
src/features/               photos, scan, packs, word search, debug log, browser demo (web only)
src/theme/theme.ts          brand tokens, unchanged from the brand pack
modules/bin-bunny-photos/   the Swift module: library, scan, index, trash
assets/                     app icon, splash, mascot poses and clips (mascot/anim), mark; assets/demo holds the demo's drawn photos
scripts/demo/               draws the demo photos and builds the browser demo
brand/                      the full brand pack, unchanged
docs/                       handoff, plan, screens, DECISIONS, BUILDLOG
```

## Running it (Windows PC + iPhone)

You need Node LTS (22.13 or newer), Git, an Expo account, and a paid Apple Developer membership.

All commands run in PowerShell inside the `binbunny` folder unless a step says otherwise.

1. `npm install -g eas-cli` installs Expo's build tool once, for any folder.
2. `git clone https://github.com/mamarilchristopher/binbunny` in the folder where you keep projects, then `cd binbunny`.
3. `npm install` downloads the JavaScript packages.
4. `eas login` signs in to Expo.
5. `eas init` creates the project on Expo and writes its ID into `app.json`.
6. `eas device:create` registers an iPhone. Choose "Website", open the link on the iPhone and install the profile. Repeat for each phone.
7. `eas build --platform ios --profile development` builds the app on Expo's cloud Mac. The first run asks for your Apple login and creates certificates.
8. Install the build on the iPhone from the link or QR code EAS prints. Then turn on Developer Mode: Settings > Privacy & Security > Developer Mode.
9. `npx expo start` starts the dev server on the PC. Open Bin Bunny on the iPhone and pick the server. The phone and PC must be on the same Wi-Fi.

A development build only needs rebuilding (step 7) when native code or `app.json` changes. TypeScript changes reach the phone in seconds.

## Checks

```
npm run typecheck
npm run lint
```

## Rules that never bend

- No photo, thumbnail, recognised text or vector leaves the phone.
- Deletes go only to Recently Deleted, after the review grid and the iOS confirmation. Only the Swift module deletes.
- No ads or analytics code before M5.
- Safety rails stay on and cannot be switched off in v1.
- Brand files are used as they are. Carrot buttons take Ink text, never white.
- No speed, battery or memory claims in store or in-app copy.
