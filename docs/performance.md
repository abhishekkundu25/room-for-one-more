# Lighter, and measured

Twelve ideas were built or tried one by one on 28 December 2026. Old means `5de3a23`, new means `0612e30`. Rules, prices, sizes, movement, faces and words did not change, and neither did a line of the jar, the juice or the faces.

## The result

A typical minute has 22 seconds of thinking, 20 of dropping, 6 of a float, 8 of the end screen and 4 of an open panel. All numbers are milliseconds in that minute, the middle of five rounds in turns.

| | Pictures | Graphics chip | Page | All processes of the browser |
|---|---|---|---|---|
| Phone, 390 × 844, 60 Hz | 3,359 → 2,294 (−32 %) | 16,314 → 4,482 (**−73 %**) | 4,100 → 2,837 (−31 %) | 19,047 → 13,489 (−29 %) |
| Phone, simulated 120 Hz | 6,705 → 4,045 (−40 %) | 18,926 → 8,045 (**−57 %**) | 4,285 → 3,513 (−18 %) | 19,254 → 17,117 (−11 %) |
| Desktop, 1440 × 900 at 2, 60 Hz | 3,359 → 2,455 (−27 %) | 18,207 → 12,461 (**−32 %**) | 4,245 → 3,059 (−28 %) | 19,751 → 15,283 (−23 %) |

| | Old | New |
|---|---|---|
| Loaded before one can play, packed | 267 kB | **141 kB** |
| First picture at 1.6 Mbit/s, 150 ms delay, processor 6 times slower | 2,162 ms | **1,171 ms** |
| First picture on this Mac, first visit / a game to go on with | 99 / 100 ms | 66 / 58 ms |
| Script memory after the start | 4.2 MB | 2.5 MB |
| One picture of a full jar, desktop | 3.27 ms | 1.76 ms |
| One picture of a full float, desktop | 4.29 ms | 2.41 ms |
| One picture of a full jar, phone (3 pixels to a point → 2) | 2.00 ms | 0.80 ms |

With the processor slowed 4 and 6 times both versions kept 60 pictures a second. The longest single one in a float at 6 times fell from 16.8 to 10.6 ms.

## How it was measured

Everything ran in headless Chromium 161 and WebKit 27.2 on an Apple M6 with 12 cores. `scripts/perf-build.mjs` builds two versions side by side, each with the same fixture. The other scripts then switch between them within one run.

- `perf-picture.mjs` compares 19 frozen moments and a long walk through a played game, pixel by pixel, and times 16 pictures in a row on the graphics chip. A build against itself differs by nothing in the picture and by 1 to 4 % in time.
- `perf-minute.mjs` plays the real page at the rhythm of a screen. The chip clocks down when it has little to do, so a lighter picture looks dearer here than it is. Desktop drops show it: 9 % less by this clock, 46 % less in a row.
- `perf-load.mjs` starts with empty caches and packed files. `perf-start.mjs` gives the shader compiler a number it has never seen. `perf-wake.mjs`, `perf-style.mjs` and `sound-rest.mjs` check the answer to a touch, the layouts of one identical float and the sleeping sound.

## The twelve ideas

| | Idea | | Before → after | For whom |
|---|---|---|---|---|
| 1 | Rest and pause | built `0672036` | Calm 60 → 30 pictures a second, settled end → 15, panels and album grid → 0. In a minute at 60 Hz 28 % fewer pictures and 18 % less graphics time, at 120 Hz 42 % and 33 % | everybody, most at 120 Hz |
| 2 | Glass and room | built `27feb19` | Full jar 3.04 → 1.86 ms on the desktop, 2.16 → 1.63 on a phone shape | everybody, most on wide screens |
| 3 | Jelly | mesh built `15d1e7f`, the rest dropped | 1,248 → 504 points: float −22 % on a phone shape, −19 % on the desktop | full jars and floats |
| 4 | No three.js | built `0612e30` | 269 → 141 kB, first picture 0.73 s earlier on a slow line, 15 % less work for the page in a float | first visits, slow phones |
| 5 | Shorter shaders, rare ones later | dropped | Loops made pictures 3 to 9 % dearer and compiling 2 % shorter | |
| 6 | Quality down and up | built `16346ab`, `0a888f9` | A slow device steps down after 45 pictures, also with one pixel to a point. Phones start at 2 pixels to a point: −47 % | slow devices, phones |
| 7 | Smaller passes | dropped | At most 3 % and mostly nothing | |
| 8 | Start | built `caf1012`, smaller portraits left out | First picture 266 ms earlier on a slow line. Letters cut during a float at 6 times: 30 → 0 ms | first visits, slow phones |
| 9 | Saving | built `d9a534f` | 391 → 142 writes and 5.3 → 1.9 MB in a game of 110 drops, at most 6 → 2 in a second | phones with slow storage |
| 10 | Sound at rest | built `96898fe` | Under a panel 14 → 2 ms of processor in a second. A muted game builds no voices | muted players, end screens |
| 11 | Layout and style | dropped | One layout instead of three for each gain: nothing. No `:has()`: within the scatter over 21 rounds | |
| 12 | Loops of jar, juice and faces | dropped | Reused pairs 0.005 ms, all others under 0.02 ms in real jars | |

