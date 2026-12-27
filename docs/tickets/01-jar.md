# 01 The soft jar

Real soft bodies in a flat jar, by a solver of our own. Start small and commit the simplest jar that keeps the contract **within your first hour**, since 02, 03 and 04 build on it. Then make it good.

- [ ] Each jelly is a ring of 24 points that keeps its area and wants back to its round shape (position based, small steps, or a better way that you can defend). It sags under its own weight, squeezes into gaps, wobbles two or three times after a landing and comes to rest. A large one wobbles slower than a small one.
- [ ] Jellies press on each other surface to surface, at rest there is no visible overlap and no visible gap. Friction, so that they stack, but they slide on glass and over the rim.
- [ ] Two alike that touch for 0.10 s melt: over 0.22 s they are drawn together, then one new body is born **in the outline of the two joined**, with their momentum and turn, and springs to its larger round shape. It pushes its neighbours away without ever throwing them out of the jar like a shot.
- [ ] Over the rim: a jelly whose middle is outside the glass is "out" and falls down beside the jar. The rim is round, so a jelly can hang on it and tip slowly. This moment is the drama of the game: slow, readable, sometimes it slides back in.
- [ ] `pull` for the secret: strands towards the place, then gone.
- [ ] Never: a jelly turned inside out, two that swap places, one through the glass, numbers that are not numbers, a pile that trembles for ever. A test plays 300 rough games of 150 drops at 3 seeds and dt from 1/144 to 1/20, and looks for all of these.
- [ ] Same seed and same calls give the same jar to the last digit, whatever the dt is, in Chrome and WebKit (no `Math.sin` and friends where it matters).
- [ ] No memory is made in `step`. Limits of the design, measured in Chrome and WebKit, also with the processor slowed four times.
- [ ] `docs/jar.md`: how it works in one page, and the few numbers that change how it feels, each with what it does.
