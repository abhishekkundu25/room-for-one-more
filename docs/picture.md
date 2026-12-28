# Shader agreement for 06

`src/picture/kinds/inside.ts` exports `INSIDE`, a GLSL ES 3.00 string defining

```glsl
vec3 insideJelly(vec3 color, vec3 p, vec3 normal, float style, vec3 tint, float seed, float time);
```

Return the body colour with inclusions, before eyes and highlights. Both colours are display RGB from 0 to 1. In the local rotating disc, p.xy is measured in rest radii and p.z gives the depth of the front surface from its centre. The normal is a unit vector in those axes, z towards us, y up. Style is the float index in none, seeds, bubbles, flakes, swirl, core, layers and Wild. Wild takes the next kind from its mate. For Gold, add 8 to the original style. Its colour and filling show through a narrow ring of gold leaf. Seed stays between 0 and 1 and time is in seconds.

## Preparing the first frame

Before play, await `picture.prepare?.(told)`. The first eight tenths count completed shader programs. All eight start to compile as soon as the picture is made, side by side where `KHR_parallel_shader_compile` is available. The ninth tenth is the submission of a 96 × 160 offscreen frame with a ripe body, a merge wave, Float, the syrup refraction and glass beads. The last tenth waits until the GPU has finished it. The page can resize the canvas during preparation.

## Drawing less

`calm` says that no skin moved and no face acted in the last 0.15 seconds, and that no effect runs. The page then draws 30 pictures a second, or 15 after the end. The jar's soft light and the rows of the bodies are only sent again when they have changed.

The room and the back glass skip what does not show at a pixel. The front pane is a rectangle around the glass, widened for the aiming arc, the spark and the bands, and the whole screen for a wave, an impact or the secret. A new effect in `glass.glsl` has to fit `fitPane` in `stage.ts`.

`src/picture/gl.ts` is all there is between the shaders and WebGL 2. Each texture has a unit for itself and shaders find it by its name. Bind the next target before sending rows, and send buffers whole. Doing either differently made the graphics chip take twice as long between two pictures without a pause. After a lost context everything is made again from memory.

## Faces and album

The jar supplies the entire outline. The CPU combines the lid opening with the squint and eye size with surprise. That leaves two channels for lid slope and wink. One extra texel per jelly carries mouth visibility, smile, gape and warmth. Eye glints, suspended details and the glass lip soften near the face. A chin close to a contact bends inward with the skin. Cheeks pick up the jelly’s colour and the light passing through it.

Call `portrait(dt, jellies, faces, x, y, r)` with one jelly in slot zero. All three measurements are CSS pixels. The close-up reuses the canvas, light buffers and programs. The camera and effect clocks of the paused game stay in place. The test compares the game pixels before and after drawing a portrait.

## Frame and hand

`Frame.fit` reserves 100 CSS px above the held jelly and 60 below the foot in portrait, 8 and 26 in landscape. Use `onScreen` for labels and `jarX` for aim. The view can widen for a spill and rise if the pile lifts the hand. Lean moves the glass and the front of each dome but leaves the contact plane fixed. The guide sweeps the held radius against each edge of the current rings. The beam follows the true aim, the short arc shows where the lower surface would sit, and only the first jelly touched catches light on its shoulder. A pile that shifts during the fall can change where the jelly lands.

## Drawing the jar

