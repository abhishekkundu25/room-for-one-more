# Rules and players

**Half the careful games with a saved star saw Cloud Nine burst.** The median game lasted 6:24. Careful aim with a saved star scored 3.91 times random and 1.49 times instant use. Spending immediately beat never spending by a factor of 1.92. Dropping down the centre earned 39.2% of the careful score.

## The 200 games with ripening

Each row plays the same 40 dates in the soft jar. Drops, time, points and the share earned in the air are means. The two median columns show the middle time and score. The final three columns count games that reached Cloud Nine, saw at least one burst or found the secret. A game can count in more than one column.

| Player | Drops | Time | Median time | Points | Median points | Best | In air | Cloud Nine | Burst | Secret |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Careful, saved | 187.6 | 8:07 | 6:24 | 83,096 | 55,378 | 276,418 | 36.9% | 20 | 20 | 1 |
| Careful, instant | 172.1 | 7:42 | 6:33 | 55,775 | 39,971 | 284,195 | 47.5% | 20 | 19 | 1 |
| Careful, never | 102.8 | 4:17 | 4:06 | 29,052 | 26,786 | 48,765 | 0% | 1 | 0 | 0 |
| Random, saved | 93.9 | 4:08 | 4:02 | 21,270 | 19,786 | 44,964 | 61.2% | 0 | 0 | 0 |
| Centre, saved | 129.3 | 5:43 | 5:40 | 32,574 | 30,182 | 99,460 | 56.6% | 6 | 5 | 0 |

- On matched dates, careful saved beat random 40 times, centre 37 times and instant 30 times. Instant beat never 33 times. The targets were at least twice random, centre at most 60% of saved, saved at least 1.25 times instant and instant at least 1.10 times never.
- Each drop allows 0.45 seconds for the refill and 2.05 seconds to watch and aim. The player waits the full interval again after a float. The first star in the careful saved games took 61 seconds on average. The first 70 drops earned 31.3% of the final score.
- Three games passed 15 minutes. Careful saved games 16 and 30 lasted 16:13 and 22:49. Instant game 19 lasted 21:03. The longest game ended naturally after 527 drops and four bursts. We raised the simulation limit from 500 to 1,000 drops to observe the end. The game itself has no drop limit.
- All 200 games ended on a spill on the correct side with the final score intact. None spilled within two seconds of any of the 57 bursts, during a float, in the first two seconds back or below half the jar by estimated resting circle area. In 199 games danger stayed at least 0.1 for two seconds before the spill. Instant game 12 gave 1.35 seconds of warning.
- All 695 float totals matched their individual awards. With careful placement, two of 145 saved floats and 30 of 337 instant floats earned nothing. The median float ending after the first Cloud Nine paid 8,314 points for careful saved. Lowering the Clear sky cap from 12,000 to 6,000 brought that to 7,237 but widened the ratio of best to median score from 4.99 to 5.04. We kept the cap.
- Only one of 40 careful saved games found the secret, below the aim of one in 15 to 25. This sample is too small to estimate its frequency precisely. Before ripening, seven of 120 careful saved games found it. Those earlier results are in `docs/rules.md` at `416aa15`.

The measurements used the soft jar at `ad7c080`, sizes at `e06a51b` and rules at `6038ebc`. These dates helped tune the rules. The results describe simulated players and cannot predict a stranger's reaction time or skill. The earlier 800 games, including the other shortcuts and planner with the old rim and scoring, are in `docs/rules.md` at `43ef260`.

## When Cloud Nine bursts

Each Cloud Nine ripens over the next twelve drops. Quick drops count together when the pile comes to rest. Waiting and floating add nothing. The first time one reaches nine drops, a line explains the choice. A match takes priority. A full jelly waits for the chain to end, the lip to clear and the pile to settle.

The jar holds still for a quarter of a second. The burst pays 6,000 once, adds no charge and gives the pile two seconds of protection. A star tapped during the pause starts just after the burst. The secret has a base price of 15,000.

## How the game pays

