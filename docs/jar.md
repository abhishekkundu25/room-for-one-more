# How the jar gives way

The jar is one unit wide. A tick is 1/120 s. The jar carries fractional ticks forward. A seed gives a tiny sideways nudge on first contact to break the symmetry of a straight tower. The held skin lags behind the guide, but its centre drops on the guide.

## A tick

1. Gravity moves the centres. Two damped springs describe how much the skin stretches across and diagonally. Their sum gives each of 24 rotating rays its preferred length. Spin turns the rays by a small normalised rotation using only arithmetic and square roots.
2. Five passes of normal and friction impulses share the load by mass (radius squared). Each pair shares a contact plane. Glass is slippery, with a rounded end of radius 0.014. A free jelly that crosses the inner edge above the rim falls out. Drag on rising jellies and a half-radius limit on free recoil prevent launches.
3. The planes shorten the rays. The area of the polygon is proportional to the sum of products of adjacent lengths. Up to three passes expand the free rays to restore that sum. A bound on each correction protects a nearly trapped ring. Under extreme pressure the skin can temporarily lose area. The pressure feeds back into the next tick's contacts.
4. A pair starts melting after 12 ticks of contact. Five ticks apart erase one tick together. If either jelly reaches the rim under gravity, the first touch counts. For the 0.22 s melt both centres can reach the lip and neither can leave. Rays from the shared middle trace the outermost intersections with both old polygons. The new jelly carries their mean velocity and spin including the motion about their middle. Its target area eases to the new size over 0.35 s with an 8.2% swell in radius midway. A finger cuts a curved dent into the same rays. Releasing it excites the springs.

## The feel

| Setting in the solver | Effect |
|---|---|
| Frequency 0.335 × √(0.1 / radius), damping 0.192 × frequency | Larger jellies ring more slowly. More damping shortens the tail. |
| Impact 0.119, floor lift 0.19 | Sets the splat and the rebound. The smallest reached 66% height and lifted 0.032. |
| Pair allowance 0.083 × combined radii | More gives broader faces. The floor allowance grows with size. |
| Lip drag during a chain and for 0.4 s afterwards, up to 2.5 s total | Outward speed falls with the square of the remaining distance to the lip. Gravity and inward motion stay free. |
| Wave transmission 0.65 | A pulse travels one contact every four ticks, losing 35% per hop. |
| Unrest below 0.047 for 42 ticks | Puts the pile to sleep. The hand stays active. |

Events are borrowed for the callback. Copy one before retaining it. Keep the entire save for exact continuation. A list of rings alone loads a static scene.

## Before float

- `node scripts/jar-air.ts` integrates occupied area below y = 0.55 in 20 matched 16-body piles. Empty space fell from 13.82% at ac1e6e8 to 9.73% at 200924e. All settled without merges.
- Run `node scripts/jar-rough.ts N 100` with N equal to 0, 1 and 2. At 200924e all 300 games of 150 drops passed. The test continues after spills, clearing fallen bodies on the next hold. Across 1,010,916 observations at 20–144 Hz, no inversion, crossing, leak, non-finite number, spike or shot was observed. All slept within 6.35 s after the final drop.
- `node scripts/jar-browser.mjs` compares all array bytes and events at 20, 60 and 144 Hz. Chromium and WebKit matched. Each timing used three runs of 1,600 frames on a build, 60 active bodies, a wave reaching 52 at once. Median / p99 in ms were 0.1 / 0.2 in Chromium and 0.3 / 1.1 at 4× CPU slowdown. WebKit's 1 ms clock gave <1 / 1 both normally and with four jars together. WebKit offered no CPU throttle. Chromium heap growth over control was zero in 59 of 60 warmed 16-frame samples and 2,348 bytes once. This cannot prove zero allocations in all engines.

## Float and juice

The pile parts for 0.70 s, then circulates below y = 1.60. Each of two fingers pulls a soft band at up to 4.8 widths/s, less under pressure. A throw gets 0.6 s of help approaching a match. Nine contact passes keep fast throws apart. On return the sides stay closed for at least 2 s and until unrest falls below 0.15. Saves include the bands and guests.

Under gravity a jelly squeezed on both sides over a hollow can narrow its shoulders after 0.2 s. It needs clear space under the middle and gets one attempt until it falls again faster than half a width per second. Its own rebound used to restart the squeeze between two supports. In the reconstructed arch, the orange holds for about a second, slips into the hollow by three seconds and lets the blues meet. A rounded fingertip spreads a poke across the skin.

Juice takes 60 steps/s in its own 600 slots. Nearby drops share velocity and pull into threads. They slide over the actual rings without pushing back. The shallow pool lifts with the jar and drains within five seconds. Picture and sound can use `splashes(event, floating)`. The meter fills independently.

### Checks at 521567c

