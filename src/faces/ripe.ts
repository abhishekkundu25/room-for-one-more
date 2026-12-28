import { KINDS, MOST, type Face, type GameEvent, type Jellies } from "../contract";
import { cast, role } from "./characters";
import { play } from "./expression";

function ease(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}

function look(face: Face, dx: number, dy: number, strength: number) {
  const d = Math.max(.01, Math.sqrt(dx * dx + dy * dy));
  face.lookX += (dx / d - face.lookX) * strength;
  face.lookY += (dy / d - face.lookY) * strength;
}

export class Ripening {
  brim = -1;
  private gasp = -1;
  private laugh = -1;
  private since = -1;
  private x = 0;
  private y = 0;
  private readonly wet = new Int32Array(MOST);
  private readonly beside = new Int16Array(MOST);
  private readonly delay = new Float32Array(MOST);
  private readonly cue = new Float32Array(MOST);
  private span = 0;
  private readonly answer = { scene: cast[0].drenched, time: 0, x: 0, y: 0 };

  get splashing() { return this.since >= 0; }

  hear(event: GameEvent) {
    if (event.kind === "brim") {
      this.brim = event.slot;
    } else if (event.kind === "burst") {
      this.brim = -1;
      this.since = 0;
      this.x = event.x;
      this.y = event.y;
    }
  }

  clear() {
    this.brim = this.since = -1;
  }

