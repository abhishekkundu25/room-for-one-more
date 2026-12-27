# The eleven

Open `kinds.html` in development. The portraits come from the same picture as the jar. The second row uses the camera scale at 390 × 844. The interactive pile has fixed centres and squeezes the rings to fit all eleven. Hold any one, then let go. For a single resting jelly use `kinds.html?solo=10` and add `&time=6` to see its light six seconds later. Use `kinds.html?spill` for the end of a seeded game at phone size. The pile watches the first jelly out, which looks back into the jar.

`node scripts/kinds.mjs` builds the gallery into `.builds/06/site`, checks every press target, saves the moods, the full set, both top kinds and the two red-green simulations. It compares Cloud Nine at zero and six seconds, including a still frame under reduced motion. Add `webkit` to check the gallery and presses in WebKit. Run these separately on port 5760.

## Adjusting a kind

- The mould, transmitted light, cloud, filling and eye proportions live in `LOOKS`. Eye separation is centre to centre, eye size is a radius. The golden tint of flakes brings out the opal band. Gold in a swirl picks out the fine thread. The shelf and Next are stills, so refresh them with `node scripts/page-art.mjs` after changing a look.
- The shader uses local coordinates beneath the moving skin. Each filling takes a fixed number of operations for its style. Seeds, bubbles and flakes use two refracted planes, one cell per plane, with no texture, search or particle list. The opal band takes about 26 seconds to circle and shares the picture's clock.
- `notice` controls reaction time, `linger` controls time awake and `lift` is the resting height of an open lid. Slot identity staggers the responses. A merge or impact overrides the delay. A spill takes priority over a mate, then the hand. Breathing moves the closed lids slightly.
- Run `npx vitest run src/faces/index.test.ts src/picture/kinds/looks.test.ts`. All 55 pairs must differ in transmitted RGB by at least 0.20 in Euclidean distance or differ in both filling and mould by at least three ridges. The two colour transforms are approximations. Check the pictures too. The heap test checks stable face identities and looks for sustained allocation after warmup. It cannot exclude occasional runtime allocations.
