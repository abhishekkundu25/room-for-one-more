# Rules and players

Careful placement with a saved star earned **2.89 times the random score** and **1.63 times the score for spending a star immediately**. The strongest shortcut was dropping in the centre. It earned 50.0% of the careful score. The four main comparisons used the same throwing strategy.

## The final 800 games

Drops, time, points and floats are means. The middle score is the median. Warned counts games with danger at least 0.1 continuously for two seconds before the first spill. The last three columns count games that reached kind 9 or higher, kind 10 and the secret, including the final chain.

| Player | Games | Drops | Time | Points | Middle | Best | Floats | Warned | 9 | 10 | Secret |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Careful, hold | 100 | 162.6 | 6:58 | 41,991 | 39,160 | 86,425 | 2.12 | 100 | 100 | 65 | 6 |
| Careful, instant | 100 | 149.3 | 6:29 | 25,731 | 24,404 | 63,158 | 3.72 | 100 | 95 | 50 | 5 |
| Careful, never | 50 | 114.1 | 4:45 | 33,066 | 30,982 | 66,302 | 0 | 50 | 34 | 5 | 0 |
| Random, hold | 100 | 114.8 | 4:59 | 14,548 | 13,445 | 40,284 | 1.61 | 100 | 59 | 9 | 0 |
| Centre | 100 | 149.8 | 6:32 | 20,988 | 20,206 | 49,219 | 2.41 | 100 | 87 | 34 | 2 |
| Left wall | 50 | 90.3 | 3:54 | 11,898 | 11,816 | 25,189 | 1.48 | 50 | 17 | 0 | 0 |
| Alternate sides | 50 | 97 | 4:12 | 12,220 | 11,032 | 34,742 | 1.26 | 50 | 15 | 3 | 0 |
| Lowest gap | 50 | 131.3 | 5:44 | 15,484 | 15,862 | 28,869 | 1.88 | 49 | 36 | 6 | 0 |
| Random, full speed | 50 | 104.1 | 0:59 | 8,113 | 7,756 | 21,409 | 1.36 | 49 | 20 | 1 | 0 |
| Centre, full speed | 50 | 131.0 | 1:15 | 10,881 | 10,724 | 21,040 | 1.94 | 50 | 33 | 8 | 0 |
| First game, random, never | 50 | 78.3 | 3:16 | 8,011 | 7,268 | 22,767 | 0 | 50 | 2 | 0 | 0 |
| Planner, hold | 50 | 190.7 | 8:12 | 46,859 | 41,054 | 113,549 | 2.58 | 50 | 50 | 31 | 8 |

### What the averages hide

- Careful games averaged 6:58 at 2.5 seconds between drops including the extra time for floats. Of 100, 63 lasted four to seven minutes and 74 used two to five stars. The hand waited a full drop interval after each return. This assumes 0.45 seconds to refill and about two seconds to watch and aim. Full speed uses 0.45 seconds between drops.
- With the same first 50 dates, careful hold scored 41,972, never 33,066 and instant 27,086. Never keeps the star's multiplier for the rest of the game. Spending a star at once sometimes found an empty sky. In all 100 instant games 25 of 372 floats had no merge, against one of 212 for hold.
- On a first game with random aim and no guests, the first star took 72.2 seconds on average. It came between 60 and 90 seconds in 39 of 50 games. The other players had already played once, so guests could visit.
- The first 70 drops earned 44.2% of a careful hold player's points on average. The best score was 2.21 times the median. Two planner games exceeded five digits. In careful hold games a word appeared every 34.6 seconds on average, slightly less often than the desired 20 to 30 seconds.
- All 800 games finished with the observed spill on the correct side and the final score intact. No spill occurred during any of the 1,511 floats or in the first two seconds back. No loss was below half the glass area, estimated from the resting circles. Two warnings fell short. Full-speed random game 21 had 1.40 seconds and lowest-gap game 24 had 0.75 seconds.
- A separate replay of date 3 deliberately waited for the rim. At drop 92 the leftmost jelly tipped over. With no star it was out a second later. Spending the star at the lip let the player clear the sky and continue. The hold player in the table usually spends its star earlier.
- Before the final guest change, none of the 65 careful hold games reaching kind 10 found the secret. The planner found it in two of 31 such games. Afterwards those counts were six of 65 and eight of 31. This was more frequent than the original aim of one planner game in 50. We kept the result so a careful player can find it.

The measurements used the soft jar at `c18a5f4` and the change to reuse wave frequencies at `5bab248`. The final guest change in `521567c` and `5aaaafc` can only affect a game after it reaches kind 10. We replayed all 212 such games and checked that each first reached kind 10 on the same drop. The table uses those replays and the 588 unaffected games. The dates include tuning examples. They measure the listed strategies and cannot tell how easily a stranger will learn to use the star.

