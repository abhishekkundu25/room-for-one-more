# The page

Move over the glass and click, touch anywhere and release, or aim with the left and right arrows and press Space. R starts again in the same mode. M toggles all sound. Tab reaches the jar, shelf and settings, then the actions available in each. Escape closes either drawer. The keyboard focus ring follows the jelly in hand. Free and Today start immediately until the second drop and after the game ends. Switching during a longer run asks before discarding it.

A tap or Space while a jelly falls reserves the next drop at that spot for up to 600 ms. A gold ring around Next marks this one waiting drop. Another tap replaces it. A pause, restart, float or loss of focus cancels it. A merge after reloading a saved game can vibrate only after the first touch ends on this visit.

Next uses the jar’s scale where it fits. On portrait phones the title gives way to a larger preview after the first drop. On tighter screens all five diameters shrink in the same proportion. A tap on Again starts the new game immediately. For 0.35 seconds you can aim but a second tap cannot drop the first jelly. The old pile falls away during this time unless reduced motion is on. Only the new game sees input and scores.

The opening goal wraps between sentences on a narrow phone. The first score retires it. A discovery lasts one second and waits its turn if two arrive together. The game keeps going. Opening a drawer pauses play and stops the drawing. Any touch or key shows in the next frame, even when the jar is calm. A hidden tab cancels the frame request and starts again without counting the hidden time.

