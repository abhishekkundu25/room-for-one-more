import { RING, type Faces, type Game } from "../contract";

export const POUR_TIME = .35;

// Only the picture sees the old pile. The player can aim in the new jar right away.
export function pour(game: Game, faces: Faces) {
  const live = game.jar.jellies;
  const pile = structuredClone(live);
  const hand = pile.id.findIndex((id, i) => !id || !pile.place[i]);
  if (hand < 0) return;
  if (pile.guest) pile.guest[hand] = 0;
  const jellies = { ...pile, end: Math.max(hand + 1, pile.end) };
  const scene = { ...game, jar: { ...game.jar, jellies } };
  const now = faces.now.map(face => ({ ...face }));
  const eyes = { ...faces, now };
  const span = 2 * RING;
  for (let i = 0; i < pile.end; i++) {
    // Neither the camera nor the landing guide should follow the departing jellies.
    pile.place[i] = 1;
    pile.vy[i] = -.8 + Math.min(1.2, pile.y[i]) * .65;
  }
  let time = 0;
  return {
    scene, eyes,
    step(dt: number) {
      time += dt;
      if (time >= POUR_TIME || live.end !== 1) return false;
      for (let i = 0; i < pile.end; i++) {
        if (!pile.id[i] || i === hand) continue;
        const dy = (pile.vy[i] - 22 * dt) * dt;
        pile.vy[i] -= 44 * dt;
        pile.y[i] += dy;
        for (let k = i * span + 1; k < (i + 1) * span; k += 2) pile.ring[k] += dy;
        if (pile.y[i] < -.55) pile.id[i] = 0;
      }
      // The opening jelly can be moving, or already falling through the emptied glass.
      pile.id[hand] = live.id[0];
      pile.kind[hand] = live.kind[0];
      pile.place[hand] = live.place[0];
      pile.x[hand] = live.x[0];
      pile.y[hand] = live.y[0];
      for (let k = 0; k < span; k++) pile.ring[hand * span + k] = live.ring[k];
      now[hand] = faces.now[0];
      return true;
    },
  };
}
