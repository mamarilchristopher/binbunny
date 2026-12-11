# Build log

One line per EAS cloud build, with the reason for it. Native changes are batched, so every build should count.

| Date | Profile | Commit | Why this build | Result |
| --- | --- | --- | --- | --- |
| (planned) | development | `m0-setup` | M0: blank app with the dev client, to prove the build, install and live reload | |
| (planned) | development | `m1-m3-engine` | M1 to M3 in one build: the Swift photo module (uncompiled until this build), `react-native-svg`, and the photo-access text in Info.plist. Also carries the later Swift additions, all uncompiled: word search and `getStats` (decisions 53, 64) and Play fetch with the stash (`listFeedable`, `listKept`, `getFetchBest`, `saveFetchScore`, decision 75), and the haul card and receipt: `react-native-view-shot`, `expo-sharing`, `snacksEaten` in `getStats`, `getProfilePhoto` and `setProfilePhoto` (decisions 76, 77). Build from the `haul-card` branch, which holds all of it. Expect one or two follow-up builds for Swift compile fixes | |

## Device test log

| Date | Phone | iOS | What was tested | Result |
| --- | --- | --- | --- | --- |

## Pack precision (gate)

Method: `01-build-handoff.md`, "Measuring precision". A pack ships when its lowest result across at least five real libraries is 95% or more.

| Date | Pack | Library | iOS | Checked | Belong | Precision |
| --- | --- | --- | --- | --- | --- | --- |
