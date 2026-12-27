# Phase 4: somebody lives in there

The owner: "I want each jelly to have some personality and expressions." Until now all share the same eyes with small differences of temper. From now on one knows each of them, as one knows the members of a family, and smiles when a certain one comes.

**What stays:** the dark, quiet picture; eyes as two dark drops; danger is read from the faces before all else (everybody stares at the one on the rim); near pairs look at each other; the pile sleeps when nothing happens. A strong expression is a gift: at any moment two or three of them do something, never all, and nothing covers what a player has to see.

## New means
- **A mouth, only when there is a feeling.** Tiny, dark, soft like the eyes, inside the skin. It comes, says one thing and goes: a small o, a smile, a pout, a yawn, a grin, clenched when squashed. At rest there is none.
- **Lids that speak:** half shut, one raised, squeezed, slanted for grumpy and for worried.
- **The body plays along,** for the eye only and never for the jar: a tiny lean, a stretch, a shiver, puffing up, a giggle that shakes the skin. The outline moves by a few hundredths at most and never lies about where a jelly is.
- **A warmth in the light** for some feelings (a blush, a proud glow).

## Who they are
| Kind | Name | Who | At rest | Dropped | Squashed | Meets its twin | In the float |
|---|---|---|---|---|---|---|---|
| 0 | Pip | the nervous little one | looks everywhere, never sleeps long | eyes shut, a tiny scream of an o | "I knew it" | pure relief | paddles, then loves it |
| 1 | Fizz | giggles at everything | bubbles rise when it holds back a laugh | whee | giggles | bursts out laughing | somersaults with its eyes |
| 2 | Sunny | the friend of all | smiles at whoever is beside it | curious, looks at who is below | still smiles, bravely | beams | waves at others with its look |
| 3 | Velvet | vain | slow lids, looks at its own reflection in the glass | bored, one lid up | deeply offended | finally somebody of taste | poses |
| 4 | Minty | cool, nothing impresses it | half lids, side glance | does not blink | one slow blink | the smallest nod | pretends not to enjoy it, then a grin |
| 5 | Blush | shy | looks away when somebody looks at it, blushes | hides behind its lids | turns pink all over | cannot look, then looks | peeks through |
| 6 | Honeycomb | sleepy and hungry | yawns, dozes, licks its lips at small ones | wakes too late | grunts and goes on sleeping | hugs it like a pillow | sleeps through half of it |
| 7 | Blue Moon | the dreamer | looks up out of the jar | sighs | looks far away | recognises it from a dream | at home at last, the happiest of all |
| 8 | Sprout | the grump | slanted lids, watches the small ones on its lawn | mutters | glares at the one above it | tries not to be moved | complains, secretly smiles |
| 9 | Jam | the grand entrance | proud, waits to be looked at | a queen does not fall, she arrives | outraged | theatre: drama, then embrace | performs |
| 10 | Cloud Nine | the wise one | hardly opens its eyes, a small smile | calm | bears it kindly | knows what comes | everybody looks at it and calms down |
| | Wild | the trickster | winks at whoever it could take | grins | sticks out of it with a grin | takes the other's expression | |
| | Gold | the smug one | glints, looks whether you have seen it | expects applause | "do you know who I am" | pays with a smile | worried when its time runs out |

Small friendships, seen rarely: Sunny cheers Sprout up, Velvet and Minty compete in not caring, Pip hides beside Cloud Nine, Honeycomb eyes the small red ones, Jam wants Blue Moon to look at it, which looks at the sky.

## Tickets
**19 Characters (06, `src/faces/`, `src/picture/kinds/`)** a small set of expressions that blend into one another, one file of plain data for each character (how it blinks, looks, waits, what it does at each moment, how often), a director that decides who may act: two or three at once, a small act every 5 to 10 seconds in the calm, none of the same kind twice in a row, silence before danger. Each of them must be recognised by how it behaves alone, in grey and without colour.
**20 Mouth, lids and body (03, `src/picture/`)** drawing them bent with the skin, readable at 390 px, fixed cost, the outline still true.
**21 Voices (05, `src/sound/`)** each has a tiny voice, two or three sounds without words (a hm, a giggle, a yawn, a sigh), heard rarely and softly, at most one at a time and at most about every 8 seconds in the calm; can be turned off with the sound.
**22 The family album (04, `src/page/`)** the shelf becomes the place to meet them: tap one that was found, it comes larger, looks at you, does what it does, answers a poke, with its name and one short line that says who it is. Those not found yet are only a sleeping shadow that breathes.

## Pass or stop
- Somebody who sees four of them in grey, without names, tells who is who from the table in 8 of 10 cases.
- A calm jar is still calm: over one minute without a drop, at least 70 % of the jellies are at rest at any time.
- Danger is seen as fast as before.
- Under 0.1 ms on the processor for 60 of them, under 0.3 ms more on the graphics chip, no memory in the loop.
