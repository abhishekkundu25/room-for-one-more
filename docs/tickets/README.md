# Tickets of phase 1: a jar one wants to touch

Design: [../design.md](../design.md). Contract: `src/contract.ts`.

| # | Ticket | Files | Status |
|---|---|---|---|
| 01 | [The soft jar](01-jar.md) | `src/jar/`, `scripts/jar*`, `docs/jar.md` | |
| 02 | [Rules and players](02-rules.md) | `src/rules/`, `scripts/rules*`, `docs/rules.md` | |
| 03 | [The picture](03-picture.md) | `src/picture/` but not `src/picture/kinds/`, `scripts/picture*`, `docs/picture.md` | |
| 04 | [The page](04-page.md) | `index.html`, `src/main.ts`, `src/page/`, `src/sw.js`, `public/`, `vite.config.ts`, `scripts/page*`, `docs/page.md` | |
| 05 | [Sound and music](05-sound.md) | `src/sound/`, `scripts/sound*`, `docs/sound.md` | |
| 06 | [The eleven and their eyes](06-kinds.md) | `src/picture/kinds/`, `src/faces/`, `scripts/kinds*`, `kinds.html`, `docs/kinds.md` | |

All start together. Each entry file exists from the first hour as the simplest thing that fulfils the contract, so nobody waits: `src/jar/index.ts` exports `makeJar`, `src/rules/index.ts` exports `makeGame`, `src/picture/index.ts` exports `makePicture(canvas)`, `src/sound/index.ts` exports `makeSound()`, `src/picture/kinds/looks.ts` exports `LOOKS`, `src/faces/index.ts` exports `makeFaces()`.
