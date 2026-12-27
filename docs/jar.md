# How the jar gives way

The jar is one unit wide. A tick is 1/120 s. The jar carries fractional ticks forward. A seed gives a tiny sideways nudge on first contact to break the symmetry of a straight tower. The held skin lags behind the guide, but its centre drops on the guide.

## A tick

1. Gravity moves the centres. Two damped springs describe how much the skin stretches across and diagonally. Their sum gives each of 24 rotating rays its preferred length. Spin turns the rays by a small normalised rotation using only arithmetic and square roots.
2. Five passes of normal and friction impulses share the load by mass (radius squared). Each pair shares a contact plane. Glass is slippery, with a rounded end of radius 0.014. Crossing the inner edge above the rim commits the jelly to the fall. Drag on rising jellies and a half-radius limit on free recoil prevent launches.
3. The planes shorten the rays. The area of the polygon is proportional to the sum of products of adjacent lengths. Up to three passes expand the free rays to restore that sum. A bound on each correction protects a nearly trapped ring. Under extreme pressure the skin can temporarily lose area. The pressure feeds back into the next tick's contacts.
4. After 12 ticks touching, a pair draws together over 0.22 s. Rays from the shared middle trace the outermost intersections with both old polygons. The new jelly carries their mean velocity and spin including the motion about their middle. Its target area eases to the new size over 0.35 s with an 8.2% swell in radius midway. A finger cuts a curved dent into the same rays. Releasing it excites the springs.

## The feel

| Setting in the solver | Effect |
|---|---|
| Frequency 0.335 × √(0.1 / radius), damping 0.192 × frequency | Larger jellies ring more slowly. More damping shortens the tail. |
| Impact 0.119, floor lift 0.19 | Sets the splat and the rebound. The smallest reached 66% height and lifted 0.032. |
| Pair allowance 0.083 × combined radii | More gives broader faces. The floor allowance grows with size. |
| Wave transmission 0.65 | A pulse travels one contact every four ticks, losing 35% per hop. |
| Unrest below 0.047 for 42 ticks | Puts the pile to sleep. The hand stays active. |

Events are borrowed for the callback. Copy one before retaining it. Keep the entire save for exact continuation. A list of rings alone loads a static scene.

## Checks on this Mac

- `npx vitest run src/jar/index.test.ts` checks ten behaviours. `node scripts/jar-air.ts` integrates occupied area below y = 0.55 in 20 matched 16-body piles. Empty space fell from 13.82% at ac1e6e8 to 9.73% at 200924e. All settled without merges.
- Run `node scripts/jar-rough.ts N 100` with N equal to 0, 1 and 2. At 200924e all 300 games of 150 drops passed. The test continues after spills, clearing fallen bodies on the next hold. Across 1,010,916 observations at 20–144 Hz, no inversion, crossing, leak, non-finite number, spike or shot was observed. All slept within 6.35 s after the final drop.
- `node scripts/jar-browser.mjs` compares all array bytes and events at 20, 60 and 144 Hz. Chromium and WebKit matched. Each timing used three runs of 1,600 frames on a build, 60 active bodies, a wave reaching 52 at once. Median / p99 in ms were 0.1 / 0.2 in Chromium and 0.3 / 1.1 at 4× CPU slowdown. WebKit's 1 ms clock gave <1 / 1 both normally and with four jars together. WebKit offered no CPU throttle. Chromium heap growth over control was zero in 59 of 60 warmed 16-frame samples and 2,348 bytes once. This cannot prove zero allocations in all engines.