1. One instanced pass into two 384-square buffers gives a soft light field and sharper silhouettes for refraction. Both use the same ring spline as the body. A sample above each body estimates how much the pile shades it. The silhouette across its edge supplies a neighbour's colour.
2. When there is juice, add the mass and colour of up to 600 drops to a 640 × 1088 texture. It reaches 1.7 jar widths above the foot. Fast drops stretch along the flow, slow ones spread against the floor and walls. Above the rim each drop thins and fades before reaching the sides or top of the field. The texture uses half floats when supported and bytes otherwise.
3. Draw the room, table and back glass. In Float, shade the clouds at a quarter of each screen dimension and draw the stars at full resolution. Two heights in the light field feed the pool on the stone. Tilt and stretch from the ring move both the pool and the light inside the jelly.
4. One instanced mesh draws every body. A row of float texels holds each ring and its appearance. A cubic B-spline through 24 controls defines a dome of nine rings, with 24 points in the middle and 96 at the edge. Under pressure its depth increases. A rib's contribution to curvature grows with the square of its frequency, so its silhouette amplitude falls accordingly. The tangent steers the reflection. The same mesh, program and texture count serve every Look. Interior styles branch, so their individual operations can differ.
5. Shade the liquid after the bodies. The slope of the combined mass gives a single curved reflection where streams meet. The film thins over a jelly so its face stays visible.
6. Draw the foreground reflections, front lip, aiming glow and the secret. A point of light carries each increase in charge to the rim. A merge of kind 7 or higher sends a ring of colour through the pile.
7. The juice solver and the beads on the front glass share `splashes`. Large pairs (kind 7 and up), Gold and the fourth merge in a chain outside Float can splash. A Gold merge that also qualifies by chain gets a single spray. Landings stay dry.

In Float the hand lifts away, the rim shows the remaining time and the camera opens once to a fixed height of 1.66. The lip dims over faces. Pass the hovered slot as the optional fifth argument to `draw`, or −1 for none. The jar supplies two independent bands from the grabbed bodies to the fingers. The light beats for the last 1.5 seconds. The sky draws in just before gravity returns, then the camera dips and the foot flashes warm. Reduced motion keeps the countdown and grips, replaces the beat with a steady colour and suppresses camera lean, drift, beads, travelling spark, wave and impact.

The held body and eyes follow the ring centre. The eyes and the landing light share the point predicted from the true aim. When a finger presses deep into the ring after the game, the short radii give the direction of the dent. The face moves away from the dent while the eyes keep looking towards the finger.

When two melt, the next material spreads from the neck. Both skins see the same new filling in coordinates measured from their midpoint. The shape of that shared disc comes from the two radii and the separation. The solver takes over with the actual joined ring at birth. An intervening birth in a chain can change the predicted seed of the inclusions.

## Cloud Nine

The band speeds up with the share of drops. Its clock picks up at the old phase each time. Until there is a match the row has no use for a second filling, so its four values carry speed, offset, the stage of opening and the negative share. The colour and rising bubbles move with shader time alone. The jar supplies the shiver. During the breath the band stops and the face dissolves in the last 50 ms. The final ring stays in one spare row for up to 0.2 s as the skin opens. Only the living bodies cast light.

The sign of each drop’s radius in the vertex buffer distinguishes syrup on the near glass. These drops trail down the pane. Both kinds contribute to one mass field. Only during the burst, the liquid pass reads a 512 × 870 copy of the scene behind the jar, bending the view according to the local slope. The extra colour buffer takes 1,781,760 bytes. A slow swell lifts the pool at the walls and the upper edge catches the light. The buffer is allocated once. Opening the album suspends the effect.

### Checks on the burst

Run `node scripts/picture.mjs ripe check motion peak bench` and repeat with `webkit`. The `ripe` option puts pictures in `.builds/ripe/`. The phone and desktop strips are `ripe.png` and `desk.png`. The last six frames of the breath and the first two of the burst are in `smile.png`. Compare the edge of the pool every quarter second in `meniscus.png`. The scene uses a scripted pile, the real jar, faces and syrup, and fixed steps of 1/60 s. Twelve draws of an otherwise motionless ripe jelly stayed calm without any texture uploads. No new programs linked after preparation.

At a drawing size of 2880 × 1800 on this Mac, the six seconds of drainage took 360 animation callbacks in each browser. None exceeded 25 ms. Chromium reported a median GPU time of 3.319 ms, p99 of 8.158 ms and a peak of 9.716 ms. **20 of 360 samples exceeded 6 ms.** WebKit had no GPU timer. Neither test measures a physical display.