  step(dt: number, j: Jellies, faces: Face[], cloud: number, quiet: boolean) {
    if (this.brim !== cloud) this.brim = -1;
    if (this.splashing) this.splash(dt, j, faces);
    if (cloud < 0 || !j.ripe) return;
    const share = j.ripe[cloud];
    const hold = this.brim >= 0;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || j.mate[i] >= 0) continue;
      const f = faces[i];
      if (j.kind[i] === KINDS - 1) {
        const glad = i === this.brim;
        const peek = !glad && (hold || (this.splashing && this.since < .9));
        const ripe = j.ripe[i];
        f.open = glad ? 1 : peek ? .54 : 0;
        f.wide = glad ? 1 : 0;
        f.wink = f.lid = f.squint = 0;
        f.lookX = 0;
        f.lookY = glad ? .16 : .06;
        if (peek) {
          const dx = (hold ? j.x[cloud] : this.x) - j.x[i];
          f.wink = dx < 0 ? 1 : -1;
          look(f, dx, (hold ? j.y[cloud] : this.y) - j.y[i], .8);
        }
        f.mouth = .7 + .3 * ripe;
        f.smile = glad ? 1 : .32 + .62 * ripe;
        f.gape = glad ? .6 : 0;
        f.warmth = glad ? 1 : .14 + .36 * ripe;
        continue;
      }
      if (hold) {
        // The rules freeze the jar for the entire breath. Set the final
        // pose on the first frame, including on a mid-breath reload.
        look(f, j.x[cloud] - j.x[i], j.y[cloud] - j.y[i], 1);
        f.open = 1;
        f.wide = .36 + .5 * cast[role(j.kind[i], j.guest?.[i])].rest.wide;
        f.squint = f.lid = f.wink = 0;
      } else if (!quiet && !this.splashing && share >= .75 && j.place[i] === 2 && !f.mouth && !j.poke?.[i]) {
        // Long lids linger. The looks come closer together at each landing.
        const c = cast[role(j.kind[i], j.guest?.[i])];
        const period = 4.2 - 6 * (share - .75);
        const t = (j.age[cloud] + period * (j.id[i] * .618034 % 1)) % period;
        const amount = ease(t / (.11 + c.blink * .3)) * ease((.67 + c.blink - t) / .25);
        if (!amount) continue;
        look(f, j.x[cloud] - j.x[i], j.y[cloud] - j.y[i], amount);
        f.open += (Math.max(.5, c.rest.open) - f.open) * amount;
        f.wide += (c.rest.wide * .5 - f.wide) * amount;
        f.squint *= 1 - amount;
        f.lid = c.rest.lid * amount;
        f.wink = c.rest.wink * amount;
      }
    }
  }

  // Pick partners once, before the pile falls through the space left behind.
  private soak(j: Jellies) {
    this.wet.fill(0);
    this.beside.fill(-1);
    this.gasp = this.laugh = -1;
    let count = 0;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || j.place[i] !== 2 || j.mate[i] >= 0 || j.kind[i] === KINDS - 1) continue;
      if (this.gasp < 0 || j.kind[i] === 0) this.gasp = i;
      if (j.kind[i] === 1 || (j.kind[i] === 2 && this.laugh < 0)) this.laugh = i;
      this.wet[i] = j.id[i];
      const dx = j.x[i] - this.x, dy = j.y[i] - this.y;
      this.delay[i] = Math.min(.13, .15 * Math.sqrt(dx * dx + dy * dy));
      this.cue[i] = count++;
    }
    this.span = Math.min(1.35, 12 / Math.max(1, count));
    for (let i = 0; i < j.end; i++) {
      if (!this.wet[i] || this.beside[i] >= 0) continue;
      let nearest = -1, distance = Infinity;
      for (let k = 0; k < j.end; k++) {
        if (!this.wet[k] || k === i) continue;
        const d = (j.x[k] - j.x[i]) ** 2 + (j.y[k] - j.y[i]) ** 2 + (this.beside[k] < 0 ? 0 : 2);
        if (d < distance) {
          nearest = k;
          distance = d;
        }
      }
      this.beside[i] = nearest;
      if (nearest >= 0 && this.beside[nearest] < 0) this.beside[nearest] = i;
    }
  }

  private splash(dt: number, j: Jellies, faces: Face[]) {
    if (!this.since) this.soak(j);
    this.since += dt;
    let active = this.since < .9;
    for (let i = 0; i < j.end; i++) {
      if (!j.id[i] || this.wet[i] !== j.id[i] || j.mate[i] >= 0 || j.poke?.[i]) continue;
      // At most three answers overlap, even in a crowded jar.
      const phase = (this.since - .86) / this.span - this.cue[i] / 3;
      if (phase >= 1) continue;
      active = true;
      const f = faces[i], k = this.beside[i], t = this.since - this.delay[i];
      const paired = k >= 0 && this.wet[k] === j.id[k];
      const dx = (paired ? j.x[k] : this.x) - j.x[i], dy = (paired ? j.y[k] : this.y) - j.y[i];
      const c = cast[role(j.kind[i], j.guest?.[i])];
      const squeeze = ease((t + .05) / .06) * (1 - ease((t - .07 - c.blink * .13) / .09));
      const blink = 1 - ease((Math.abs(t - .27 - c.blink * .21) - .025) / .065);
      const exchange = ease((t - .32) / .18) * ease((1.08 - t) / .25);
      const weight = ease((1.11 - t) / .24);
      look(f, dx, dy, exchange);
      f.open += (.9 * (1 - squeeze) * (1 - blink) - f.open) * weight;
      f.squint += (squeeze - f.squint) * weight;
      f.wide += (.55 * exchange - f.wide) * weight;
      if (phase < 0) {
        // A first gasp and a chuckle. The rest blink the syrup away.
        if (i === this.gasp) {
          f.mouth = ease(t / .1) * ease((.54 - t) / .17);
          f.gape = .79;
        } else if (i === this.laugh) {
          f.mouth = ease((t - .24) / .13) * ease((.73 - t) / .15);
          f.smile = 1;
          f.gape = .52;
        }
        if (i !== this.gasp && c.blink < .2) f.wink = ease((.13 - Math.abs(t - .55)) / .09);
        continue;
      }
      const a = this.answer;
      a.scene = c.drenched;
      a.time = phase * a.scene[a.scene.length - 1].time;
      const d = Math.max(.01, Math.sqrt(dx * dx + dy * dy));
      a.x = dx / d;
      a.y = dy / d;
      play(f, a);
    }
    if (!active) this.since = -1;
  }
}
