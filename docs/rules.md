# Rules and players

Careful drops earned **5.28 times** the random score. Always aiming at the centre was the best shortcut, at **32%** of careful play. In all 800 soft games a jelly crossed the rim, and the score closed on that same slot. Fast random tapping was the exception to the early lesson.

## Pass or stop

Each row is 100 games on the first 100 local dates of 2026, run once in Node with the solver at `6dfd20d`. The same dates feed the same hands. Drops and points are means. Early counts games with a completed merge by drop six. Warned counts games with danger at least 0.1 continuously for two seconds before the first spill, sampled every 50 ms. High is the mean share of play at danger 0.5 or more before the spill, divided by total game time. The last two columns count games that made at least that kind, including the last chain.

| Player | Drops | Points | Early | Warned | High | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Random | 72.2 | 5,559 | 100 | 100 | 13.7% | 0 | 0 |
| Careful | 124.0 | 29,332 | 100 | 99 | 12.9% | 38 | 2 |
| Centre | 91.5 | 9,476 | 100 | 100 | 20.3% | 1 | 0 |
| Left wall | 57.9 | 4,529 | 100 | 96 | 4.2% | 0 | 0 |
| Alternate sides | 64.4 | 4,123 | 100 | 100 | 8.6% | 0 | 0 |
| Lowest spot | 78.6 | 6,715 | 96 | 100 | 15.6% | 1 | 0 |
| Random at full speed | 66.7 | 3,942 | **72** | 95 | 12.1% | 0 | 0 |
| Never move, full speed | 78.3 | 5,121 | 96 | 100 | 23.6% | 0 | 0 |
| Careful, stiff | 91.9 | 10,301 | 100 | 100 | 14.1% | 4 | 0 |

- Random lasts within 40–90 drops. Careful clears the threefold target and each shortcut scores less than half. Median points were 18,194 careful and 4,402 random.
- **764/800** merged early, clearing 90% overall. Random at full speed missed it. At 0.45 seconds between drops the sixth release can arrive before the pile has settled.
- **790/800** had two seconds of warning. This clears the ticket's 90% requirement. The stronger design wish for warning on every loss fails in 10 games. Danger held at 0.5 or more for those two seconds in 89 random and 90 careful games.
- Soft earned 2.85 times the stiff score. Both use the same glass and solver. Stiff uses 14 iterations with no contact compliance and still gives up to 19% briefly after a merge. The hard circles in `src/rules/flat.ts` served only for early experiments and tests.

## The fall

No game hit the 500-drop or 1,500-second safety limit. Even the tallest centre column (2.02 jar widths, at full speed) fell back or spilled. No pile stayed above 1.70 widths for longer than 1.5 seconds. The checks match the escaping slot, centre, side, height and score to the events. Samples cannot prove this for every possible input.

Four jars held less than half the glass area in resting circles at the instant of loss. Three were wall repeats at least 2.25 seconds after a merge. In careful game 80 the last drop brought the area to 66%. It was 53% before the final merge and 48% after, with the escaping jelly already over the lip in height. This is a spill during a chain as the pile shrinks. No clear case of a merge launching a jelly from an already half-empty pile remained. The area estimate ignores the temporarily larger outline of a fresh merge. In careful game 69 the warning dipped during a chain and returned just 0.1 seconds before the spill.

On the earlier solver two clear launches occurred in careful game 7 and random game 50. Limiting recoil in the jar fixed those replays. The rules never decide a loss from height. They lock drops at the first spill, wait for landing or 2.5 seconds, and allow active merges and 0.7 seconds for the next link. The jar keeps moving after the score closes. Both careful games making kind 10 (68 and 83) did it in that final chain.

## Pace and skill

The comparison uses a drop every 1.2 seconds except for the two fastest players. Careful scans 61 positions, aims for a reachable mate, favours larger kinds on the left and avoids blocking the preview. The extra planner tried eight positions in a copy of the live jar at `9b426ab`. In 20 games it averaged 135 drops and 37,693 points. Seven reached kind 9 and two reached 10. None reached the secret. A constructed soft-jar test exercises it through a reload. Ordinary reachability remains unproven.

To estimate a human pace, allow 0.45 seconds for the hand and about two seconds to watch, choose and aim. In a separate 100 careful games at 2.5 seconds per release, **92 lasted 4–8 minutes**, with a mean of 5:27 and median of 5:14. This is a timing assumption, without human playtests.

## What changes a game

- The first six draws use kinds 1 and 2. After that the odds for 0 through 4 are 24%, 22%, 20%, 18%, 16%. From drop 80 to 136 they gradually move to 10%, 11%, 14%, 27%, 38% so a long game can reach the top. Only drop number changes the odds. Today uses the player's local calendar date. A saved run keeps its order across midnight.
- A merge of two of kind k scores 3ᵏ times its place in the chain. A new drop resets the chain. Each released or newly made kind counts toward the shelf. A first discovery by merging announces itself once.
- Danger rises from 78% of rim height. A jelly resting across the lip can bring it straight toward the high end. A limited rate of change filters spikes. Only changes of a tenth are announced.
- The game saves at release, refill, merges and a later settling checkpoint. It resumes from the last checkpoint. An ended game keeps the mode, best and shelf. The next visit starts fresh.

## Repeat the measurements

Run each player separately to share the machine. The optional last two arguments are the first day number and the drop interval in sixtieths of a second. Individual rows go to `.builds/02/`.

```sh
for player in random careful centre edge alternate lowest rush still; do
  node scripts/rules.ts soft 100 "$player"
done
node scripts/rules.ts stiff 100 careful
node scripts/rules.ts soft 100 careful 1 150
node scripts/rules.ts soft 20 planner
npx vitest run src/rules/rules.test.ts
```
