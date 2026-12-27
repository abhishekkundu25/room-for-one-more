# Rules and players

Careful aim with a saved star scored **2.96 times random** and **1.48 times instant use**. Spending immediately still beat never spending by a factor of **1.40**. Dropping in the centre earned **51.3%** of the careful score. The saved star player earned **40.5%** of each game's points in the air on average.

## The 200 games after the second playtest

Each row plays the same 40 dates in the soft jar. Drops, time, points, floats and the share earned in the air are means. Warned counts games with danger at least 0.1 continuously for two seconds before the first spill. The final columns count games reaching Jam or higher, Cloud Nine and the secret, including the last chain.

| Player | Drops | Time | Points | Median | Best | Floats | In air | Warned | Jam | Cloud Nine | Secret |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Careful, saved | 148.4 | 6:27 | 57,949 | 55,622 | 127,096 | 3.30 | 40.5% | 40 | 38 | 24 | 1 |
| Careful, instant | 144.1 | 6:29 | 39,110 | 34,453 | 95,902 | 7.88 | 50.9% | 38 | 39 | 19 | 1 |
| Careful, never | 100.7 | 4:12 | 27,895 | 27,147 | 62,849 | 0 | 0% | 40 | 15 | 2 | 0 |
| Random, saved | 91.1 | 4:00 | 19,586 | 17,324 | 44,964 | 1.90 | 60.0% | 40 | 11 | 1 | 0 |
| Centre, saved | 120.9 | 5:21 | 29,722 | 28,782 | 63,811 | 3.20 | 57.5% | 40 | 25 | 10 | 0 |

- On matched dates, careful saved beat random 40 times, centre 37 times and instant 35 times. Instant beat never 33 times. The targets were at least twice random, centre at most 60% of saved, saved at least 1.25 times instant and instant at least 1.10 times never.
- Each drop allows 0.45 seconds for the refill and 2.05 seconds to watch and aim. The player waits the full interval again after a float. Of 40 careful saved games, 20 lasted five to seven minutes, seven were shorter and 13 longer. The median was 6:13 and the range 4:05 to 12:06. The first star took 61 seconds on average. The first 70 drops earned 36.7% of the final score.
- All 651 float totals matched their individual awards. Four of 132 saved floats and 22 of 315 instant floats earned nothing with careful placement. The target for a careful saved game was 35% to 50% in the air.
- Every game ended on a spill on the correct side, with the last score intact. None came during a float, in the two seconds after returning or with less than half the jar filled by estimated resting circle area. Instant games 10 and 12 gave only 1.15 and 1.35 seconds of warning. The other 198 games gave at least two seconds.
- The clinging rim had stretched careful games to 8:15 in an earlier 40-game trial. We enlarged the radii by about 9% and kept the rim height. At 7% the centre scored 64% of careful. At 8% the careful mean reached 7:01. These dates helped tune the rules. The results describe the simulated players and do not predict a stranger's reaction time or skill.

The measurements used the soft jar at `0651290`, sizes at `e06a51b` and rules at `f86d918`. The earlier 800 games, including the other shortcuts and planner with the old rim and scoring, are in `docs/rules.md` at `43ef260`.

## How the game pays

A pair of kind k is worth 10 × 1.6ᵏ, rounded. Aim straight onto a mate to triple that base for the rest of the chain, including the direct hit. Straight means the release position is within 70% of the mate's radius from its centre when they start melting. Each successive link adds ten more points. A waiting star doubles the whole award. Using the star or dropping starts a new chain.

Each grounded merge adds three units of juice plus the kind and its position in the chain. The position counts up to four. The first star takes 120 units. Each use lowers the next price by ten, down to 60. A full star waits. There is room for one.

In the air, multiply the plain price by the number of merges so far in this float, including this one. A pair worth 41 earns 41 first or 123 third. Gold multiplies a merge by ten on the ground or in the air. Clearing the final pair adds 500 plus half the points earned on the ground since the previous return, rounded down. The bonus stops at 12,000 and gold cannot multiply it. No charge builds in the air. The total on return includes every merge and the clear bonus.

The score event gives the plain price and the combined multiplier. Any remaining points come from the chain or Clear sky. A long chain gets one message after the last melt settles or the next drop starts.

## The lip, the guests and the next feat

- Danger starts at 78% of rim height and rises toward a jelly on the lip. A brief spike alone cannot start a warning. When a jelly's centre is above the rim with at least half its radius overhanging, the jar slows to 10% for 0.36 seconds. A fourth link or a new kind 8 or larger slows it to 30%. The hand and star still respond immediately.
- A star works until the first spill. The pile floats for six seconds plus 0.75 seconds per available pair beyond three, up to ten seconds. The clock starts on the first successful grab or after 2.5 seconds, whichever comes first. If there are no matches left, the sky closes early after at most 0.65 seconds. Danger waits for two seconds of falling time after the return.
- Only a spill ends play. Drops lock on the first spill. The game waits for landing or 2.5 seconds and allows active merges and 0.7 seconds for the next link.
- The first six draws use kinds 1 and 2. After that each of the first five kinds has a 20% chance. From drops 80 through 136 the odds gradually move to 10%, 11%, 14%, 27%, 38%. Today uses the player's local date and keeps the order across midnight on reload.
- The first game has no guests. After that one arrives every 15 to 20 drops, waiting longer if a guest remains. Wild upgrades the first eligible neighbour. Gold lasts through the next eight drops. The ninth makes it ordinary. Each guest gets a short lesson the first time it reaches the hand.
- Every feat counts as soon as it happens. Only the visible goal earns an announcement. When all 24 are complete, the next goal alternates between beating the longest chain and beating the most merges in one float. Older saves recover what the shelf, completed goals and current game can establish. They cannot recover personal records that were never stored.
- The game saves at drops, refills, merges, settling, the first grab and each second of a float. Reloading resumes from the latest checkpoint, including the guest, remaining float, points earned in it and safe fall.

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
