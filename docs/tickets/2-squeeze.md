# Phase 2: bouncy, squeezy, and polished

The owner, after phase 1: "a visual polish run too and bouncy squeezy fun factor too". Phase 1 is right in its rules and its mood. Now it has to make people grin and touch it again only for how it feels. The jar uses 0.1 ms of a budget of 1.5 ms, so there is room to be generous.

**What stays:** the quiet dark room, one action in play, the rules, no jelly shot out of the jar, everything comes to rest, same calls give the same jar, all limits of the design. A fresh playtest comes after this phase.

## 07 Squeeze and bounce (`src/jar/`)
- [x] Softer. In a full jar (.one-more-work/looks/r7-desk-55.png) most still look like balls that touch. They should press into each other over broad faces and fill the gaps between them, most of all low in the pile. Measure the share of empty space inside a resting pile before and after.
- [x] Landing: a clear splat (a small one dropped from the hand goes to about 0.6 to 0.7 of its height for a moment), a small bounce that lifts it, then four or five swings that one can see, over 0.6 to 1.0 s. A large one is slower and heavier.
- [x] The blow goes on through the pile: neighbours shiver one after the other, weaker with distance, like a wave.
- [x] In the hand it is alive: it hangs behind a quick hand, leans and stretches, wobbles when the hand stops, and draws itself together for a blink before it falls. In the air it is a little longer than wide. The place where it lands stays exactly under the hand.
- [x] Squeezing through a gap: long and thin, then plop, round again with a swing.
- [x] Birth: the new one swells a little past its size, swings, and its push runs through the neighbours.
- [x] `poke(x, y, strength)`, an optional addition to the contract: a finger that presses into the jelly at a place, which gives way and springs back. Strength 0 lets go. The page uses it only after the end, so it changes no game.
- [x] Phase 1 tests stay green, the rough test runs again. Then 02 measures the balance again.

## 08 Polish (`src/picture/`)
Look at a full jar with 20 or more and take away what repeats or looks stuck on:
- [x] The split window at the upper left is on every one. Small ones get a single wet drop of light, large ones the window, all by the real curve of the skin.
- [x] Every one has the same bright lower half. Let the light depend on where it lies: near the lamp and the glass brighter, deep in the pile richer and darker, shaded by large neighbours. The jar should read as one lit thing, not as twenty lamps.
- [x] The colour of a neighbour shows as an oval patch like a sticker. It should run softly into the skin along the whole face where they touch.
- [x] The hard white lines of the glass over the jellies at both walls: softer, bent by what is behind, brightest at the rim.
- [x] Motion that one feels: light inside runs when a jelly wobbles, the coloured light on the stone sways with it, a hard landing or a birth throws two to five tiny wet beads that stick to the glass, run down slowly and vanish. No sparks.
- [x] The room: very few slow motes in the light, as in thin-skin, the far edge of the table just seen.
- [x] Before the first drop the name of the game stands above or beside the jar in soft letters lit by the same light, and melts away with the first drop. It is one constant, since the owner may choose another name. Completed by 04 in ticket 11.
- [x] Still under the limits, with the highest and the lowest quality level as pictures.

## 09 Sound of it (`src/sound/`)
- [x] The swings after a landing are heard, softly, in time with the real wobble; the squeeze through a gap and its plop; the poke, low and rubbery, lower for large ones; the shiver through a pile. Never more than a hint when much moves at once.

## 10 Faces (`src/faces/`)
- [x] Eyes swing after the body with a tiny delay. In the hand they look down to where it will fall, and squeeze shut just before they land. The poked one squints, then looks at the finger. Those in a wave blink one after the other. Still quiet when nothing happens.

## 11 Page (`src/page/`, `src/main.ts`)
- [x] After the end one can poke and squeeze the pile with a finger or the mouse, for as long as one likes. "Again" stays where it is. One short hint in words the first time only.
- [x] A short tick of the phone on a merge where the browser can do it, stronger for a large one, with a switch in the drawer.
- [x] The name before the first drop, with 03.
