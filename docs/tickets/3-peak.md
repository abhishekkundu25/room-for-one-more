# Phase 3: the peak

The owner: "I want you to make it as fun and good as Jelly Slice, can you figure out what is missing and do it." Jelly Slice is the sibling folder `../jelly-slice`: play it (http://localhost:5180/slice/), read its docs/rules.md, look at its pictures of the weightless moment.

## What is missing
| Jelly Slice | Here now |
|---|---|
| The hand does something wild all the time | One drops, and waits |
| A meter fills, a star comes, gravity goes, and one goes mad for some seconds. One chooses when. | The same excitement from the first drop to the last |
| Liquid runs, stretches and splashes | Jelly without a drop of juice |
| Great moments are told: a word, slow motion, a bang | A small number |
| Always one next small feat | Only the best score |
| Somebody new comes now and then | The same five in the hand for ever |

What we have and it has not stays: a pile that one builds and is responsible for, characters, calm. **So the game breathes: calm, building up, a peak, calm again.** The quiet look is the ground on which the peak shines. The first game still teaches one thing at a time.

## The heart of it: Float
- Each merge lets **juice** run, larger ones more, chains more. The juice is the meter: a slim vessel of light in the rim of the glass fills up with it.
- When it is full a **star** glows beside "Next". Tap it whenever you like (key: F or Up). It waits as long as you want, one at a time. The best use is a decision: with many jellies for a long float, or as a **rescue** when one already slides over the rim. That last-second rescue must work, up to the moment when it is out.
- **Gravity goes.** Everything lets go of everything with a sigh, and drifts, wobbling. The room opens: the dark wall falls back and there are deep night blue, violet and stars. Music goes wide.
- For 6 to 9 seconds the hand can **grab any jelly, drag it on a soft band and throw it**. Alike ones that come near lean towards each other a little and melt as always, faster. Each merge in the float pays more than the one before. There is no way to do wrong.
- The light tells the last 1.5 seconds. **Gravity comes back with a bang:** all falls, splashes, wobbles, the camera nods, and a word tells what was made. Then calm, with a jar that has room again.
- Nobody can lose in it or by it: nothing leaves the jar, and for 2 seconds after it danger waits.

## Tickets (each in its own files, as before)
- [x] **12 Jar (01, `src/jar/`)** `float`, `grab`, `drag`, `letGo`, guests in `hold(kind, x, guest)` as an optional third argument and in `Jellies.guest`; saves hold them. Drift that looks like jelly in water, never a gas: slow, soft bumps, stretched bodies. Throwing feels strong and lands where one threw. The return is heavy and safe: no shots, nothing out within 2 s that was inside. Determinism, the rough test with floats at random moments, no memory.
- [x] **13 Juice (01, `src/juice/`)** `makeJuice`: 300 to 600 drops in flat, own small solver, that burst from a merge between the two bodies, stretch into threads, run down along the jellies and the glass, fill gaps, gather in a shallow pool on the floor and are drunk up slowly by the jellies there. In the float they hang as balls and threads. They push nobody. Under 0.5 ms. [Measurements and limits for 12 and 13](../jar.md#float-and-juice).

**14 Picture (03, `src/picture/`)** The juice as one smooth, shining liquid that joins and parts (thick threads, wet films over the jellies, a coloured pool with light in it), not as dots: this must be as good as the liquid in Jelly Slice. The room that opens in the float, and closes. The vessel in the rim. A bigger answer to great merges (kind 7 and up): light that floods the jar, a slow ring through the pile. The band and glow of the one that is held. The bang. Wild and gold as looks (with 06).
**15 Rules (02, `src/rules/`)** Meter, star, float, its points, its length; pace (slow motion of 0.25 to 0.4 s for kind 8 and up, for a chain of 4, and at the very edge of a loss); words; guests; feats; danger and end around a float; saves. A player of code that uses the star well, one that uses it at once, one that never does. Aims: first star within 60 to 90 seconds for somebody new, and 2 to 5 floats in a careful game; a careful game 4 to 7 minutes; careful still at least 3 times random; no lazy way above half; star used well is at least 1.3 times star used at once; the secret within reach of good play, about 1 of 50 planner games. Change sizes, odds, rim as needed.
- Guests: from the second game on, about each 15th to 20th in the hand. **Wild** melts with the first one it touches and makes it one larger. **Gold** is an ordinary kind that pays ten times when it melts within the next 8 drops, and then turns ordinary. Never two at once.
- Feats: about 24 in the order of difficulty, each shows something one might not find oneself ("3 in a row with one drop", "save one on the rim with the star", "5 in one float"). Only the next one is shown: at the end, and shortly when done.
- Words, few and short, never on every merge.
**16 Page (04, `src/page/`, `src/main.ts`)** The star beside "Next" (at least 56 px, never a drop by mistake), grab and throw with finger, mouse and keys (keys: the float alone brings alike ones together a bit more), two fingers at once where possible. Words in the same jelly letters as the name, beside the place and never over what one looks at. The next feat at the end and under the score when done. The first star explains itself in one line: "Tap the star: everything floats". The first float: "Throw two alike together". Reduced motion.
**17 Sound (05, `src/sound/`)** The meter that rises, the star, the moment when gravity goes (all lows leave, wide and high), throws, a melody that climbs with each merge in the float, the last 1.5 seconds, the bang, splashes and trickling, a deep bloom for great merges, slow motion, guests, a feat. Loudness as now.
**18 Faces and guests (06, `src/faces/`, `src/picture/kinds/`)** Everybody wakes in the float and is delighted: wide eyes, look round, follow the one that is thrown, look for their mate. The thrown one enjoys it. The bang: all squeeze shut. Wild: something with all colours that nobody mixes up with the largest kind. Gold: rare and rich, at a glance. Both read at the size of a phone and for people who do not see red and green apart.

## Pass or stop, written before the first run
- A stranger who plays three games uses the star in at least two of them without being told more than the two lines.
- A strip of a float is as good a picture as weightless.png.
- The peak is at least 6 of the 10 best seconds of a game, as an outsider names them.
- Limits of the design hold, with 60 jellies, 600 drops and the stars.

## After the owner's first play
- "Ease a bit on the liquid squirt stuff all the time, could be good for certain specific ones, but not all the time." Juice runs when two of kind 7 or larger melt, when a gold one melts in time, or on exactly the fourth merge of a chain outside a float. Aim for at most about 1 merge in 10. An ordinary merge has its melting, its light and its note. The meter fills by a spark of light and not by juice.
