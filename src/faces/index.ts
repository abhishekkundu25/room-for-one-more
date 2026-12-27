import { MOST, type Faces } from "../contract";
import { LOOKS } from "../picture/kinds/looks";

export function makeFaces(): Faces {
  const now = Array.from({ length: MOST }, () => ({ open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0 }));
  const startle = new Float32Array(MOST);
  return {
    now,
    hear(event) {
      if (event.kind === "land") startle[event.slot] = event.force;
    },
    step(dt, j) {
      let hand = -1;
      for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i] === 0) hand = i;
      for (let i = 0; i < j.end; i++) {
        if (!j.id[i]) continue;
        const face = now[i], look = LOOKS[j.kind[i]];
        const speed = 1 - Math.exp(-dt / look.notice);
        const target = j.mate[i] >= 0 ? j.mate[i] : hand;
        const dx = target < 0 ? 0 : j.x[target] - j.x[i];
        const dy = target < 0 ? 0 : j.y[target] - j.y[i];
        const length = Math.max(.12, Math.hypot(dx, dy));
        face.lookX += (dx / length - face.lookX) * speed;
        face.lookY += (dy / length - face.lookY) * speed;
        face.squint = j.press[i];
        face.wide = startle[i];
        startle[i] = Math.max(0, startle[i] - dt * 3);
        const awake = j.place[i] < 2 || j.age[i] < look.linger || face.wide > 0;
        face.open += ((awake ? look.lift : 0) - face.open) * speed;
      }
    },
  };
}
