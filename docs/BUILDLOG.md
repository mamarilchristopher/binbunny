# Build log

One line per EAS cloud build, with the reason for it. Native changes are batched, so every build should count.

| Date | Profile | Commit | Why this build | Result |
| --- | --- | --- | --- | --- |
| (planned) | development-simulator | `main` | First compile of everything, on Expo's Macs, with no Apple membership needed: the Swift photo module and every later Swift addition (word search and `getStats`, decisions 53, 64; Play fetch and the stash, decision 75; `snacksEaten`, `getProfilePhoto`, `setProfilePhoto`, decisions 76, 77; `getCardName`, `setCardName`, decision 80, if PR 11 is merged first), plus `react-native-svg`, `react-native-view-shot`, `expo-sharing` and the Info.plist photo text. Only checks that it builds; the app cannot run on Windows. Expect one or two follow-up builds for Swift compile fixes (decision 78) | |
| (planned) | development | `main` | First iPhone build, once Apple approves the membership and both phones are registered with `eas device:create`. Same code as the simulator build that passed | |

## Device test log

| Date | Phone | iOS | What was tested | Result |
| --- | --- | --- | --- | --- |

## Pack precision (gate)

Method: `01-build-handoff.md`, "Measuring precision". A pack ships when its lowest result across at least five real libraries is 95% or more.

| Date | Pack | Library | iOS | Checked | Belong | Precision |
| --- | --- | --- | --- | --- | --- | --- |
