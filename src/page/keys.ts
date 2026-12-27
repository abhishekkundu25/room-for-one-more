import { JAR, KINDS, type Jar } from "../contract";

export function arrows(jar: Jar) {
  const j = jar.jellies;
  let chosen = -1, wait = 0;

  function free(i: number) {
    return j.id[i] && j.place[i] && j.place[i] !== 3 && j.mate[i] < 0;
  }

  function nearest(dx: number, dy: number, match: boolean) {
    const x = chosen < 0 ? 0 : j.x[chosen], y = chosen < 0 ? JAR.rim / 2 : j.y[chosen];
    let slot = -1, best = Infinity;
    for (let i = 0; i < j.end; i++) {
      if (i === chosen || !free(i)) continue;
      if (match && j.kind[i] !== j.kind[chosen]) {
        const wild = j.guest?.[i] === 1 || j.guest?.[chosen] === 1;
        if (!wild || Math.max(j.kind[i], j.kind[chosen]) === KINDS - 1) continue;
      }
      const u = j.x[i] - x, v = j.y[i] - y;
      // Give the four directions a little overlap so diagonals are easy to reach.
      if ((dx || dy) && u * dx + v * dy <= .5 * Math.abs(v * dx - u * dy)) continue;
      const d = u * u + v * v;
      if (d < best) { slot = i; best = d; }
    }
    return slot;
  }

  function select() {
    if (!free(chosen)) {
      chosen = -1;
      chosen = nearest(0, 0, false);
    }
    return chosen;
  }

  return {
    clear() { chosen = -1; },
    step(dt: number) {
      wait = Math.max(0, wait - dt);
      return chosen < 0 ? -1 : select();
    },
    select,
    move(code: string) {
      select();
      const dx = Number(code === "ArrowRight") - Number(code === "ArrowLeft");
      const dy = Number(code === "ArrowUp") - Number(code === "ArrowDown");
      const next = nearest(dx, dy, false);
      if (next >= 0) chosen = next;
    },
    toss() {
      if (wait > 1e-9 || select() < 0) return;
      const to = nearest(0, 0, true);
      const x = j.x[chosen], y = j.y[chosen];
      if (to < 0) {
        jar.poke?.(x, y, .32);
        jar.poke?.(0, 0, 0);
        return;
      }
      const slot = jar.grab?.(x, y, 0) ?? -1;
      if (slot < 0) return;
      jar.drag?.(j.x[to], j.y[to], 0);
      jar.letGo?.(0);
      wait = .45;
      return slot;
    },
  };
}