- `npx vitest run src/jar/index.test.ts src/juice/index.test.ts` passed 20 tests. At 521567c, adding `--float` to the three rough runs above gave 45,000 drops, 1,322 floats, 49,837 drags and 2,266,479 observations. No faults, shots from low down or spills during protection. All piles slept within 6.25 s after the last drop.
- `node scripts/jar-throws.ts` tried each direction from the same save in 25 jars of 25. A flick reached the intended mate from at least one end for 339/375 pairs within 0.6 width and 558/1,061 overall. Other jellies intercept long throws. In 1,449/2,122 throws the thrown jelly found a match.
- `node scripts/jar-juice.ts` counted each merge in isolation in ten complete careful games. Of 1,198 merges, 114 splashed (9.52%). Kind 7 and up accounted for 46, timely gold for another 32 and fourth merges outside float for 36. Fifteen splashes occurred during float.
- `node scripts/jar-browser.mjs --float` matched jar bytes and events at all three rates in Chromium 161 and WebKit 27.2. Three built runs of 1,600 frames each used 60 moving jellies, two fingers and 600 drops. No merges occurred during timing. Chromium median / p99 in ms was 0.1 / 0.2 for the jar and 0.1–0.2 / 0.3 for juice. At 4× slowdown these rose to 0.5 / 1.1 and 0.7 / 1.2–1.3. Juice missed 0.5 ms under slowdown. WebKit averaged 0.108–0.128 ms for juice. Its 1 ms clock cannot resolve a 0.5 ms p99. All 60 warmed eight-frame Chromium samples showed zero heap growth over control for both steps together. This covers steady motion only.

### Rim checks at 0651290

- The same 80 games aimed at a mate ended near an unmatched jelly of the same kind 15 times before and once after. The check counts ring points within 0.02 width in the last 1.5 seconds. The remaining pair had a visible gap at the glass.
- All 24 jar and juice tests passed. The three rough runs passed both ways, 45,000 ordinary drops and 45,000 with 1,357 floats. The slowest pile slept after 7.75 s. A sustained chain test kept adding melts past 2.5 s and the jelly tipped out on tick 310.
- The float replay matched in both browsers at all three rates. Chromium jar p99 was 0.2 ms and 1.0–1.1 ms at 4× slowdown. Of 60 heap samples, 59 showed no growth over control. One at 4× showed 14,232 bytes.

### Larger radii at 70a85a9

With radii from 0.066 to 0.327 a fresh merge can reach both walls during its swell. Both now constrain the ring. After 42 ticks below 0.07 unrest, a jelly compressed by at least 10% against both the floor and a side loses 15% of its vertical speed each tick instead of 8%. This stopped a persistent vibration in the corner. The saved pile slept after 2.49 s.

All 26 tests passed. The rough runs passed for 45,000 ordinary drops and 45,000 with 1,414 floats. The longest waits for sleep were 7.60 s and 7.25 s respectively. Both replays matched in Chromium and WebKit at 20, 60 and 144 Hz. The air fixture now uses kinds 1–4 so all 20 piles can settle intact. Their 10.87% empty space is a fresh baseline.

## Ripening and the burst

The rules advance `ripe` by drops. The jar saves it with the motion of each body. Older saves start at zero. From 9/12 on, two fading oscillations pass around the skin every 1.65 s, shortening to 0.90 s at full ripeness. The phase comes from the saved age. At rest only the ripe ring moves, constrained by the same contact planes, without waking the pile or changing its recorded height.

`burst(slot)` removes the largest jelly and sends a squeeze through the pile. The outward push peaks at 0.24 widths/s and falls to zero at 1.25 times the sum of the radii. The same two-second protection as after a float applies. Deliver the event to the juice before reusing the slot. It reads the last outline there.

Of the 600 drops, 120 leave the whole outline to wet the neighbours. Another 480 form six fans on the near glass (`juice.front` is 1). Each fans out into three to five fingers of different lengths. Thick tips run faster than the thin trails, and the last beads drain with the pool by 5.85 s.

### Checks at 300647f

- `node scripts/jar-rough.ts 0 1000 --burst` filled jars by dropping different sizes, including the largest at a random turn. Of 1,541 starts, 1,000 settled without a spill at 90–100% of rim height. Every burst counted. Across 345,840 observations at 120 Hz, no crossing, inversion, leak or spill occurred through sleep, including the two protected seconds. The slowest pile slept in 9.07 s.
- All 30 tests passed. The three ordinary rough runs and the three with floats passed again, 45,000 drops each way, 1,383 floats, longest wait 8.10 s. In a separate check of 60 seeds with five neighbours, every neighbour had a drop over or against it by centre distance within one radius plus a drop radius. This includes the near glass. After 2 s, 409–474 drops remained above y = 0.12. The last drained on frame 351 in every run.
- Both versions of `node scripts/jar-browser.mjs` matched every recorded jar byte and event in Chromium 161 and WebKit 27.2 at 20, 60 and 144 Hz, including saves during ripening. The float run also compared juice bytes on identical 60 Hz inputs. Different frame rates can give the liquid different moving outlines.
- At 60 moving jellies, Chromium jar median / p99 was 0.1 / 0.2–0.3 ms and 0.5–0.6 / 1.1–1.2 ms at 4× slowdown. WebKit p99 was 1 ms, also with four jars together. In 179 of 180 warmed Chromium samples, step heap growth over control was zero. One float sample grew by 13,584 bytes, so zero allocation remains unproved.
- Across two builds, each timing five complete bursts after warmup (1,800 frames), Chromium juice median / p99 was 0.1 / 0.2–0.3 ms. At 4× slowdown it was 0.3–0.4 / 1.1 ms, above the 0.5 ms goal at p99. The 600-drop float reached 1.3 ms at p99 under slowdown. WebKit averaged 0.090–0.097 ms during bursts. Its 1 ms clock cannot resolve the goal and it offers no CPU throttle. These are solver times only.