Only the rules decide when play is over. The page keeps stepping after the spill and after the result. The result shows the kinds in order, outlines the largest of this game and darkens those never made. On wide screens the camera can leave less space on one side, so the page measures the glass before placing the result. Save picture draws the current jar again before copying its pixels, since WebGL can discard them after a frame. Only Share can invoke the system share sheet.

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
node scripts/page.mjs revisit
```

The revisit check queues two matching drops 200 ms apart, reloads while the second falls and checks the score and a simulated vibration device. It also checks that the direct hit lesson appears once across reloads and tries both responses to the mode change. The script advances the browser frame callback in 50 ms steps to play whole games quickly. CSS animations, the audio device clock and system dialogs do not follow this clock. Use the runs for behaviour, not frame rate or judging chains from a still. Screenshots go to `.builds/04/`. The six-digit check changes the displayed total briefly after the game has finished. No test sends a file. The share method is replaced before the game loads.

Run `node scripts/page-art.mjs` after changes to colours or lighting. It uses the game renderer and the silent browser to print the portraits, home screen icons and preview in `public/`. Rebuild after printing.

## Observations

- All 16 games passed in one matrix on the page build with the final portraits. Each browser played once with taps and once with keys at 390 × 844, 844 × 390, 768 × 1024 and 1440 × 900. Each restarted, opened the shelf and settings and reloaded offline. Input to the first manually delivered frame of the new game took 1–20 ms including the browser driver. The packed game, small icon, portraits, manifest and worker totalled 189,621 bytes when gzipped individually. Install icons and the social preview are separate.
- The four desktop games were also resized to 1280 × 800 with a sample score of 123,456. The closest visible gap to the glass was about 64 CSS pixels across those screenshots.
- Separate checks on earlier builds included a sideways touch drag from outside the jar, mouse input, a simulated hidden document, and three old saves per browser. Saves from 40fb481 at 8, 25 and 40 drops all accepted the next drop after the radius change in 7bf01a4. The 40-drop pile completed another merge as it settled.
- The lowest contrast among the solid text and background pairs checked was 8.86 to 1 on the selected mode. Moving numbers use a dark halo. This does not measure every pixel over a moving jelly. A physical iPhone, real sharing and audible playback remain untested.

## The star

Tap the star beside Next, or press F or Up. It works while a jelly falls. The star spends on press so the last moment on the rim counts. A drag that began in the jar still belongs to the jar when released over the star. The reverse also holds. While the star waits each merge pays double. The first invitation waits for three ordinary pairs in the jar. The throw lesson ends when a jelly the player grabbed starts to melt with another. A finger already down when gravity returns cannot drop a jelly, and new taps and Space are ignored for 400 ms. The second star explains the bonus once. The rim shows how much time is left.

While floating, take a jelly with the mouse or use up to two fingers. The jar chooses the target for both the halo and the grab. Let go to throw. With keys, the ring starts near the centre. The arrows choose a neighbour and Space throws the selected jelly towards its nearest match, at most once every 0.45 seconds. A jelly with no match shivers. A throw can be blocked.

Each merge shows its base points and multiplier. A line explains the first direct ×3 once. A third match in a float has its own ×3 and does not trigger that line. The full award includes any extra chain points. During a float the growing number counts merges. When gravity returns, the whole sum including any clear bonus moves into the score. With reduced motion the sum stays still and fades.

On a wide screen praise appears beside the glass. On phones the words take turns with completed feats if they need the same space. The next feat appears at the end. The gap to the best appears only from 60% of the best onwards. Reduced motion skips star rocking, stretching letters and flying gains.

Run the two browser checks for the star against the build above with `node scripts/page.mjs star`. They use a repeatable game to earn a star, finish a drag on it, spend it by touch while a jelly falls, throw with keys, check the growing count and watch the sum enter the score. They also check the size of Next at 320 × 568. The input and replay tests run with `npx vitest run src/page/hand.test.ts src/page/pour.test.ts src/page/star.test.ts`.

## Waking up

The sleeping glass and the delayed hint are in the HTML. Light counts completed work, with one step each for the code and styles, sound setup, decoded portraits and first drawn frame, and ten for graphics preparation. These are milestones, not a time estimate. The browser learns of the code, the styles and the portraits from the head of the page. The sound opens while the graphics compile, and the letters for praise are cut afterwards, one at a time. On the first visit the hop ends with the pixels and position of the real hand. Input or resizing ends it early. Repeat visits, restored games and reduced motion skip the hop.

For the slow start and recovery checks, use the following build and preview, then run `node scripts/page-load.mjs` in another shell.

```sh
npx vite build --outDir .builds/22/site --emptyOutDir
npx vite preview --outDir .builds/22/site --port 5920 --strictPort
```

The test holds back the main download until the hint appears. Chromium runs with sixfold CPU throttling. WebKit has no equivalent setting, so the test occupies its main thread for 50 ms out of every 60 ms during startup. Both checks save strips in `.builds/22/` and exercise reduced motion and retries after failed script requests and an unavailable WebGL context.

## Family album

The shelf button opens the album. A sleeping shadow stays unnamed until the player drops or makes that kind. Guests join when first held, including those met in earlier games. The album reads the same two bits as the guest lessons. Both guests borrow the second kind’s size and Gold keeps its blue centre.

Selecting a portrait pauses the game and reuses the canvas for one jelly. Its own jar handles fingertip pressure. The face follows its own clock. Press, drag or use Space on the focused portrait. Album returns focus to the selected jelly. Escape, the close button or a tap outside returns to the game.

Run `node scripts/page-album.mjs` against the same preview as the loading check. It opens the album while a match is falling and checks the score after play resumes. A second run with every discovery in the save checks all thirteen portraits and four phone layouts. Use `node scripts/page-art.mjs --strip` to update only the small pictures.

## Cloudburst

The rules send the one-time lesson, the quarter-second pause, the gain and the word. During the pause the hand stays still. A tap or Space reserves one drop at the chosen spot. A later tap replaces it. A star pressed in that interval starts a float after the burst and takes priority over the drop. The page keeps drawing at full speed through the pause and payout. With reduced motion the sum fades in place.

Run `node scripts/page-burst.mjs` against the page preview on port 5740. It writes `.builds/04/ripe.json`, a save with Cloud Nine at eleven drops, and checks a separate save at eight. In each browser it plays through the burst, queues two taps, checks the single drop and the score, and continues to the spill and restart. A second pass presses the star with reduced motion. The numbered pictures are milliseconds from the burst, with the page animations and jar advanced together in 50 ms steps.
