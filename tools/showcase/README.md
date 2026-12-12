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
npm run media:intro -- zh
npm run media:intro -- en
npm run media:install -- zh
npm run media:install -- en
npm run media:store -- zh
npm run media:store -- en
```

`media:demo` clicks through the demo page and writes `docs/<lang>/demo.mp4`, `demo.gif` and the feature
screenshots (`overview`, `photo`, `reply`, `video`, `boss`, `dark`, `web`). `media:intro` records the way in on a made-up social feed under a stand-in browser toolbar (the
toolbar button, the posts shrinking into mail, one mail opened, back to the feed) and writes
`docs/<lang>/intro.mp4`, `intro.gif` and `intro-vertical.mp4` (1080 × 1920, a line of text above and
below). The page's animations run slower while they play and are sped up again in the video, so the
move gets enough frames. `media:install` opens `chrome://extensions`
and writes `install-devmode.png`, `install-load.png` and `install-done.png` with the button to press
outlined and numbered. `media:store` writes the store images to `docs/store/` (five 1280 × 800
screenshots and a 440 × 280 promo tile per language, and a 300 × 300 logo); see
`docs/store-listing.md`. Raw frames go to `tools/showcase/out/`, which git ignores.

To preview the demo page by itself, serve the repo folder (for example `npx http-server .`) and open
`/tools/showcase/index.html?lang=en`. Add `&at=16:30` to set the clock, `#dark` for the dark theme,
`#web` for the web mail layout (both: `#dark-web`); the ` key shows the boss screen. Add `&intro` to
start on the made-up feed: the envelope button at the top right turns the mail view on and off.

If the mail view's class names change, update the selectors in `record.mjs`.
