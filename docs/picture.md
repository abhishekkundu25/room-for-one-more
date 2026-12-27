# Shader agreement for 06

`src/picture/kinds/inside.ts` exports `INSIDE`, a GLSL ES 3.00 string defining

```glsl
vec3 insideJelly(vec3 color, vec3 p, vec3 normal, float style, vec3 tint, float seed, float time);
```

Return the body colour with inclusions, before eyes and highlights. Both colours are display RGB from 0 to 1. In the local rotating disc, p.xy is measured in rest radii and p.z gives the depth of the front surface from its centre. The normal is a unit vector in those axes, z towards us, y up. Style is the float index in none, seeds, bubbles, flakes, swirl, core, layers. Seed stays between 0 and 1 and time is in seconds.

## Frame and hand

`Frame.fit` reserves 100 CSS px above the held jelly and 60 below the foot in portrait, 8 and 26 in landscape. Use `onScreen` for labels and `jarX` for aim. The view can widen for a spill and rise if the pile lifts the hand. Lean moves the glass and the front of each dome but leaves the contact plane fixed. The light shows first contact against the current ring samples. A pile that shifts during the fall can change where the jelly lands.

## Drawing the jar

1. One instanced pass into two 384-square buffers gives a soft light field and sharper silhouettes for refraction. Both use the same ring spline as the body. A sample above each body estimates how much the pile shades it. The silhouette across its edge supplies a neighbour's colour.
2. Draw the room, table and back glass. Two heights in the light field feed the pool on the stone. Tilt and stretch from the ring move both the pool and the light inside the jelly.
3. One instanced mesh draws every body. A row of float texels holds each ring and its appearance. A cubic B-spline through 24 controls defines a dome with 96 meridians and 12 bands. Under pressure its depth increases. A rib's contribution to curvature grows with the square of its frequency, so its silhouette amplitude falls accordingly. The tangent steers the reflection. The same mesh, program and texture count serve every Look. Interior styles branch, so their individual operations can differ.
4. Draw the foreground reflections, front lip, aiming glow and the secret.
5. For two seconds after a hard landing or a birth, draw up to 24 beads in one batch. Each flies for about a tenth of a second, sticks to the glass, slides down and fades. Reduced motion stops the room drift and camera lean and hides the beads.

The held body and eyes follow the ring centre. The eyes and the landing light share the point predicted from the true aim. When a finger presses deep into the ring after the game, the short radii give the direction of the dent. The face moves away from the dent while the eyes keep looking towards the finger.

When two melt, the next material spreads from the neck. Both skins see the same new filling in coordinates measured from their midpoint. The shape of that shared disc comes from the two radii and the separation. The solver takes over with the actual joined ring at birth. An intervening birth in a chain can change the predicted seed of the inclusions.

## Checks

Run each separately on port 5730. Pictures land in `.builds/08/`.

```sh
node scripts/picture.mjs check motion bench
node scripts/picture.mjs webkit check motion bench
node scripts/picture-game.mjs
```

The first two build the picture fixture. They check the aim round trip and framing at 390 × 844, 844 × 390, 1440 × 900 and 1920 × 800. Both browsers restored a forced context loss and drew the hand again. Both kept the picture still after a simulated hard landing with reduced motion enabled and mapped the coordinates of a press back to the same point during a spill.

The same 26 bodies after 39 drops appear in `high.png` at density 2 and `low.png` at density 1. The glass and small highlights lose sharpness at density 1. The two images use the same geometry, light fields and effects. The largest shader passed to WebGL measured 11,727 characters and the largest linked program used three samplers. The vertex shader reads the body data with texelFetch. There is no shadow map, textureLod or uniform block. Windows hardware was unavailable.

At 1440 × 900 with density 2, the Chromium GPU timer gave 2.792 ms per frame at the median and 2.800 ms in the slowest batch on this Mac. Each of the 11 batches drew 60 stationary bodies 16 times, with a hard landing event at the start of each batch. WebKit exposed no GPU timer. Its median elapsed time including one readback per batch was 2.56 ms per frame. Resolution starts at device density up to 5.2 million pixels. Nine intervals over 25 ms in 90 frames lower density by a quarter down to 1. A resize re-evaluates it.

The third script builds and plays the page over localhost with synthetic pointer movement and space presses in muted headless Chromium. In one full game, 0 of 1,982 animation intervals exceeded 25 ms. The script checked a pixel in the held jelly 173 ms after navigation. Its HTML, assets, icon, manifest and worker totalled 196,399 bytes gzipped. The measurement excludes network delay beyond localhost. Frame callbacks measure browser pacing. Physical display timing was unavailable.
