import { RING, type Game, type Picture } from "../contract";

export function focusRing(ring: HTMLElement, canvas: HTMLCanvasElement, game: Game, picture: Picture) {
  const j = game.jar.jellies;
  let lastX = 0, lastY = 0, lastWidth = 0, lastHeight = 0;
  return () => {
    if (document.activeElement === canvas && !document.body.classList.contains("pointer") &&
        game.state.phase === "ready" && !game.state.floats) {
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i] || j.place[i] !== 0) continue;
        // The edges follow the moving skin, which can trail behind the aim.
        let l = Infinity, r = -Infinity, top = -Infinity, bottom = Infinity;
        for (let k = i * RING * 2; k < (i + 1) * RING * 2; k += 2) {
          l = Math.min(l, j.ring[k]);
          r = Math.max(r, j.ring[k]);
          top = Math.max(top, j.ring[k + 1]);
          bottom = Math.min(bottom, j.ring[k + 1]);
        }
        const a = picture.onScreen(l, top), b = picture.onScreen(r, bottom);
        const x = Math.round(a.x), y = Math.round(a.y);
        const w = Math.round(b.x - a.x), h = Math.round(b.y - a.y);
        if (x !== lastX || y !== lastY) ring.style.transform = `translate(${x}px,${y}px)`;
        if (w !== lastWidth) ring.style.width = w + "px";
        if (h !== lastHeight) ring.style.height = h + "px";
        lastX = x;
        lastY = y;
        lastWidth = w;
        lastHeight = h;
        if (ring.hidden) ring.hidden = false;
        return;
      }
    }
    if (!ring.hidden) ring.hidden = true;
  };
}
