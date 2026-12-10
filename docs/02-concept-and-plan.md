# Photo cleanup companion app: concept and v1 plan

> Copy of the plan tab of the live doc, saved 11 December 2026. Live version: https://claude.ai/artifact/2vWx7FKFpSkrGbEcYVCiRp

2026-12-11 · Chris

## Verdict

Build it, but as a keyword-batch cleaner first and a mascot app second.

A cleanup pet is no longer new. [Pixapals](https://apps.apple.com/us/app/-/id6749162788), [Mop It](https://apps.apple.com/app/id6748057334), [rCoon](https://developer.apple.com/forums/thread/818747) and [Broom](https://www.producthunt.com/products/broom-photo-cleaner/launches/broom-photo-cleaner) already ship a buddy or pet. Three of the four showed too few ratings on the App Store to display a score when checked.

The open space is the mechanic from the Threads post. The app names today's "word", shows the whole batch, and the user clears it with one confirmation. Rivals mostly lead with swiping single photos, plus duplicate and blur detection.

Three decisions shape the rest of this plan:

1. **Lead with junk packs.** A pack is a curated keyword batch, such as receipts, menus or signs. The mascot delivers packs; it is not the product.
2. **Recognise photos on the phone only.** No uploads and no account. That is the trust story, and it keeps server cost near zero.
3. **Ship iPhone first, in English, tuned for the US.** The app is sold worldwide. Android follows once the iPhone version proves the daily loop.

Two platform facts set the limits. Neither iOS nor Android gives a third-party app its built-in photo search, so the app must recognise photos itself. Both put a system confirmation in front of deletes, so "cleans up for you" means "finds and stages; you confirm".

## Main use case and target user

The job the app does: "I have tens of thousands of photos and most are junk. I will never sort them one by one. Tell me what to clear today and let me finish in five minutes."

**Primary user.** Someone with 10,000 or more photos, a nearly full phone or a paid cloud plan, and at least one abandoned cleanup attempt. The Threads author fits: started at 66k photos, cleared about 25k, a few words and ten minutes a day.

**Demand signal.** That post reached 916K views, 13.2K likes and 5.4K shares in 20 hours. People saved a list of words because nobody wants to think of the words.

**Target market.** English-speaking iPhone users in high-spending storefronts, the US first. The app is available worldwide, but its words, packs and price are tuned for the US. There is no Philippine-specific version.

**Why batches beat swiping.** Swiping costs one decision per photo, so 40,000 photos means 40,000 decisions. A pack costs one decision per category, with the few keepers deselected.

**What the app is not.** It is not a phone speed booster, a duplicate finder, a photo editor or a vault. Those are crowded, and some attract misleading-claims scrutiny.

## Critique

The core insight is sound: the friction is knowing what to search for, not the deleting. The weak point is the differentiator chosen for it.

### What is strong

- **Proven behaviour.** People already clean this way by hand and report big results.
- **It removes the thinking step.** Suggesting the word is the value; typing it was never the hard part.
- **Batch decisions scale.** One confirmation can clear hundreds of photos.
- **Cheap to run.** On-device recognition means almost no server bill at any user count.
- **Built-in marketing.** The app can produce the same shareable lists and numbers that made the post travel.

### What is weak

- **The mascot is not a moat.** Several rivals have one, and most show little traction.
- **Distribution decides this category.** [Swipewipe](https://apps.apple.com/app/id1583884012) has about 105K ratings and sells weekly plans up to $9.99. Smaller apps with similar features sit unrated.
- **Apple is stricter on look-alikes.** Since June 2026, guideline 4.3(b) rejects apps "indistinguishable from what's already widely available" ([MacRumors](https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/)). Photo cleaners are not on its named list, but a swipe-cleaner clone with a pet fits the profile.
- **The platform owners are close.** Apple Photos already groups Receipts, Documents, QR Codes and Duplicates. It does not suggest batches to delete.
- **"Does the cleanup for you" cannot be literal.** The OS requires the user to confirm deletes.
- **One wrong suggestion costs trust.** A cherished photo inside a "junk" batch earns an uninstall and a one-star review.
- **Guilt notifications cut both ways.** Too pushy, and users switch notifications off or delete the app.

### Changes adopted

1. **Make the mascot a junk-eater.** The user feeds it packs. Clearing photos becomes care for a character, and deletes feel like a reward.
2. **Ship safety rails as defaults.** Skip photos with faces, favourites and anything in a user-made album. Add "never suggest this again". Send deletes to the OS trash only.
3. **Open with a junk report.** After the first scan, show counts per pack, such as "3,412 screenshots". Make it shareable as numbers only, never photos.
4. **Tune packs to the launch market.** For the US: delivery and ride receipts, order and return-label screenshots, parking photos. No Philippine-specific packs.
5. **Add an age filter.** Default receipts, tickets and order screenshots to "older than 6 months", since recent ones may still be needed.
6. **Price plainly.** No weekly subscription. In this category that is a selling point on its own.
7. **Later, prevent clutter.** [Scraps](https://apps.apple.com/app/id6761486613) auto-deletes temporary photos after a timer. That idea pairs well with cleanup but belongs after v1.

## Competition

No app found in this review leads with a daily, curated "clear this word" batch flow. The pieces around it all exist separately.

| App | Leads with | Buddy or game layer | Prices seen (US) | Traction signal |
| --- | --- | --- | --- | --- |
| [Swipewipe](https://apps.apple.com/app/id1583884012) | Swipe by month or album; On This Day; flags similar, blurry and old screenshots | Streaks | Weekly $3.99 to $9.99; year $29.99 | 4.7 from about 105K ratings |
| [Tidy](https://apps.apple.com/us/app/-/id1330584027) | Swipe plus AI filters; groups screenshots and receipts | Streaks, challenges, XP levels | $2.99 to $14.99 plans; lifetime $49.99 | 4.8 from 429 ratings; carries ads |
| [AlbumBuddy](https://albumbuddy.horusfetch.com/en/) | On-device semantic search; auto-sorts receipts, tickets, menus and chat, shopping and map screenshots | None | Free with daily limits; paid tier unpriced on its site | iOS 18+ only; 360 MB model download |
| [Broom](https://apps.apple.com/us/app/-/id6748084008) | 60-second speed-swipe rounds; flags blurry, similar and screenshots | Pitched on Product Hunt as "Duolingo but for photo organization" | $4.99 a month; lifetime $12.99 | Too few ratings to show; last update September 2025 |
| [Pixapals](https://apps.apple.com/us/app/-/id6749162788) | Swipe by month; duplicate and blur filters | Pet fed by deletions, evolves | $4.99 a month; $29.99 a year | Too few ratings to show |
| [Mop It](https://apps.apple.com/app/id6748057334) | Duplicates, similar shots, screenshots | Pug that "sniffs out" photo stacks | $2.99 a month; $23.99 a year | Too few ratings to show |
| [rCoon](https://developer.apple.com/forums/thread/818747) | Swipe; worst photos first | Raccoon guide, badges | Not stated | Not stated |
| [Scraps](https://apps.apple.com/app/id6761486613) | Auto-deletes temporary photos after a timer | None | Free with in-app purchases | Prevention, not cleanup |

**Built into the phone.** Since iOS 18, Apple Photos has a Utilities collection with Duplicates, Receipts, Handwriting, Illustrations, QR Codes and Documents ([MacRumors](https://www.macrumors.com/2024/06/11/ios-18-photos-app-utilities/)). iOS 27 added star ratings, keywords, Captured by Me and Identity Documents, and no bulk-cleanup suggestions ([iTechify](https://itechify.com/2026/11/06/ios-27-photos-app-new-features/)).

**How to read this.** AlbumBuddy proves the technical approach works on a phone, but it sells search and organising, not a daily habit. The mascot apps prove a pet alone does not pull users. Swipewipe proves marketing budget does.

**Limit of this review.** It rests on store listings and product pages, not hands-on use, and covers iPhone listings far better than Google Play. Installing the top six rivals on both platforms is the first task in the roadmap.

## Permissions and platform limits

Both platforms allow this app, with two fixed limits: the app must do its own photo recognition, and the user must confirm deletes.

| Topic | iPhone (iOS) | Android |
| --- | --- | --- |
| Reading the library | The user grants Full, Limited or no access to Photos. Scanning needs Full; the app must still work, with less, on Limited. | `READ_MEDIA_IMAGES` on Android 13+. On Android 14+ the user can choose "Select photos" instead of everything ([Android docs](https://developer.android.com/about/versions/14/changes/partial-photo-video-access)). |
| Store rule on that access | A clear purpose message. The privacy label can read "Data Not Collected" if nothing leaves the phone. | Broad photo access is only for apps whose core function needs it, declared in Play Console. Gallery apps are the cited example; cleaners are not named ([Play policy](https://support.google.com/googleplay/android-developer/answer/14115180)). |
| Finding photos by content | PhotoKit filters by metadata such as date, type and screenshot flag, not by content. The app runs its own recognition, such as Vision's [ClassifyImageRequest](https://developer.apple.com/documentation/vision/classifyimagerequest) and text recognition. | MediaStore gives metadata and folder names, not content. The app runs its own recognition. Folder names, such as Screenshots or a chat app's folder, give cheap and accurate packs. |
| Deleting | A delete request shows a system dialog with Delete and Don't Allow ([Apple forum](https://developer.apple.com/forums/thread/732820)). One dialog covers the whole batch. | From Android 11, a trash or delete request needs user consent for files the app did not create ([XDA](https://www.xda-developers.com/android-11-hidden-recycle-bin-trashed-photos-videos/)). One request covers the whole batch. |
| Skipping the prompt | Not possible. | Android 12+ has a "media management" special access that removes per-action prompts once the user enables it ([Android Police](https://www.androidpolice.com/2021/05/21/google-is-finally-fixing-those-out-of-sync-prompts-in-photos-on-android-12/)). Optional, after v1. |
| After deleting | Photos move to Recently Deleted and still hold storage ([Apple forum](https://developer.apple.com/forums/thread/678736)). No API lets an app read or empty that album ([Apple forum](https://developer.apple.com/forums/thread/719540)). | Trashed items are removed after 30 days ([XDA](https://www.xda-developers.com/android-11-hidden-recycle-bin-trashed-photos-videos/)). Phone makers' gallery apps keep their own trash, so behaviour needs testing per brand. |
| Cloud copies | With iCloud Photos on, a delete applies to the library on every device. Originals may be offloaded, so recognition should work from thumbnails. | Google's Photos API no longer reads a user's whole library ([Google](https://developers.google.com/photos/support/updates)). Deleting the device copy frees phone storage, not Google storage. |
| Publishing hurdle | Review under guideline 4.3(b); see Critique. | Personal developer accounts created after 13 November 2023 need a closed test with 12 testers for 14 days before production ([Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)). |
| Known defect | Developers report the delete dialog never appearing on some devices on iOS 26.0 and 26.1 ([Apple forum](https://developer.apple.com/forums/thread/806349)), and with new ProRAW photos up to iOS 27.0 ([Apple forum](https://developer.apple.com/forums/thread/840122)). | None found in this review. |

### What this means for the product

1. Finding and staging is automatic. Deleting is always one user tap per pack. Design that tap as the payoff moment.
2. v1 only sends photos to the OS trash. It has no permanent-delete path, so every mistake is recoverable for about 30 days.
3. On iPhone, prompt the user to empty Recently Deleted after a session. Storage is not freed until then.
4. Ask for photo access after explaining the on-device promise. Ask for notifications after the first cleared pack.
5. On Android, file the Play declaration early. Describe the app as a photo manager whose core function needs the whole library.
6. Handle partial access openly: show what the app can see, with a button to grant more.
7. Wrap the iOS delete call in a timeout with a plain fallback message, because of the reported defect.

One claim here needs a hands-on check in the technical spike: that iOS 27's PhotoKit still exposes no content search to third-party apps.

## Product design

The product is one daily loop: Bin Bunny offers three packs, the user reviews each as a grid, and one gesture clears it.

### Daily loop

1. **Nudge or open.** Bin Bunny shows every pack with its count and size, such as "214 receipts, 310 MB". Three are marked for today.
2. **Review.** A pack opens as a grid with everything selected. The user taps keepers to deselect them.
3. **Feed.** The user flings the pack toward the bin, or taps Feed, then confirms in the OS dialog.
4. **Payoff.** Only after the OS confirms, Bin Bunny dives on the pack and shreds it. Photos cleared, space pending and the streak update.
5. **Stop or continue.** Free users clear three packs a day. The rest stay visible for tomorrow, or for Pro.

### First run

1. Three intro screens: what the mascot does, the on-device promise, what "trash" means.
2. Photo permission.
3. Scan with live counters. Screenshots need no model, so the first result can appear within a minute.
4. Junk report: counts per pack.
5. First pack, cleared with the mascot guiding.

### Packs in v1

| Pack | How it is found | Platform |
| --- | --- | --- |
| Screenshots older than 30 days | OS screenshot flag or folder; no model | Both |
| Chat and comment screenshots | Screenshot flag plus image model | Both |
| Shopping, cart and order screenshots | Screenshot flag plus recognised text | Both |
| Receipts and invoices | Recognised text plus image model | Both |
| Tickets and boarding passes | Recognised text plus image model | Both |
| QR codes and barcodes | Barcode detection | Both |
| Signs and posters | Image model | Both |
| Menus and price tags | Image model plus recognised text | Both |
| Documents, notes and whiteboards | Image model plus text density | Both |
| Blurry and accidental shots | Sharpness and darkness measures | Both |
| Chat-app image folders | Folder name | Android |
| Downloads and saved images | Folder name | Android |

A pack ships only if it clears a precision gate in testing. Proposed gate: 95% of suggestions truly belong, across at least five real libraries.

### Mascot

- **Character.** Bin Bunny, a hyperactive rabbit that lives in the bin and cannot leave junk alone.
- **Role.** Junk-eater and coach. It comments on clutter only, never on personal photos.
- **States.** Idle, sniffing (scanning), hungry (nudge), shredding, full, asleep. Six states cover v1.
- **Tone.** Playful and specific. A broken streak puts it to sleep; it does not scold.
- **The bin.** Cleared photos "go in the bin", which is the phone's trash. They can be pulled back out for about 30 days.
- **Build.** One vector character with state animations. No outfits, shop or evolution in v1.

### Notifications

- At most one a day, at a time the user picks.
- Always concrete: "I found 86 menu photos. Three minutes?"
- One weekly recap of photos cleared and space freed.
- After three ignored days, drop to weekly on its own.
- Scheduled on the device, so no push server is needed.

## V1 scope and limitations

V1 is the daily pack loop on iPhone, in English, and nothing else. Android follows after launch. The rule for scope: a feature enters v1 only if the daily loop fails without it.

### In v1

- On-device photo scan, resumable, with progress
- Ten packs, each visible with its count (see Product design)
- Grid review with select and deselect, then one-tap clear to the OS trash
- Safety rails: faces, favourites and album photos skipped; "never suggest again"
- Bin Bunny with six states
- Daily mission of three packs, a streak, running totals
- Junk report with a share card that shows numbers only
- One daily notification and one weekly recap, both scheduled on the device
- Free tier that clears three packs a day, plus one Pro plan
- English only, iPhone only
- Minimum version: iOS 18

### Out of v1

| Feature | When | Why it waits |
| --- | --- | --- |
| Duplicate and similar-photo detection | v1.1 | Users of rival apps expect it, but it is a commodity and a separate engine |
| On This Day and date-based cleanup | v1.1 | Common in rivals; easy once the index exists |
| Languages other than English | By demand | English covers the launch markets |
| Swipe keep-or-delete mode | v1.2 | A good sub-feature; the opposite of the batch idea |
| Videos, Live Photos, screen recordings | v1.2 | Biggest storage wins, but a second permission and review flow |
| Type-your-own keyword search | v2 | Needs a second model on the phone |
| Widgets | v2 | Extra surface to build and test on two platforms |
| Mascot outfits, shop, evolution | v2 | Only worth it once retention is proven |
| Tablets | v2 | Layout work with little demand |
| Ads | Not in v1 | Ad code beside full photo access weakens the privacy promise |
| Cloud libraries, such as Google Photos online | Not planned | The APIs do not allow it |
| Accounts, sync, friends, leaderboards | Not planned | Adds a backend and personal data for no core benefit |
| Contacts, files or "phone booster" cleaning | Not planned | A different product with a poor reputation |
| Deleting without review | Never | Breaks trust and the platform rules |

### Limitations to state publicly

Put these in the store listing and FAQ so reviews do not discover them first.

- The app suggests; the user confirms every delete.
- Deleted photos stay in the phone's trash for about 30 days. Storage frees when the trash empties.
- On iPhone, the app cannot empty Recently Deleted for the user.
- With iCloud Photos on, a delete applies on every device.
- On Android, cloud copies in Google Photos are not touched.
- Full photo access is needed for full results.
- The first scan of a large library takes time and is best done while charging.
- Suggestions can be wrong. Faces, favourites and albums are skipped by default.
- Videos are not covered yet.

## Architecture

Everything that touches a photo runs on the phone. The only online parts are a config file, anonymous usage counts and purchase checks.

> **Diagram in the live doc:** architecture · 6 parts on the phone, 3 online. Open it at https://claude.ai/artifact/2vWx7FKFpSkrGbEcYVCiRp

The photo engine is the only part that talks to the OS photo library, and the only part that can request a delete.

### Parts

| Part | Job | Built with |
| --- | --- | --- |
| App shell | Screens, mascot animation, paywall | React Native with Expo, in TypeScript |
| Photo engine | Lists the library, loads thumbnails, tracks changes, sends trash requests | A Swift module on PhotoKit; a Kotlin one on MediaStore when Android follows |
| Recognition | Three tiers, cheapest first: metadata rules, text and barcode recognition, image model | Apple's Vision classifier and text recognition first; a bundled image model only where Vision falls short |
| Pack definitions | For each pack: labels, text patterns, thresholds | A config file fetched from a server |
| Local index | Per photo: signals, pack scores, user decisions | SQLite on the phone |
| Mission planner | Picks three packs a day and schedules the nudge | Shared code |
| Thin backend | Pack config, anonymous event counts, purchase validation | Hosted services; no custom server |

### Design choices that matter

- **Packs are data, not code.** Each pack is a recipe of labels, text patterns and thresholds that ships in the config. New words go live without an app update.
- **Apple's classifier first.** Vision gives third-party apps a built-in image classifier with 1,303 labels ([Tustanowski](https://medium.com/@kamil.tustanowski/image-classification-using-the-vision-framework-3cac0ab6f399)). A published [label list](https://gist.github.com/ozgurshn/0e19568b3f930c58491ddbbe7dbb9170) includes receipt, document, screenshot, sign, ticket, coupon, handwriting and whiteboard. Most v1 packs need no model download. From iOS 18, Vision also flags utility images that are not memorable, a direct junk signal.
- **A bundled model only for gaps.** Menu, price tag and label are not in that list. Those packs use text recognition first. If that falls short, add a small image model such as MobileCLIP-S0 ([Hugging Face](https://huggingface.co/apple/coreml-mobileclip)), after checking its weights licence.
- **Compact index.** Pack scores take a few bytes per photo. A bundled model's 512-value vector would add about 2 KB per photo, or about 123 MB for 60,000 photos; 8-bit storage cuts that to about 31 MB.
- **Incremental scanning.** After the first scan, only new photos are processed.
- **One deletion gate.** A single module issues trash requests. No other code can delete.
- **Thumbnails only.** Recognition reads small previews and never downloads cloud originals.

### Framework choice

The app shell is React Native with Expo, written in TypeScript. The photo engine and recognition are one Swift module built with Expo's native-module tools.

Three reasons. Expo's cloud service compiles iPhone apps on its own Macs, so work can start from a Windows PC ([Expo](https://expo.dev/blog/build-ios-apps-on-windows-with-cloud-simulators)). The screens, mission planner and paywall carry over to Android unchanged. TypeScript and React are well covered by AI coding tools.

Two cautions. Apple's classifier does not run in the iOS Simulator, so recognition must be tested on a real iPhone ([react-native-image-analysis](https://github.com/giaBaoJS/react-native-image-analysis)). This project has no Mac, so native code is debugged through logs on real iPhones, and each Swift change needs a new cloud build.

## Scalability

User growth is cheap for this design. Library size and device variety are the real scaling problems.

| Dimension | What grows | How the design copes |
| --- | --- | --- |
| Users | Installs, from thousands to millions | Recognition runs on each phone. Server load is a config file, event counts and purchase checks. |
| Library size | 10,000 to 100,000+ photos per user | Progressive scan: screenshots first, then newest photos. Chunked, resumable, paused when the phone is hot or low on battery. |
| Scan speed | Time to a full first index | The model is not the bottleneck; loading thumbnails is. Working guess, unmeasured: tens of minutes for 60,000 photos on a recent phone. |
| Device variety | Android brands, memory sizes, OS 11 to 16 | Minimum Android 11. Test on a Samsung, a Xiaomi-class phone and a low-memory phone. Keep a smaller model for weak devices. |
| Content | New packs, seasons, countries | Packs are config, so they are added or tuned without a release. |
| Features | v1.1 to v2 | Duplicates, On This Day, swipe mode and keyword search all reuse the index and the review grid. |
| Team | One builder | One shared model, two thin native modules, no custom backend. |

### Where it does not scale well

- **Background work.** Phones limit what an app does when closed, and iOS is the stricter. The first scan mostly needs the app open, so the scan screen must be worth watching.
- **Cloud-only photos.** Photos that live only in Google Photos online stay out of reach.
- **Text in other languages.** Receipt and ticket packs depend on text recognition quality per language. Check Filipino and mixed-language text in the spike.

## Business model

A free daily loop, one plainly priced Pro plan and no ads.

- **Free.** Every pack is visible with its count and size. Free users clear three packs a day, with no time limit on the plan.
- **Pro.** Unlimited clears, for people who want it all gone today. Sold as an annual plan and a one-time lifetime purchase. No weekly plan.
- **Why this split.** The visible backlog is the upgrade prompt. Nothing is hidden, and a patient user can still finish for free.
- **Price benchmarks.** Swipewipe lists $29.99 a year and weekly plans up to $9.99. Tidy lists $14.99 a year and $49.99 lifetime. Mop It lists $23.99 a year. Broom lists $12.99 lifetime.
- **Starting hypothesis.** About $14.99 to $19.99 a year, or about $24.99 lifetime, set in US dollars. Test it; do not assume it.
- **Fixed costs.** Apple's developer programme is about US$99 a year. Approximate; confirm at sign-up.
- **Main commercial risk.** Free and cheap rivals cap what users will pay for deleting. The paid hook has to be speed, the habit and the character.

## Selling worldwide from the Philippines

Being based in the Philippines does not limit where the app is sold. The real costs are paperwork and marketing reach.

| Area | What applies | What to do |
| --- | --- | --- |
| Store reach | Each customer sees the storefront for their own country. One listing can be sold in every storefront. | Write the listing in US English and price in US dollars. |
| Enrollment | Apple enrolls individuals under their legal name, which is shown as the seller. An organization must be a legal entity with a D-U-N-S number ([Apple](https://developer.apple.com/programs/enroll/)). | Decide whether a personal name as seller is acceptable. |
| US tax form | Developers outside the US are directed to a W-8BEN or similar form ([Apple](https://developer.apple.com/help/app-store-connect/provide-tax-information/tax-forms-overview)). | Complete it during setup. Ask a Philippine accountant how App Store income is taxed locally. |
| Commission | The App Store Small Business Program offers a 15% commission ([Apple](https://developer.apple.com/app-store/small-business-program/)). | Enroll before launch. |
| EU contact details | To sell in the EU, an individual's address or P.O. box, phone and email are shown on the product page ([Apple](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-compliance-information)). | Use business contact details, or launch outside the EU first. |
| Social reach | TikTok sets an account's country at sign-up and uses it when picking viewers ([viral.app](https://viral.app/blog/insights/targeting-tiktok-us-audience)). | Plan on US-based creators or paid reach for TikTok. Test early whether Threads and Reddit posts reach US readers. |
| Payouts | Not verified in this review. | Confirm bank and currency options in App Store Connect when setting up banking. |

None of this is tax or legal advice.

## Names

The app and its mascot are both **Bin Bunny**, pending a trademark search.

### Why Bin Bunny

- It says what happens: a bunny that lives in the bin and drags junk into it.
- The bin maps to the phone's trash. Photos sit there about 30 days and can be pulled back out.
- Two short words, alliterative, easy to say in any English accent.
- In stores it pairs with plain search words: "Bin Bunny: Photo Cleaner".
- No app or trademark with this name surfaced in web searches on 11 December 2026.

### Names ruled out

| Name | Why |
| --- | --- |
| Sweepy | [Sweepy: Home Cleaning Schedule](https://apps.apple.com/app/id1498897320) by Appsent is an established cleaning app on both stores |
| Dust Bunny | [Dustbunny: Emotions to Plants](https://apps.apple.com/us/app/-/id6446886499) is a popular iPhone game with a bunny guide. Its maker filed a US trademark for DUSTBUNNY in 2023 ([Justia](https://trademarks.justia.com/owners/dustbunny-game-llc-5707922)) |
| Scrappy | Several apps use it, including a [digital scrapbook](https://apps.apple.com/app/id6759259352). Scraps is already a photo app |
| Junk Jack | [Junk Jack](https://apps.apple.com/us/app/-/id601584735) by Pixbits is a sandbox game, on iOS since 2011 |
| Ligpit, Tambo | Filipino names do not fit an English-first, US-first launch |

Other names already used by photo cleaners: Broom, Mop It, rCoon, Tidy, Pixapals, [Quack](https://apps.apple.com/app/id6763568587) and [Sifty](https://hunted.space/dashboard/sifty-clean-decluttered-gallery).

### Before any design work

- [ ] Search the USPTO, EUIPO and UK registers for BIN BUNNY in software classes
- [ ] Search the App Store and Google Play in the US, UK, Canada and Australia
- [ ] Check the domain and social handles

This is a product judgement, not legal advice.

## Roadmap

Five phases, with a go or no-go after the technical spike. The estimate is 11 to 16 weeks to a first iPhone release, for one builder working part-time.

> **Diagram in the live doc:** roadmap · 5 phases, 4 gates. Open it at https://claude.ai/artifact/2vWx7FKFpSkrGbEcYVCiRp

Each diamond is a gate: work moves right only when both conditions under it hold. The second gate decides whether v1 gets built at all.

**The Threads post.** Its wave will pass long before a release. The useful move now is a waitlist page and a reply on that post this week. At launch, the app's own share card restarts the same "words to clear" format.

### What the spike must answer

1. How long does a first scan take on real libraries of 20,000 and 60,000 photos?
2. Which packs reach 95% precision across at least five real libraries?
3. Does the delete flow behave on each supported iOS version?
4. Which packs can Apple's built-in classifier cover on iOS 27, and which need text recognition or a bundled model?
5. Does iOS 27 still offer no content search to third-party apps?

### Proposed success measures for beta and launch

| Measure | Proposed target | What it proves |
| --- | --- | --- |
| Installs that clear a first pack in session one | 60% | The first run works |
| Photos cleared in week one, median | 500 | Packs find real volume |
| Suggestions the user deselects | Under 10% | Precision is good enough |
| Users still active on day 7 | 20% | The daily loop holds |
| Users who allow notifications | 50% | The mascot can do its job |
| Free users who buy Pro | 2% to 4% | Pricing is in range |

These are starting targets to adjust, not industry benchmarks.

## Risks and open decisions

The two risks that can end the project are store rejection and a wrong delete. Both are handled by design choices already in this plan.

| Risk | Why it could happen | Response |
| --- | --- | --- |
| Store rejection | Apple's look-alike rule; Google may refuse the photo-access declaration | Lead the listing and screenshots with packs, not swiping. File the Play declaration during beta. |
| A wrong suggestion removes something precious | Recognition is never perfect | Safety rails, precision gates, trash-only deletes, age filters |
| Platform delete defects | Reported on iOS 26 and 27 | Timeout and fallback; retest on each OS release |
| Apple or Google add cleanup suggestions | Both already group clutter types | Compete on habit, local packs and character. Keep costs low so a smaller niche still pays. |
| Slow or hot first scan | Big libraries, weak Android phones | Progressive scan, charger prompt, smaller model, minimum versions |
| Fast followers | The same post reached 916K views; other builders saw it | Short spike, narrow v1, ship |
| Low willingness to pay | Free rivals exist | Generous free tier for reach; test price early |
| Model licence | The candidate model's weights licence is unverified | Confirm before the build phase, or switch model |
| Name conflict | Bin Bunny has had web searches only, no register search | Run the checks under Names before design work |

### Decisions made on 11 December 2026

| Decision | Choice | Note |
| --- | --- | --- |
| Launch order | iPhone first | Android follows once the daily loop is proven |
| Market | Worldwide, tuned for the US | English only; no Philippine-specific packs, voice or pricing |
| Name and mascot | Bin Bunny | Pending a trademark search |
| Framework | React Native with Expo; Swift module for photos and recognition | No Mac: cloud builds from a Windows PC, tested on iPhone 16 and 17 Pro Max |
| Recognition | Apple's Vision classifier first | A bundled model only for packs Vision cannot cover |
| Minimum version | iOS 18 | The test phones cannot run iOS 17. Android 11 when Android follows |
| Free and Pro | Free clears three packs a day; Pro is unlimited | Every pack and count is visible to everyone |
| Price to test | $14.99 to $19.99 a year, or about $24.99 lifetime | Set in US dollars |
| Critique changes | All seven adopted | Local packs became US-tuned packs |

### Still open

- [ ] Apple developer account: individual, with a personal name as seller, or organization
- [ ] Launch storefronts: all at once, or English-speaking markets first and the EU later
- [ ] Google Play account type, decided when Android starts

The brief for the initial build is in [Build handoff](01-build-handoff.md).
