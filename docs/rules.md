# Rules and players

On the softer jar, careful play earned **5.03 times** the random score. The best shortcut, repeatedly dropping in the centre, earned **41%** of the careful score. All 650 soft games in the main comparison ended with an observed spill and at least two seconds of warning.

## Balance after the change to bounce and squeeze

The first 30 games per player used the old odds on `200924e`. Random play averaged 84.3 drops, careful 148.5, centre 107.6 and the planner 166.7. Of the 30 careful games, 17 reached kind 9 and four reached kind 10. **After these 30 games the orchestrator changed the aims** from about 20–33% and 1–5% respectively to about half and one in eight. The softer pile rewarded planning and gave players more chances to see a rare kind while the score and length targets still held. Making the jar smaller to remove that reward would have worked against the change. We kept the rim, radii, points and warning curve.

The final comparison uses the same physics with the contact calculation refactored at `20f6c89` and the original odds restored at `eccf3af`. Each player takes the first N calendar days of 2026 in Today mode, one game per date in Node. These are paired, deterministic examples. They include the tuning dates. Drops and points are means. Early counts games with a completed merge by drop six. Warned counts games with danger at least 0.1 continuously for two seconds before the first spill, sampled every 50 ms. High is the mean share of game time spent at danger 0.5 or more before the first spill. The final two columns count games that reached at least that kind, including the last chain.

| Player | N | Drops | Points | Early | Warned | High | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Random | 100 | 85.7 | 9,355 | 99 | 100 | 13.4% | 1 | 0 |
| Careful | 100 | 149.1 | 47,036 | 100 | 100 | 12.7% | 71 | 9 |
| Centre | 100 | 108.7 | 19,140 | 100 | 100 | 20.3% | 17 | 0 |
| Planner | 100 | 167.7 | 63,951 | 100 | 100 | 17.3% | 83 | 21 |
| Left wall | 50 | 70.1 | 7,680 | 48 | 50 | 3.9% | 1 | 0 |
| Alternate sides | 50 | 83.2 | 8,545 | 50 | 50 | 10.7% | 0 | 0 |
| Lowest spot | 50 | 98.2 | 13,157 | 49 | 50 | 18.4% | 5 | 0 |
| Random at full speed | 50 | 80.6 | 6,147 | **36** | 50 | 11.0% | 2 | 0 |
| Never move, full speed | 50 | 100.8 | 13,249 | 49 | 50 | 24.3% | 6 | 0 |
| Careful at human pace | 50 | 149.9 | 77,793 | 50 | 50 | 11.5% | 32 | 6 |
| Careful, stiff jar | 50 | 96.9 | 11,959 | 50 | 50 | 17.3% | 2 | 0 |

### Pass or stop

- Random stays within 40–90 drops. Careful clears threefold and all shortcuts stay below half. The first nine rows had 631 early merges in 650 games, above 90% overall. Full-speed random tapping fell short at 72%.
- Careful reached kind 9 more often than the revised aim and kind 10 less often at the 1.2-second comparison pace. At 2.5 seconds per drop, kind 10 appeared in 12% of runs. Strong danger stayed below 15% for careful play. Aiming at the centre built a tower and kept it high longer.
- On the same first 50 dates, careful play scored 51,611 on soft and 11,959 on stiff. Both use the same glass and solver. Stiff uses 14 iterations and no contact compliance, though a fresh merge can still deform. The hard circles in `src/rules/flat.ts` served only for early experiments and tests.
- No run reached 500 drops or the 1,500-second limit. The checks matched the side, centre and slot of the first spill to the end event. One loss fell below half area, estimated from resting circles. In left-wall game 19, the last drop rolled off a high column 5.15 seconds after the last merge. There was no clear launch from an already half-empty pile. This sample cannot rule one out in other games.

### Pace and skill

The comparison uses 1.2 seconds between drops except for the two fastest players at 0.45 seconds. Careful scans 61 positions, aims for an accessible mate, favours larger kinds on the left and avoids covering the preview. The planner tries eight positions in a copy of the live jar.

Allow 0.45 seconds for a new hand and about two seconds to watch, choose and aim. In a separate 50 careful games at 2.5 seconds per drop, **47 lasted 4–8 minutes**, with a mean of 6:14 and median of 6:04. This pace is an assumption. No human playtest is included.

### How far a long game can go

We compared late offers on the same 100 planner dates. The experiments reused the planner's first 137 decisions, before the preview could differ. Later decisions came from the simulated pile. The rim and all sizes stayed fixed.

| Late offers | Mean drops | Reached 10 | Enough material for the secret | Reached the secret |
|---|---:|---:|---:|---:|
| Original | 167.7 | 21 | 0 | 0 |
| Shift over 40 drops | 169.3 | 33 | 4 | 0 |
| Shift over 10 drops, keeping small kinds | 170.2 | 33 | 0 | 0 |

The slower transition left just two kinds in the hand. The faster one kept a 10% chance of something small and helped the planner reach kind 10 in 33 games instead of 21. But on the same 100 dates it shortened careful runs from 149.1 to 145.5 drops and cut their kind 10 count from nine to four. **We restored the original odds.** Planner game 29 came closest with 1,757 of 2,048 units. No planner game made a second kind 10. The secret works in a constructed soft-jar test through a reload. Reaching it in ordinary play remains unproven.

### Which runs count

The table reuses the original-odds runs for random, wall, alternate, full-speed random and planner. The random, wall, alternate and full-speed random games all ended before the preview could change. For careful at both speeds and centre we used the paired original-odds comparison runs. Lowest spot, full-speed centre and stiff were repeated after restoring the hand. No result in the main table uses either experimental late hand. The separate playtest copy at `038545e` has the quicker transition.

## What changes a game

- The first six draws use kinds 1 and 2. After that the odds for 0 through 4 are 24%, 22%, 20%, 18%, 16%. From drop 80 to 136 they gradually move to 10%, 11%, 14%, 27%, 38% so a long game can reach the top. Only drop number changes the odds. Today uses the player's local calendar date. A saved run keeps its order across midnight.
- A merge of two of kind k scores 3ᵏ times its place in the chain. A new drop resets the chain. Each released or newly made kind counts toward the shelf. A first discovery by merging announces itself once.
- Danger rises from 78% of rim height. A jelly resting across the lip can bring it straight toward the high end. A limited rate of change filters spikes. Only changes of a tenth are announced.
- The game saves at release, refill, merges and a later settling checkpoint. It resumes from the last checkpoint. An ended game keeps the mode, best and shelf. The next visit starts fresh.

The first spill locks drops. The game waits for landing or 2.5 seconds and allows active merges and 0.7 seconds for the next link. The jar keeps moving after the score closes.

## Repeat the measurements

The final two arguments are the first day number and the drop interval in sixtieths of a second. The planner takes longer, so run ten dates at a time and combine its rows. The per-game files go to `.builds/02/phase2/`. The original phase-one comparison is in commit `b2c2a7f`.

```sh
for player in random careful centre; do
  node scripts/rules.ts soft 100 "$player"
done
for player in edge alternate lowest rush still; do
  node scripts/rules.ts soft 50 "$player"
done
for start in 1 11 21 31 41 51 61 71 81 91; do
  node scripts/rules.ts soft 10 planner "$start"
done
node scripts/rules.ts stiff 50 careful
node scripts/rules.ts soft 50 careful 1 150
npx vitest run src/rules/rules.test.ts
```