A pair of kind k is worth 10 × 1.6ᵏ, rounded. Aim straight onto a mate to triple that base for the rest of the chain, including the direct hit. Straight means the release position is within 70% of the mate's radius from its centre when they start melting. Each successive link adds ten more points. A waiting star doubles the whole award. Using the star or dropping starts a new chain.

Each grounded merge adds three units of juice plus the kind and its position in the chain. The position counts up to four. The first star takes 120 units. Until the first burst, each use lowers the next price by ten, down to 60. The first burst raises the cost to 180. Each further burst adds 60. The player keeps the fraction already filled. A full star waits. There is room for one.

In the air, multiply the plain price by the number of merges so far in this float, including this one. A pair worth 41 earns 41 first or 123 third. Gold multiplies a merge by ten on the ground or in the air. Clearing the final pair adds 500 plus half the points earned on the ground since the previous return, rounded down. The bonus stops at 12,000 and gold cannot multiply it. No charge builds in the air. The total on return includes every merge and the clear bonus.

The score event gives the plain price and the combined multiplier. Any remaining points come from the chain or Clear sky. A long chain gets one message after the last melt settles or the next drop starts.

## The lip, the guests and the next feat

- Danger starts at 78% of rim height and rises toward a jelly on the lip. A brief spike alone cannot start a warning. When a jelly's centre is above the rim with at least half its radius overhanging, the jar slows to 10% for 0.36 seconds. A fourth link or a new kind 8 or larger slows it to 30%. The hand and star still respond immediately.
- A star works until the first spill. The pile floats for six seconds plus 0.75 seconds per available pair beyond three, up to ten seconds. The clock starts on the first successful grab or after 2.5 seconds, whichever comes first. If there are no matches left, the sky closes early after at most 0.65 seconds. Danger waits for two seconds of falling time after the return.
- Only a spill ends play. Drops lock on the first spill. The game waits for landing or 2.5 seconds and allows active merges and 0.7 seconds for the next link.
- The first six draws use kinds 1 and 2. After that each of the first five kinds has a 20% chance. From drops 80 through 136 the odds gradually move to 10%, 11%, 14%, 27%, 38%. Today uses the player's local date and keeps the order across midnight on reload.
- The first game has no guests. After that one arrives every 15 to 20 drops, waiting longer if a guest remains. Wild upgrades the first eligible neighbour. Gold lasts through the next eight drops. The ninth makes it ordinary. Each guest gets a short lesson the first time it reaches the hand.
- Every feat counts as soon as it happens. Only the visible goal earns an announcement. When all 25 are complete, the next goal alternates between beating the longest chain and beating the most merges in one float. Older saves recover what the shelf, completed goals and current game can establish. They cannot recover personal records that were never stored.
- The game saves at once at a drop, a star, a spill and the end. Everything else gathers for up to two seconds, and `save()` writes it when a panel opens or the page is hidden or closed. Reloading resumes from the latest checkpoint, including each jelly’s ripeness, drops still settling, time left in a held breath, guest, remaining float, points earned in it and safe fall.

## Repeat the comparison

Each game uses a local date starting on 1 January 2026. Careful scans 61 positions for an accessible mate, puts larger kinds to the left, avoids covering the preview and aims wild at the largest accessible target. The planner tries that aim and seven others in copies of the pile. Random aims uniformly between the legal edges.

To isolate placement, even the shortcuts get the same star strategy unless stated otherwise. Hold spends the star at the tipping point or above 80% danger, whichever comes first. Instant spends it as soon as it lights. Both try to bring the largest available matching pair together every 0.6 seconds, dragging for 0.15 seconds toward the initial position. One throw in five aims wide on average. This is a simulated hand. It can spot a pair or react to a rescue within 50 ms.

The arguments after the player give the first day, the drop interval in sixtieths of a second and when to spend the star. Each command writes one row per game to a JSON file in `.builds/02/peak/`.

```sh
for player in careful random centre; do
  node scripts/rules.ts soft 40 "$player" 1 150 hold
done
node scripts/rules.ts soft 40 careful 1 150 instant
node scripts/rules.ts soft 40 careful 1 150 never
```
