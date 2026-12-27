# 02 Rules and players

- [x] `makeGame`: what is in the hand (kinds 0 to 4, small ones more often), next one, points (each merge gives more the larger it is, and more in a chain), best, what was ever made, a game that was left and is still there after a reload, "today" by the date of the player, the end, the secret.
- [x] The next jelly is in the hand 0.45 s after the drop, so that one can play fast, but a chain that runs is never cut off by the end.
- [x] Danger: from how high the pile is, and from a jelly that lies on the rim. It must rise at least 2 s before the end in 9 of 10 games.
- [x] The end is one jelly falling out, as the design says. Prove by players that this works: no way to pile up without end above the rim, no end that comes from nothing, no jelly thrown out by a merge in a jar that is half empty. If it fails, say so and bring numbers with your best repair.
- [x] Players of code in `src/rules/players.ts`: at random, careful (looks for a mate, keeps large ones to one side), and every lazy way you can think of: one place, two places in turns, the lowest spot, as fast as possible, never moving. All of "Pass or stop" as a table from at least 100 games each, run without a browser.
- [x] The eleven sizes and the odds in the hand are yours: change `RADIUS` if the numbers want it, in a commit of its own, and tell all.
- [x] A careful human game should last 4 to 8 minutes. Say how you came to that number.
- [x] Start against a jar of your own with hard circles in `src/rules/flat.ts` for tests, go over to the soft one as soon as 01 has it.
