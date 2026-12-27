# 04 The page

- [ ] `src/main.ts` joins all parts: one loop, no memory made per picture, sleeps when the tab is hidden, goes on just where it was.
- [ ] Opens with a jelly in the hand. One line of words until the first merge: the goal from the design. No menu, no start button.
- [ ] Touch: the finger may be anywhere, the jelly follows its sideways move at once, let go to drop. A finger that comes down and goes up without a move drops too. Mouse: move and click. Keys: arrows, space, R for a new game, M for sound, and all of it reachable by Tab.
- [ ] iPhone: no magnifier, no selected text, no zoom, no bounce of the page: `preventDefault` on every `touchstart` on the canvas with `passive: false`, buttons must still click. Sound is woken on `pointerdown`, `pointerup`, `touchend` and `keydown`.
- [ ] Score large and still, best small beside it, next jelly small. The gain rises from the place of the merge and joins the score, larger with the chain.
- [ ] The shelf: eleven places, dark shapes for those that were never made. Opens by a small button, never by itself. A new kind made for the first time gets one quiet second of its own, without stopping the game.
- [ ] The end: the picture stays, the pile stays, everything goes a little darker, the score, how far it was to the best, one large button "Again". Playing again within a second. No blame, and words say what to do next.
- [ ] Free and Today, sound and music on or off, in one small drawer. Settings are kept.
- [ ] A picture of the jar with the score to send or save, made here, nothing sent anywhere by itself. Never call the real share function in a test.
- [ ] Offline after the first visit, icon, a preview picture. No fonts or scripts from other places, no tracking, no names of persons.
- [ ] Reduced motion is honoured. Text has contrast of at least 4.5.
- [ ] A script plays whole games with touch and with keys in Chrome and WebKit, at four sizes, without an error.
