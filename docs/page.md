# The page

Move over the glass and click, touch anywhere and release, or aim with the left and right arrows and press Space. R starts again in the same mode. M toggles all sound. Tab reaches the jar, shelf and settings, then the actions available in each. Escape closes either drawer. Free and Today take effect with New game.

The opening goal wraps between sentences on a narrow phone. The first score retires it. A discovery lasts one second and waits its turn if two arrive together. The game keeps going. Opening a drawer pauses play. A hidden tab cancels the frame request and starts again without counting the hidden time.

Only the rules decide when play is over. The page keeps stepping after the spill and after the result. On wide screens the camera can leave less space on one side, so the page measures the glass before placing the result. Save picture draws the current jar again before copying its pixels, since WebGL can discard them after a frame. Only Share can invoke the system share sheet.

## Reproduce the checks

From the project root, build and serve on the reserved port.

```sh
npx tsc --noEmit
npx vite build --outDir .builds/04/site --emptyOutDir
npx vite preview --outDir .builds/04/site --port 5740 --strictPort
```

In a second shell, run either group or pass one name such as `webkit-390-touch`.

```sh
node scripts/page.mjs 390- 844-
node scripts/page.mjs 768- 1440-
```

The script advances the browser frame callback in 50 ms steps to play whole games quickly. CSS animations, the audio device clock and system dialogs do not follow this clock. Use the runs for behaviour, not frame rate or judging chains from a still. Screenshots go to `.builds/04/`. The six-digit check changes the displayed total briefly after the game has finished. No test sends a file. The share method is replaced before the game loads.

Run `node scripts/page-art.mjs` after changes to colours or lighting. It uses the game renderer and the silent browser to print the portraits, home screen icons and preview in `public/`. Rebuild after printing.

## Observations

- All 16 games passed in one matrix on the page build with the final portraits. Each browser played once with taps and once with keys at 390 × 844, 844 × 390, 768 × 1024 and 1440 × 900. Each restarted, opened the shelf and settings and reloaded offline. Input to the first manually delivered frame of the new game took 1–20 ms including the browser driver. The packed game, small icon, portraits, manifest and worker totalled 189,621 bytes when gzipped individually. Install icons and the social preview are separate.
- The four desktop games were also resized to 1280 × 800 with a sample score of 123,456. The closest visible gap to the glass was about 64 CSS pixels across those screenshots.
- Separate checks on earlier builds included a sideways touch drag from outside the jar, mouse input, a simulated hidden document, and three old saves per browser. Saves from 40fb481 at 8, 25 and 40 drops all accepted the next drop after the radius change in 7bf01a4. The 40-drop pile completed another merge as it settled.
- The lowest contrast among the solid text and background pairs checked was 8.86 to 1 on the selected mode. Moving numbers use a dark halo. This does not measure every pixel over a moving jelly. A physical iPhone, real sharing and audible playback remain untested.