In the stress scene, 60 stationary bodies sit behind the 600 drops held at frame 18. Each of 11 batches draws 16 frames with a fresh wave. The Chromium GPU timer gave a median of 5.196 ms per frame. The slowest batch was 5.924 ms, and a previous run reached 6.367 ms. Elapsed time including one readback per batch was 2.34 ms per frame in Chromium and 2.38 ms in WebKit at the median. The discrepancy between the timer and elapsed time persisted with a full-size copy. The scaled copy uses less memory. On ordinary scenes, 11 pairs of 16 frames alternating with the renderer at `0612e30` gave median GPU increases of 0.037 ms with 60 bodies and 0.024 ms in Float.

## Other checks

Run each separately on port 5730. Pictures land in `.builds/20/`.

```sh
node scripts/picture.mjs check motion peak faces bench
node scripts/picture.mjs webkit check motion peak faces bench
node scripts/picture-game.mjs
```

The first two build the picture fixture. They check the aim round trip and framing at 320 × 568, 568 × 320, 390 × 844, 844 × 390, 1440 × 900 and 1920 × 800. They check the rings of the largest playable hand and the largest kind, then follow a throw to verify that the rim stays fixed throughout Float. Both browsers restored a forced context loss and kept the hand clear over a fresh splash. The test samples the hand before and after adding juice at the bottom of the jar. Both kept the picture still after a simulated hard landing with reduced motion enabled and mapped the coordinates of a press back to the same point during a spill.

The same 22 bodies after 70 drops appear in `high.png` at density 2 and `low.png` at density 1. The glass and small highlights lose sharpness at density 1. The two images use the same geometry, light fields and effects. The largest shader passed to WebGL measured 17,936 characters and the largest linked program used four samplers. The vertex shader reads the body data with texelFetch. There is no shadow map, textureLod or uniform block. Windows hardware was unavailable.

At 1440 × 900 with density 2, the Chromium GPU timer gave 2.838 ms per frame at the median and 2.921 ms in the slowest batch on this Mac. Each of the 11 batches drew 16 frames of Float with 60 stationary bodies, both grips, 600 drops and a kind 7 merge at the start of each batch. This measures rendering alone. WebKit exposed no GPU timer. Its median elapsed time including one readback per batch was 2.75 ms per frame. Resolution starts at device density up to 5.2 million pixels, on touch devices at no more than 2. See `src/picture/pace.ts` for how it follows the speed of the device.

To isolate the cost of the expressions, two builds in the same Chromium page alternated the body code from 78c6fb7 and the new code. Across 11 pairs of 16 frames with all 60 faces acting, the median paired increase was 0.071 ms of GPU time. With three acting it was 0.024 ms. Packing the 60 bodies took 0.013 to 0.014 ms per update in both builds, measured in 11 batches of 400. These numbers exclude character direction and simulation.

`phone.png` and `album.png` show all thirteen in five poses. The same sheets in grey have the suffix `-grey`. The four `crowd` frames put simultaneous expressions on a real pile held still for inspection. The lit tip of the meter crosses a smile. In both browsers the brightest channel among 154 dark mouth pixels was 52 out of 255 with the meter on.

Compare `aim-left.png` and `aim-right.png` for a 10 CSS px change in aim at phone size. In `gold.png` each ordinary kind sits beside its gilded twin. The spray check compares the sky pixel for pixel with and without drops trapped at the sides above the rim.

The strips use the actual jar and liquid with scripted starting positions, meter changes and Float timing. Compare `ordinary.png`, `splash.png` (Gold) and `great.png` (kind 7). The full Float, the return of gravity and the last film on the glass are in `float.png`, `bang.png` and `pool.png`.

The third script builds and plays the page over localhost with synthetic pointer movement and space presses in muted headless Chromium. It spends the first star if it gets one and then aims at the right edge. In one full game with one Float, 0 of 1,857 animation intervals exceeded 25 ms. After the opening animation the script checked a pixel in the held jelly 1,439 ms after navigation. Its HTML, assets, icon, manifest and worker totalled 277,578 bytes gzipped. The measurement excludes network delay beyond localhost. Frame callbacks measure browser pacing. Physical display timing was unavailable.
