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
