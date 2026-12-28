# Rules and players

Careful play with a saved star found **the secret in 7 of 120 games** on the updated soft jar, about once in 17 games. The guest rule stayed the same.

## How often the secret appeared

We played 120 consecutive local dates starting on 1 January 2026. The first, second and third groups of 40 games found the secret two, two and three times. Of the 120 games, 64 reached Cloud Nine. We replayed those 64 with a proposed change to guest selection and verified that Cloud Nine first appeared on the same drop every time. The trial raised the count to 11 of 120. The existing rule already met the aim of about once in 15 to 20 careful games. Seven observations leave considerable uncertainty about the true rate.

The 120 games averaged 148.7 drops, 6:28 and 58,394 points. Floats paid 39.9% of each game's points on average. The median duration was 6:07. Of the 120 games, 67 lasted five to seven minutes, 16 were shorter and 37 longer. All ended on a valid spill and 119 gave at least two seconds of warning.

## The 200 games on matched dates

The first 40 games above also form the first row below. On these dates careful aim with a saved star scored **2.71 times random** and **1.44 times instant use**. Spending immediately beat never spending by a factor of **1.43**. Dropping in the centre earned **51.1%** of the careful score.

Each row plays the same 40 dates in the soft jar. Drops, time, points, floats and the share earned in the air are means. Warned counts games with danger at least 0.1 continuously for two seconds before the first spill. The final columns count games reaching Jam or higher, Cloud Nine and the secret, including the last chain.

| Player | Drops | Time | Points | Median | Best | Floats | In air | Warned | Jam | Cloud Nine | Secret |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Careful, saved | 150.7 | 6:34 | 58,607 | 54,549 | 154,569 | 3.60 | 39.6% | 39 | 37 | 21 | 2 |
| Careful, instant | 148.7 | 6:42 | 40,685 | 36,781 | 100,657 | 8.33 | 50.5% | 38 | 37 | 21 | 2 |
| Careful, never | 102.2 | 4:16 | 28,451 | 26,253 | 47,679 | 0 | 0% | 40 | 15 | 1 | 0 |
| Random, saved | 95.3 | 4:12 | 21,592 | 20,488 | 44,964 | 2.03 | 61.3% | 40 | 15 | 0 | 0 |
| Centre, saved | 123.3 | 5:27 | 29,949 | 30,182 | 63,746 | 3.40 | 57.8% | 40 | 27 | 7 | 0 |

- On matched dates, careful saved beat random 39 times, centre 35 times and instant 29 times. Instant beat never 31 times. The targets were at least twice random, centre at most 60% of saved, saved at least 1.25 times instant and instant at least 1.10 times never.
- Each drop allows 0.45 seconds for the refill and 2.05 seconds to watch and aim. The player waits the full interval again after a float. In the 40 careful saved games, the first star took 61 seconds on average. The first 70 drops earned 37.7% of the final score.
- All 694 float totals matched their individual awards. Four of 144 saved floats and 32 of 333 instant floats earned nothing with careful placement. The target for a careful saved game was 35% to 50% in the air.
- Every game ended on a spill on the correct side, with the last score intact. None came during a float, in the two seconds after returning or with less than half the jar filled by estimated resting circle area. Careful saved game 30 gave 0.30 seconds of warning. Instant games 7 and 12 gave 1.45 and 1.35 seconds. The other 197 games gave at least two seconds.
- The clinging rim had stretched careful games to 8:15 in an earlier 40-game trial. We enlarged the radii by about 9% and kept the rim height. At 7% the centre scored 64% of careful. At 8% the careful mean reached 7:01. These dates helped tune the rules. The results describe the simulated players and do not predict a stranger's reaction time or skill.

The measurements used the soft jar at `70a85a9`, sizes at `e06a51b` and rules at `f86d918`. The previous jar gave one secret in 40 careful saved games. Its comparison is in `docs/rules.md` at `b477ba8`. The earlier 800 games, including the other shortcuts and planner with the old rim and scoring, are in `docs/rules.md` at `43ef260`.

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
- The game saves at once at a drop, a star, a spill and the end. Everything else gathers for up to two seconds, and `save()` writes it when a panel opens or the page is hidden or closed. Reloading resumes from the latest checkpoint, including the guest, remaining float, points earned in it and safe fall.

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
node scripts/rules.ts soft 40 careful 41 150 hold
node scripts/rules.ts soft 40 careful 81 150 hold
```
