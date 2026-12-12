# Build log

One line per EAS cloud build, with the reason for it. Native changes are batched, so every build should count.

| Date | Profile | Commit | Why this build | Result |
| --- | --- | --- | --- | --- |
| 2026-12-12 | development-simulator | `4d9ec56` (main, PRs 1 to 12) | First compile of everything, on Expo's Macs, with no Apple membership needed: the Swift photo module and every later Swift addition (word search and `getStats`, decisions 53, 64; Play fetch and the stash, decision 75; `snacksEaten`, `getProfilePhoto`, `setProfilePhoto`, decisions 76, 77; `getCardName`, `setCardName`, decision 80), plus `react-native-svg`, `react-native-view-shot`, `expo-sharing` and the Info.plist photo text. Only checks that it builds; the app cannot run on Windows (decision 78) | **Finished** on the first try, 4:35 to 4:43 PM Manila (build `177f9d96`, SDK 58.0.0, version 1.0.0, build number 1). The Swift module compiled with no fixes. Autolinking lists the `BinBunnyPhotos` pod and `BinBunnyPhotosModule` for this commit (`expo-modules-autolinking resolve`), so the module was in the build. Same day on this commit: `tsc --noEmit` and ESLint clean, `expo export --platform ios` bundles. Not yet run anywhere |
| (planned) | development | `main` | First iPhone build, once Apple approves the membership and both phones are registered with `eas device:create`. Same code as the simulator build that passed, plus anything merged since | |

## Device test log

| Date | Phone | iOS | What was tested | Result |
| --- | --- | --- | --- | --- |

## Pack precision (gate)

Method: `01-build-handoff.md`, "Measuring precision". A pack ships when its lowest result across at least five real libraries is 95% or more.

| Date | Pack | Library | iOS | Checked | Belong | Precision |
| --- | --- | --- | --- | --- | --- | --- |