## How the game pays

A pair of kind k is worth 10 × 1.6ᵏ, rounded. Aim straight onto a mate to triple that base for the rest of the chain, including the direct hit. Straight means the release position is within 70% of the mate's radius from its centre when they start melting. Each successive link adds ten more points. A waiting star doubles the whole award. Using the star or dropping starts a new chain.

Each grounded merge adds three units of juice plus the kind and its position in the chain. The position counts up to four. The first star takes 120 units. Each use raises the next price by 45. A full star waits. There is room for one.

In the air, the first merge is worth ten plus five times its kind. Later merges are worth at least five more than the last. Clearing the final pair adds 500. No charge builds in the air. Gold multiplies the entire award by ten.

### What changed

An outside player found that a single late melt could dwarf the first 70 drops. We kept 20 careful game histories from the jar at `68f502a` and compared two price lists, including the exact order of hits, gold, chains and star use. With the old scale a kind was worth three times its predecessor and the chain multiplied the whole thing. The median was 206,104 and the best was 868,235, or 4.21 times the median. Repricing the same moves gave a median of 35,651 and a best of 95,693, or 2.68 times the median. The first 70 drops then earned 48% of the final score on average.

Before the final runs we changed the score targets to match the smaller spread. The original targets were three times random, no shortcut above half, and 1.30 times instant use. The new targets were twice random, no shortcut at 60% or above, and 1.25 times instant. The saved game moved to version 2. An old game and best stay in the archive under `room.game-v1`. The shelf, mode and feats carry over. The next game starts with a fresh best.

## The lip, the guests and the next feat

- Danger starts at 78% of rim height and rises toward a jelly on the lip. A brief spike alone cannot start a warning. When a jelly's centre is above the rim with at least half its radius overhanging, the jar slows to 10% for 0.36 seconds. A fourth link or a new kind 8 or larger slows it to 30%. The hand and star still respond immediately.
- A star works until the first spill. The pile floats for six seconds plus 0.75 seconds per available pair beyond three, up to ten seconds. If there are no matches left, the sky closes early after at most 0.65 seconds. Danger waits for two seconds of falling time after the return.
- Only a spill ends play. Drops lock on the first spill. The game waits for landing or 2.5 seconds and allows active merges and 0.7 seconds for the next link.
- The first six draws use kinds 1 and 2. After that each of the first five kinds has a 20% chance. From drops 80 through 136 the odds gradually move to 10%, 11%, 14%, 27%, 38%. Today uses the player's local date and keeps the order across midnight on reload.
- The first game has no guests. After that one arrives every 15 to 20 drops, waiting longer if a guest remains. Wild upgrades the first eligible neighbour. Gold lasts through the next eight drops. The ninth makes it ordinary.
- Only the next goal counts. A quick second feat earns credit immediately and its message waits for the previous one to clear. The game remembers progress through the 24 feats, discoveries and best score. During play it saves at drops, refills, merges, settling and each second of a float. Reloading resumes from the latest checkpoint, including the guest, remaining float, score sequence and safe fall.

## Repeat the comparison

Each game uses a local date starting on 1 January 2026. Careful scans 61 positions for an accessible mate, puts larger kinds to the left, avoids covering the preview and aims wild at the largest accessible target. The planner tries that aim and seven others in copies of the pile. Random aims uniformly between the legal edges.

To isolate placement, even the shortcuts get the same star strategy unless stated otherwise. Hold spends the star at the tipping point or above 80% danger, whichever comes first. Instant spends it as soon as it lights. Both try to bring the largest available matching pair together every 0.6 seconds, dragging for 0.15 seconds toward the initial position. One throw in five aims wide on average. This is a simulated hand. It can spot a pair or react to a rescue within 50 ms.

Use the first day number and the drop interval in sixtieths of a second after the player. The last two arguments choose when to spend the star and whether to model a first game. Combine the per-day rows from each batch in `.builds/02/peak/`. The pre-float comparison is in commit `2a9b9e4`.

```sh
for start in 1 26 51 76; do
  node scripts/rules.ts soft 25 careful,random,centre "$start" 150 hold
  node scripts/rules.ts soft 25 careful "$start" 150 instant
done
for start in 1 26; do
  node scripts/rules.ts soft 25 edge,alternate,lowest "$start" 150 hold
  node scripts/rules.ts soft 25 rush,still "$start" 27 hold
  node scripts/rules.ts soft 25 careful "$start" 150 never
  node scripts/rules.ts soft 25 random "$start" 150 never new
done
for start in 1 11 21 31 41; do
  node scripts/rules.ts soft 10 planner "$start" 150 hold
done
```
