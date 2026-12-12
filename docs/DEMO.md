# Browser demo

A clickable version of the app that runs in a web browser, so the flow can be seen before
there is a development build on an iPhone. Chris asked for it on 2026-12-11 while the Apple
Developer membership was waiting for approval.

Link (private to Chris until shared): https://claude.ai/artifact/X56kCRM8SEvEjHQejZZWdc

## What is real and what is a stand-in

Real, the same code as the iPhone app:

- Every screen, button, text and layout in `src/app` and `src/components`
- Pack names, the order of packs, the report maths, keep and Select all, the review grid
- Brand colours, fonts, the mascot poses and its animated clips
- Word search: the word list, the search screen, typing a word, and the rules each word uses
- Snacks (packs), skipping, the "Up next" card, and the share text with session and since-install numbers

Stand-ins, web build only:

- The photo library is 124 drawn sample images in `assets/demo`. None comes from a real photo library.
  90 sit in junk packs; 34 (`other-NN`) are only found by word search, three of them carrots for the
  carrot easter egg.
- Each sample's labels and word flags are written by the drawing script, as the phone's scan would
  plausibly find them, not recognised from the image. Every ninth sample is dated today in an
  earlier year, so today's date has photos.
- The scan is a nine-second timer. Recognition, safety rails and age filters do not run.
- The iOS photo-access prompt, the delete confirmation, the share sheet and Settings are
  look-alikes drawn by the demo, each with a note under it.
- Deleting only hides the photos on the page. Restart brings them back.
- Since-install numbers start from the made-up library of 1,240 photos.

## Why it never ships in the iPhone app

The demo lives in files that end in `.web.ts`. Metro uses them only for the web build. The
iPhone build gets `src/features/demo/index.ts`, which is just `null`, so neither the stand-in
engine nor the sample images are in the app.

## Files

- `src/features/demo/index.web.ts`: puts the demo together
- `src/features/demo/engine.ts`: stand-in for the Swift module, same functions and events
- `src/features/demo/dialog.ts`, `Frame.tsx`: the look-alike iOS dialogs and the demo strip
- `src/features/demo/samples.ts`: list of sample images (made by the script below)
- `scripts/demo/make_sample_photos.py`: draws the sample images (needs Python with Pillow and numpy)
- `scripts/demo/build-web-demo.mjs`: builds the demo into `dist-demo/`

## Rebuilding

In the repo folder:

```
node scripts/demo/build-web-demo.mjs
```

That runs `npx expo export --platform web`, makes every path relative, and writes
`dist-demo/index.html` (the app in a phone frame on wide screens, full screen on phones).
Then publish the whole `dist-demo/` folder again to the same claude.ai page.

To redraw the sample images (only needed if the packs or words change; the first 90 images
come out the same every time):

```
python3 scripts/demo/make_sample_photos.py
```