### Where a threshold was missed, or a limit

- **Rest** had to save 25 % of the graphics time at 60 Hz and saved 18. The threshold was reckoned for 20 pictures a second, and 30 were chosen so that breath and dust stay soft. By count it is 28 % fewer pictures. After a move of the pointer the next picture came with the next refresh, 30 times of 30 in both browsers.
- **The mesh goes beyond 2 of 255.** Up to 4 % of the pixels of a full jar differ by more. They lie on the outlines, along the contacts between jellies, and inside, at the edges of reflections and fillings, all shifted by less than a pixel. Enlarged side by side the two look the same, also for the largest jelly and in the album. The comparison is `.builds/perf/mesh.png`, old on the left. Every other change to the picture at the same density stays within 1 of 255 in Chromium and 2 in WebKit, and the change to idea 4 is the same to the last bit in both.
- **In a float** saving fell by 49 % in bytes, just under the half that was asked. Over the whole game it is 64 %.

### Why the dropped ones were dropped

- **Jelly shader.** Skipping neighbours and fillings where they have no weight gave 0 to 2 %. Taking the values that are constant for a jelly out completely, a bound that no real version can reach, gave at most 1.6 %.
- **Shaders in two stages** would save 91 of 344 ms on a first visit. A saved game can go on with a splash or a float in its first second, so it cannot be promised that none meets a shader that is not ready.
- **Smaller passes.** Light at 256 instead of 384, juice at half size and clouds at 20 a second each changed the picture (up to 43, 159 and 12 of 255) and saved nothing that could be measured. Drawing the liquid only where it is wet kept the picture and saved 1 to 3 %.
- **The star that waits** costs about 26 ms of processor in a second for its shine. A layer or a wrapper of its own did not help, and a still star would be another picture.
- **Portraits at 144 pixels** would be softer beside the score on a phone with three pixels to a point. This was judged from the sizes, not tried.
- **Partial uploads**, part of idea 4, made two pictures in a row take twice as long, since the driver has to keep the rest of a vertex buffer. Those go up whole. The rows of the bodies go up in part, inside the new pass, at no cost.

## What one can see

- Dust, breath and blinking run at 30 pictures a second in a calm jar and at 15 on a settled end screen.
- On phones with three pixels to a point the outlines are a little coarser under a magnifying glass, and Save picture gives a picture two thirds as wide.
- A device that cannot keep up gets softer after a second or two, once nothing floats and the hand is still. After 20 good seconds the sharper step is tried once. If fewer pixels do not help, the sharp picture returns for good.
- After a crash without warning up to two seconds of points can be missing. Hiding or closing the page writes everything.

## What is dearest now

The shading of the jellies themselves, about half of a full float, and the room behind the glass on wide screens. On the page it is the styles and layouts of a float, about 0.2 ms a picture at 6 times. A waiting star keeps the page busy in a calm jar.

## What could not be measured here

- **Real phones and energy.** Milliseconds of chip and processor stand in for the battery. The gain on a chip with little memory bandwidth can be larger or smaller, also for ideas that gave nothing here.
- **Windows.** How long its compiler takes for the shaders is unknown, before and after. `gl.ts` has never run there.
- **A slow processor.** The slowdown of the test browser counts its own waiting as work and hardly shows in the time of the page, so only the longest picture and the rhythm say something.
- **A 120 Hz screen.** It was simulated with a timer. Whether every picture reaches the glass cannot be seen without one.
- **Graphics memory.** The buffers have the same sizes as before, apart from the canvas on phones with three pixels to a point, which has less than half the pixels.
