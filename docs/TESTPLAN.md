# Device test plan, M0 to M3

Run these on the iPhones after each development build. Record results in `BUILDLOG.md` under "Device test log". Back up anything that matters before testing deletes.

Phones: the iPhone 16 Pro Max that stays on iOS 18, and an iPhone 17 Pro Max on iOS 26 or later.

## M0: blank app

1. Install the development build and open it. The Bin Bunny mark and "Hello from the PC." show.
2. On the PC, change `HELLO` in `src/app/index.tsx` and save. The phone updates within seconds.

## M1: photo engine

1. Fresh install. Welcome shows. Tap "Let Bin Bunny look".
2. iOS asks for photo access with: "Bin Bunny looks through the photos on this iPhone to find clutter such as old screenshots and receipts. Nothing is uploaded."
3. Choose Limited. The explainer shows "Open Settings" and "Continue with the photos I picked". Open Settings, switch to Full Access, come back: the app moves on by itself.
4. Dev tools > Photo grid. The photo count and screenshot count show, then a grid of the newest 500 photos. Scroll fast from top to bottom: note any blank tiles or stutter.
5. Done when: the count is right and the grid scrolls smoothly. If thumbnails stay blank, note it: the fallback is a native thumbnail view (a new build).

## M2: recognition

1. The scan screen counts up. Screenshots appear as a pack within a minute.
2. Leave the app for a minute and come back. The scan picks up where it stopped.
3. Turn on Low Power Mode. The log says the scan paused. Turn it off: it resumes.
4. Let the scan finish. Dev tools log has "Recognition pass: N photos in X s". Write the full-scan time in `BUILDLOG.md`.
5. Dev tools > Show supported labels > Share. Send the list (Apple's label names only) so the pack rules can use the real names. Do this on iOS 18 and on iOS 26.
6. Check the log line "Rule labels this iOS version does not list". Any label named there needs a rule change.
7. Junk report: each pack shows a count and four sample photos.

## M3: clear a pack

1. Open a small pack. Every photo starts selected. Tap two to keep them: they dim and show "Keep".
2. Tap Feed. iOS asks to confirm. Tap Don't Allow: nothing changes and the selection stays.
3. Tap Feed again, then Delete. The shred plays, then the Cleared numbers.
4. Open Photos > Recently Deleted. The photos are there. The two kept photos are not.
5. Back in Bin Bunny, the pack no longer lists the cleared or kept photos.
6. Safety rails: favourite a photo from a pack in Photos, add another to an album. Both leave the pack.
7. Done when: one pack is cleared into Recently Deleted on the iOS 18 phone and on the iOS 26 phone.

## Word search

1. After the scan, the report shows "Search by word" and up to six word chips with counts.
2. The search screen lists the words with counts, today's date first. Words with nothing found are listed in one line.
3. Type "dog": Pet appears. Type the name of a thing you have photos of, like "bicycle": a chip for it appears.
4. Open Receipt. Nothing starts selected. Tap two photos, then Feed. iOS asks to confirm. Delete. The two photos are in Recently Deleted.
5. A favourite, a photo in an album, a photo with a face, and a photo from the last 7 days never show in any word.
6. Today's date shows photos taken on this date in earlier years, without faces.
7. Dev tools, label list: share it into `docs/BUILDLOG.md` with the iOS version, so the labels in `src/features/search/words.ts` can be checked.

## Snacks, skip and sharing

1. The report, scan and review screens say "snack", never "pack"; "munched", never "shredded"; "rummaging", never "sniffing"; "clutter", never "junk".
2. Open a snack and tap "Skip this snack": the next biggest snack opens. Back on the report, "Start munching" opens a snack other than the skipped one.
3. Clear a snack. The Cleared screen shows "Up next" with a snack. Tap "Skip this snack" there: a different snack shows. "Next snack" opens it. "Done for now" goes to the report.
4. Back on the report, "Munched so far" shows this session's count. After the first full scan with full access, it also shows the library "down to" line.
5. Tap "Share my numbers". The message has numbers only, with the since-install line once something was cleared.
6. Close Bin Bunny fully and open it: the session numbers and skips start fresh; the since-install numbers stay.

## Typing a word

1. Search "birds": a Bird chip shows with a count. "beaches" finds Beach. "ocean" finds one chip, Ocean, covering the sea and beach labels this phone has.
2. Type "bir" slowly: Bird shows as a suggestion before the word is finished.
3. Search a word with no label, like "purple": the "I don't know that word yet" line shows.

## Picking snacks

1. On Scan, tap a snack row: its review grid opens. Back returns to Scan.
2. On Scan, tick two snacks. The button reads "Munch 2 picked snacks". Tap it: "Your picks" shows both snacks' photos in one grid, under each snack's name, all selected.
3. Keep a photo, then Feed. iOS asks to confirm once. Cleared shows the total; the kept photo is still in the library and nothing else from those snacks is.
4. On the haul, tap "Select all": every snack is ticked and the label reads "Unselect all". "Munch N picked snacks" opens them all in one grid. Tap "Unselect all": the button goes back to "Start munching" or "Keep munching".
5. Tick one snack only: the button opens that snack's own grid, with Skip.
6. The back button at the top of the haul goes to Scan. "Watch me rummage" opens Scan with a back button that returns to the haul.
7. With VoiceOver, each tick reads "Pick (snack name), checkbox" and says whether it is checked.

## Play fetch and the stash

1. On the haul, the Play fetch card opens fetch. The newest photo older than a week shows first, with the next one peeking behind it.
2. Drag a photo left past about a third of the screen: it flies off, Bin Bunny catches a mini carrot and chomps it, and the counter reads "1 fed". A short drag springs back.
3. Drag right: Bin Bunny looks sad, then perks up; "1 kept". Feed and Keep buttons do the same.
4. Undo brings the last photo back from the side it left by, and the counter goes back.
5. Swipe fast through ten photos: each swipe restarts the clip, nothing stutters or lags behind.
6. "Feed now" shows one iOS alert for all the queued photos. Allow: they go to Recently Deleted. Don't Allow: nothing is deleted and the queue stays.
7. Done shows "N fed, N kept" and "Feed N to Bin Bunny": one iOS alert, then Cleared with the fetch score. Beat it next time and Cleared says "New fetch high score!"; the haul card shows "Best: N".
8. No photo with a face, a favourite, a photo in an album, an edited photo, a Live Photo or a photo from the last 7 days ever shows in fetch.
9. A kept photo never shows in fetch or any snack again. It is in "Your stash" (haul, bottom). Tick it, "Take 1 out of the stash", and it can show up again.
10. A photo kept in a snack's review grid is in the stash too.
11. Edge swipe from the left does not leave fetch (it would drop the queue). Reduce Motion on: still poses, no clip.

## Haul card and snack receipt

1. Clear one snack. Cleared shows "Want your receipt?" under the main button. Tap it: a receipt on blue lists the snack with its count, "Total munched" and "Snacks eaten".
2. Play fetch, feed a few, Done, then "Want your receipt?": "Play fetch" is a line, and the total adds up across the session.
3. "Share my receipt": the iPhone share sheet opens with the picture. Save Image, open it in Photos: 1080 x 1920, sharp text, no photo on it.
4. On the haul, "Make my haul card" (once something was munched since install). The card shows munched, My gallery before and now, Fetch best and Snacks eaten.
5. "Add my picture": your photos, newest first. Pick one: it shows in the circle at the top right of the card. "Change my picture" and "Remove my picture" work, and the picture is still there after closing and opening the app.
6. Under the card, type a name in "Name on the card": it shows beside the picture as you type, and a long name ends in "…". Tap Done, leave the screen and come back, then close and reopen the app: the name is still there. Clear the field: the name leaves the card.
7. "Share my haul card": share sheet with the picture, picture and name included if set. Delete the picked photo in Photos: the card shows the name alone, or "SINCE INSTALL" when there is no name.
8. Tap the name field with the keyboard up: the field scrolls clear of the keyboard and "Share my haul card" still works.
9. Note in `docs/BUILDLOG.md` if any text is cut off or the bubble covers Bin Bunny on either phone.

## Carrot easter egg

Needs a few photos of carrots older than a week, with no faces, not favourites and in no album. Take some, or set the phone's date aside: the 7-day rule applies.

1. Open the haul after a scan has reached them: "Rare find: carrots!" sits at the top, above the clutter total, with "Carrot snack", the count and up to four carrot photos. Bin Bunny on the card begs once (paws together, carrot eyes, three hops), then breathes. It does not beg again on its own.
2. Open a snack and come back: no new beg. Tap Bin Bunny on the card: it begs once more. Tapping again while it begs does nothing.
3. Close and reopen the app, then open the haul: it begs once, as the carrots are still there.
4. Tap the card: every carrot photo is selected. Tap one to keep it, then Feed: iOS asks first. Confirm: Cleared plays Bin Bunny eating three carrots one by one, then flopping back in the bin belly up, and it lies there breathing with a small burp. No jump between the two. The numbers fade in around the gulp.
5. Back on the haul, the card is gone. The kept photo is in "Your stash". "Want your receipt?" shows a "Carrot snack" line.
6. Reduce Motion on: the card shows the begging pose for about two seconds, then the resting pose. Cleared shows the lounging pose, with no paper scraps.
7. No carrot photos: no card, and nothing else on the haul moves.

## Mascot clips (any milestone build)

1. Welcome: Bin Bunny pops out of the bin and waves once, then breathes in a loop. No box or dark edge shows around the clip.
2. Scan: Bin Bunny rummages head down in the bin with its feet kicking and clutter flying out, hops out, flips and dives back in, while the scan runs. It turns hungry when the scan finishes, with a short fade.
3. Cleared: the shred plays, and the numbers fade in as the face changes to Full. Then Bin Bunny finds a carrot in the bin, munches it in four quick bites, and the shred plays again, round and round. No jump at either join.
4. Settings > Accessibility > Motion > Reduce Motion on: every screen shows a still pose and the shred is skipped.
5. Lock the phone on the Scan screen for a minute, then come back: the loop is still playing.
6. Note anything that stutters or plays too fast or slow in `docs/BUILDLOG.md`.

## Gate: precision

Follow "Measuring precision" in `01-build-handoff.md`: 200 photos per pack (or all), on at least five real libraries. A pack ships at 95% or more on its worst library.
