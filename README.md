# Room for One More

Two alike melt into a bigger one. Keep them all in the jar.

**[Play it in your browser](https://abhishekkundu25.github.io/room-for-one-more/)**, on a computer or a phone.

![A glass jar full of soft, glowing jellies](public/preview.jpg)

Every jelly is a real soft body: it squeezes into gaps, sags under the others and melts into its twin. Merges fill a star. Tap it, gravity goes, and you throw jellies at each other until it comes back. It is over when one slides over the rim.

Each of them is somebody: Pip worries, Fizz cannot stop laughing, Velvet is easily offended. The button at the lower left opens the family album, where one can meet and poke those one has found.

## Play

| | |
|---|---|
| Aim and drop | move and let go, or click, or arrows and space |
| Use the star | tap it, or F |
| While they float | grab and throw, with two fingers if you like; or arrows and space |
| New game, sound | R, M |

It works offline after the first visit. Nothing is tracked and nothing is sent anywhere.

## Work on it

```sh
npm ci
npm run dev
npm test
npm run build
```

`src/contract.ts` says how the parts talk to each other. [docs/design.md](docs/design.md) is the idea behind it, with one spoiler, and [docs](docs) explains the jar, the rules, the picture, the sound and the page. [docs/performance.md](docs/performance.md) says what it costs. There is no engine and no library under it: the game is about 140 kB in all.
