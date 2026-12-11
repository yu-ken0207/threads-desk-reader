# Showcase: the demo video and screenshots

These scripts make every picture in the main README, so they can be redone whenever the look changes.
Nothing here touches Threads: the demo page (`index.html`) runs the extension's real mail view on
made-up posts, and the photos and video in `media/` are generated images.

## What you need

- Node.js and `npm install` in the repo folder
- Google Chrome, for the demo recording
- Playwright's Chromium, for the install screenshots: `npx playwright-core install chromium`
  (or point `CHROMIUM` at any Chromium build). Chrome itself no longer loads an unpacked extension from
  the command line.
- ffmpeg on the PATH (or set `FFMPEG` to its path)

## Run

```
npm run media:demo -- zh
npm run media:demo -- en
npm run media:install -- zh
npm run media:install -- en
```

`media:demo` clicks through the demo page and writes `docs/<lang>/demo.mp4`, `demo.gif` and the feature
screenshots (`overview`, `photo`, `reply`, `video`, `boss`, `dark`). `media:install` opens `chrome://extensions`
and writes `install-devmode.png`, `install-load.png` and `install-done.png` with the button to press
outlined and numbered. Raw frames go to `tools/showcase/out/`, which git ignores.

To preview the demo page by itself, serve the repo folder (for example `npx http-server .`) and open
`/tools/showcase/index.html?lang=en`. Add `#dark` for the dark theme; the ` key shows the boss screen.

If the mail view's class names change, update the selectors in `record.mjs`.
