import { makeJar } from "../src/jar/index.ts";
import { RING, type JarEvent } from "../src/contract.ts";
const jar = makeJar(3),
  j = jar.jellies,
  trial = makeJar(3);
let seed = 4289,
  pairs = 0,
  hit = 0,
  both = 0,
  successful = 0,
  close = 0,
  closeHit = 0,
  heights = 0,
  scenes = 0,
  tries = 0;
const quiet = () => {};
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
while (scenes < Number(process.argv[2] ?? 25) && ++tries < 2000) {
  jar.clear();
  let lost = false;
  for (let n = 0; n < 110 && !lost; n++) {
    jar.hold(Math.floor(random() * 5), random() - 0.5);
    jar.drop();
    jar.step(0.8, (e) => {
      if (e.kind === "out") lost = true;
    });
    if (j.id.filter(Boolean).length === 25) break;
  }
  if (lost || j.id.filter(Boolean).length !== 25) continue;
  jar.float!(true);
  jar.step(1.25, quiet);
  if (j.id.filter(Boolean).length !== 25) continue;
  const snapshot = jar.save();
  let height = 0;
  for (let i = 0; i < j.end; i++)
    if (j.id[i]) for (let p = 0; p < RING; p++) height = Math.max(height, j.ring[(i * RING + p) * 2 + 1]);
  heights += height;
  scenes++;
  function flick(i: number, k: number) {
    trial.load(snapshot);
    if (trial.grab!(j.x[i], j.y[i]) !== i) return false;
    trial.drag!(j.x[k], j.y[k]);
    let reached = false,
      match = false;
    function hear(e: JarEvent) {
      if (e.kind === "melt" && (e.a === i || e.b === i) && trial.jellies.id[i] === j.id[i]) match = true;
      if (
        e.kind === "melt" &&
        ((e.a === i && e.b === k) || (e.b === i && e.a === k)) &&
        trial.jellies.id[i] === j.id[i] &&
        trial.jellies.id[k] === j.id[k]
      )
        reached = true;
    }
    trial.step(1 / 30, hear);
    trial.letGo!();
    trial.step(0.7, hear);
    if (match) successful++;
    return reached;
  }
  for (let i = 0; i < j.end; i++)
    if (j.id[i] && j.mate[i] < 0)
      for (let k = 0; k < i; k++)
        if (j.id[k] && j.mate[k] < 0 && j.kind[k] === j.kind[i]) {
          pairs++;
          const a = flick(i, k),
            b = flick(k, i);
          if (Math.hypot(j.x[i] - j.x[k], j.y[i] - j.y[k]) < 0.6) {
            close++;
            if (a || b) closeHit++;
          }
          if (a || b) hit++;
          if (a && b) both++;
        }
}
console.log({ tries, scenes, pairs, hit, both, successful, close, closeHit, height: heights / scenes });
