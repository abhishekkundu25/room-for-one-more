import { JAR, KINDS, RADIUS, STAR_BONUS, type GameEvent, type Guest, type Jar, type JarEvent, type MakeGame, type Mode, type State } from "../contract.ts";
import { feats } from "./feats.ts";
import { read, type Brim, type Ripening, type Save } from "./save.ts";

function pairs(jar: Jar) {
  const j = jar.jellies;
  let singles = 0, count = 0, wild = false, target = false;
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || !j.place[i] || j.place[i] === 3) continue;
    if (j.guest?.[i] === 1) { wild = true; continue; }
    target = true;
    const bit = 1 << j.kind[i];
    if (singles & bit) count++;
    singles ^= bit;
  }
  return count + Number(wild && target);
}

function overhang(jar: Jar, i: number) {
  const j = jar.jellies;
  return 1 - (.5 - Math.abs(j.x[i])) / RADIUS[j.kind[i]];
}

function onRim(jar: Jar) {
  const j = jar.jellies;
  let lip = -1;
  for (let i = 0; i < j.end; i++) {
    if (!j.id[i] || j.place[i] !== 2 || j.mate[i] >= 0 || j.y[i] < JAR.rim) continue;
    if (overhang(jar, i) > (lip < 0 ? 0 : overhang(jar, lip))) lip = i;
  }
  return lip;
}

function danger(jar: Jar, lip: number) {
  const height = (jar.top / JAR.rim - .78) / .36;
  const rim = lip < 0 ? 0 : .75 + .25 * overhang(jar, lip);
  return Math.min(1, Math.max(height, rim));
}

export const makeGame: MakeGame = (makeJar, keep, now) => {
  const jar = makeJar(0);
  const saved = read(keep);
  const made: number[] = saved?.made ?? Array(KINDS).fill(0);
  const goals = feats(saved);
  const state: { -readonly [K in keyof State]-?: State[K] } = {
    mode: saved?.mode ?? "free", phase: "ready", holds: 0, next: 0, total: 0, best: saved?.best ?? 0,
    drops: 0, danger: 0, made, juice: 0, hasStar: false, floats: 0, pace: 1, get feat() { return goals.current; },
    get guestsSeen() { return lessons; },
  };
  const events: GameEvent[] = [];
  let seed = 0, x = 0, wait = 0, chain = 0, largest = 0;
  let out = -1, falling = 0, quiet = 0, level = 0, settle = 0;
  const queue = (e: GameEvent) => events.push(e);
  let bursts = 0, uses = 0, merges = 0, safe = 0, airGain = 0, ground = 0, grace = 0;
  let lessons = saved?.lessons ?? 0;
  let taughtRipe = saved?.taughtRipe ?? false;
  let ripening: Ripening[] = [];
  let brim: Brim | undefined;
  let praise: Extract<GameEvent, { kind: "word" }> | undefined;
  let pause = 0;
  // A keyboard throw can grab and release between two steps.
  const grab = jar.grab?.bind(jar);
  if (grab) jar.grab = (x, y, finger) => {
    const slot = grab(x, y, finger);
    if (slot >= 0 && grace) { grace = 0; unsaved = true; }
    return slot;
  };
  let visit = 0, hand: Guest = 0, gold = 0;
  let edge = -1, slow = 0, silence = 0;
  let held = -1, dropped = -1, aim = 0, direct = false;
  let secret = 0, cx = 0, cy = 0;
  let heard: (event: GameEvent) => void;
  // A chain or a float changes something many times a second, and each time the whole jar is written.
  let unsaved = false, sinceSave = Infinity;

  function save() {
    unsaved = false;
    sinceSave = 0;
    const { mode, best, total, drops, holds, next } = state;
    const run = out < 0 ? {
      holds, next, drops, total, seed, x, wait, chain, largest, jar: jar.save(),
      star: { juice: state.juice, floats: state.floats, uses, merges, safe, airGain, grace, ground, bursts },
      guests: { visit, hand, gold },
      shot: { dropped, aim, direct },
      slow: Math.max(0, slow), pace: state.pace,
      ripening: ripening.length ? ripening : undefined, brim, pause: Math.max(0, pause),
      secret: secret > 0 ? { cx, cy, left: secret } : undefined,
    } : null;
    const record: Save = { version: 2, mode, best, made, feats: goals.bits, records: goals.records, lessons, taughtRipe, run };
    try {
      keep.set("game", JSON.stringify(record));
    } catch {
      // A full store must not stop play.
    }
  }

  function draw() {
    seed = (seed + 0x9e3779b9) >>> 0;
    let bits = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    bits = Math.imul(bits ^ (bits >>> 15), 0x735a2d97);
    const p = ((bits ^ (bits >>> 15)) >>> 0) / 4294967296;
    // Two kinds through drop six give the opening lesson a chance even with a wandering hand.
    if (state.drops < 5) return p < .52 ? 1 : 2;
    const late = Math.min(1, Math.max(0, (state.drops - 78) / 56));
    if (p < .20 - .10 * late) return 0;
    if (p < .40 - .19 * late) return 1;
    if (p < .60 - .25 * late) return 2;
    return p < .80 - .18 * late ? 3 : 4;
  }

  function ready() {
    state.phase = "ready";
    held = jar.hold(state.holds, x, hand);
    let lesson: string | undefined;
    if (hand && !(lessons & hand)) {
      lessons |= hand;
      lesson = hand === 2 ? "Gold: melt it soon for x10" : "This one melts with anything";
    }
    events.push({ kind: "ready", holds: state.holds, next: state.next, lesson });
  }

  function start(mode: Mode) {
    jar.clear();
    events.length = 0;
    const date = now();
    seed = mode === "today" ? Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 : Math.random() * 4294967296;
    x = wait = chain = largest = falling = quiet = level = settle = secret = 0;
    out = edge = dropped = -1;
    direct = false;
    state.pace = 1;
    hand = gold = slow = silence = airGain = grace = 0;
    praise = brim = undefined;
    ripening = [];
    pause = 0;
    visit = made.some(n => n > 0) ? 15 + (Math.floor(seed) % 6) : 0;
    bursts = uses = merges = safe = ground = state.floats = state.juice = 0;
    state.hasStar = false;
    state.mode = mode;
    state.drops = state.total = state.danger = 0;
    state.holds = draw();
    state.next = draw();
    ready();
    save();
  }

  function resume(run: NonNullable<Save["run"]>) {
    jar.load(run.jar);
    ({ seed, x, wait, chain, largest } = run);
    if (run.shot) ({ dropped, aim, direct } = run.shot);
    slow = run.slow ?? 0;
    if (slow) state.pace = run.pace ?? .3;
    if (run.guests) ({ visit, hand, gold } = run.guests);
    if (run.star) {
      bursts = run.star.bursts ?? 0;
      airGain = run.star.airGain ?? 0;
      grace = run.star.grace ?? 0;
      ground = run.star.ground ?? (run.star.uses ? 0 : run.total);
      ({ uses, merges, safe } = run.star);
      state.juice = run.star.juice;
      state.hasStar = state.juice === 1;
      state.floats = run.star.floats;
      if (state.floats) events.push({ kind: "float", on: true, seconds: state.floats, merges });
    }
    if (!state.floats && !safe) {
      const lip = onRim(jar);
      if (lip >= 0 && overhang(jar, lip) >= .5) edge = lip;
    }
    if (run.secret) {
      ({ cx, cy, left: secret } = run.secret);
      jar.pull(cx, cy, 1, 2);
      settle = secret;
    }
    pause = run.pause ?? 0;
    ripening = run.ripening ?? [];
    brim = run.brim;
    if (brim) events.push({ kind: "brim", slot: brim.slot, seconds: brim.left });
    state.drops = run.drops;
    state.total = run.total;
    state.holds = run.holds;
    state.next = run.next;
    if (wait > 0) state.phase = "falling";
    else ready();
  }

  function slowDown(pace = .3) {
    slow = .36;
    state.pace = pace;
  }

  function word(text: string, x: number, y: number, size: number) {
    heard({ kind: "word", text, x, y, size });
    silence = 7;
  }

  function finishWord(tell: (event: GameEvent) => void) {
    if (praise && !silence) {
      tell(praise);
      silence = 7;
    }
    praise = undefined;
  }

  function listen(event: JarEvent) {
    heard(event);
    if (event.kind === "out" && out < 0) {
      out = event.slot;
      state.phase = "falling";
      quiet = 0;
      save();
    }
    if (event.kind === "melt" || event.kind === "land") quiet = 0;
    if (event.kind === "melt" && (event.a === dropped || event.b === dropped)) {
      const other = event.a === dropped ? event.b : event.a;
      const j = jar.jellies;
      direct = Math.abs(j.x[other] - aim) <= .7 * RADIUS[j.kind[other]];
      dropped = -1;
    }
    if (event.kind !== "merge") return;
    const { of, slot, x, y } = event;
    const base = slot < 0 ? 15000 : Math.round(10 * 1.6 ** of);
    const goldBonus = event.guest === 2 ? 10 : 1;
    const multiplier = (state.hasStar ? STAR_BONUS : 1) * goldBonus;
    const times = state.floats ? ++merges * goldBonus : (direct ? 3 : 1) * multiplier;
    let gain = base * times;
    if (!state.floats) gain += 10 * chain * multiplier;
    chain++;
    if (state.floats) {
      goals.reach("air", merges, heard);
    } else if (!state.hasStar && out < 0) {
      const cost = bursts ? 120 + 60 * bursts : Math.max(60, 120 - uses * 10);
      state.juice = Math.min(1, state.juice + (3 + of + Math.min(4, chain)) / cost);
      heard({ kind: "juice", level: state.juice });
      if (state.juice === 1) {
        state.hasStar = true;
        heard({ kind: "star" });
        goals.reach("star", 1, heard);
      }
    }
    if (event.guest) goals.reach(event.guest === 2 ? "gold" : "wild", 1, heard);
    if (state.floats) {
      // Gold multiplies the merge, never the points earned before this float.
      if (!pairs(jar)) gain += Math.min(12000, 500 + Math.floor(ground / 2));
      airGain += gain;
    } else {
      ground += gain;
      goals.reach("chain", chain, heard);
      if (of >= 7 || chain === 4) slowDown();
    }
    if (!state.floats && slot >= 0) {
      const text = chain >= 4 ? chain + " in a row!"
        : of >= 7 ? (of === 9 ? "Giant!" : "Huge!")
        : event.guest === 2 ? "Gold ×10" : event.guest === 1 && of >= 5 ? "Wild +1" : "";
      if (text) praise = { kind: "word", text, x, y, size: of >= 7 ? 3 : 2 };
      pause = .7;
    }
    state.total += gain;
    heard({ kind: "score", gain, base, times, total: state.total, chain, x, y, of });
    if (slot >= 0) {
      if (of + 1 === KINDS - 1) heard({ kind: "ripe", slot, share: 0 });
      goals.reach("kind", of + 1, heard);
      largest = Math.max(largest, of + 1);
      if (++made[of + 1] === 1) heard({ kind: "found", of: of + 1, slot });
    } else {
      cx = x;
      cy = y;
      secret = 1;
      jar.pull(x, y, 1, 2);
      heard({ kind: "secret", x, y, progress: 0 });
    }
    quiet = 0;
    settle = 1;
  }

  function float() {
    if (!state.hasStar || out >= 0 || state.floats) return;
    if (brim) { brim.float = unsaved = true; return; }
    const j = jar.jellies;
    let count = 0;
    for (let i = 0; i < j.end; i++) if (j.id[i] && j.place[i]) count++;
    state.floats = Math.min(10, 6 + Math.max(0, pairs(jar) - 3) * .75);
    state.hasStar = false;
    state.juice = state.danger = merges = chain = 0;
    state.pace = 1;
    slow = airGain = safe = 0;
    grace = 2.5;
    if (edge < 0) finishWord(queue);
    else praise = undefined;
    direct = false;
    dropped = -1;
    if (edge >= 0) {
      events.push({ kind: "word", text: "Saved!", x: j.x[edge], y: j.y[edge], size: 3 });
      goals.reach("rescue", 1, queue);
      silence = 7;
      edge = -1;
    }
    goals.reach("crowd", count, queue);
    goals.reach("float", ++uses, queue);
    jar.float?.(true);
    events.push({ kind: "juice", level: 0 }, { kind: "float", on: true, seconds: state.floats, merges });
    save();
  }

  function countDrop() {
    const j = jar.jellies;
    if (!j.ripe) return;
    // Several quick drops can land before the pile comes to rest.
    for (let slot = 0; slot < j.end; slot++) {
      if (!j.id[slot] || j.kind[slot] !== KINDS - 1 || j.place[slot] !== 2 || brim?.slot === slot) continue;
      const pending = ripening.find(p => p.id === j.id[slot]);
      if (pending) pending.drops = Math.min(12, pending.drops + 1);
      else ripening.push({ slot, id: j.id[slot], drops: Math.min(12, Math.round(12 * j.ripe[slot]) + 1) });
    }
  }

  function ripen() {
    const j = jar.jellies;
    if (!j.ripe || jar.unrest >= .05 || state.floats || wait || secret || out >= 0) return;
    for (let i = 0; i < j.end; i++) if (j.id[i] && (j.place[i] === 1 || j.mate[i] >= 0)) return;
    for (let i = ripening.length - 1; i >= 0; i--) {
      const { slot, id, drops } = ripening[i];
      if (j.id[slot] === id && j.kind[slot] === KINDS - 1 && j.place[slot] === 2) {
        if (Math.round(j.ripe[slot] * 12) < drops) {
          const lesson = !taughtRipe && drops >= 9 ? "It is ripe. Match it, or let it burst" : undefined;
          if (lesson) taughtRipe = true;
          unsaved = true;
          jar.ripen?.(slot, drops / 12);
          heard({ kind: "ripe", slot, share: drops / 12, lesson });
        }
        if (drops === 12) {
          if (brim || safe || pause > 0 || onRim(jar) >= 0 || !jar.burst) continue;
          brim = { slot, left: .25, float: false };
          heard({ kind: "brim", slot, seconds: brim.left });
        }
      }
      ripening.splice(i, 1);
      unsaved = true;
    }
  }

  function burst(slot: number) {
    const j = jar.jellies, x = j.x[slot], y = j.y[slot], gain = 6000;
    if (!j.id[slot] || j.ripe?.[slot] !== 1 || j.kind[slot] !== KINDS - 1 || j.mate[slot] >= 0) return;
    jar.burst?.(slot);
    if (j.id[slot]) return;
    bursts++;
    safe = settle = 2;
    state.danger = 0;
    state.total += gain;
    ground += gain;
    heard({ kind: "burst", slot, x, y, gain });
    word("Cloudburst!", x, y, 3);
    goals.reach("burst", 1, heard);
  }

  function advance(dt: number) {
    sinceSave += dt;
    goals.step(dt, heard);
    if (state.phase === "over") {
      jar.step(dt, heard);
      return;
    }
    if (brim) {
      unsaved = true;
      if ((brim.left -= dt) <= 1e-9) {
        const pending = brim;
        brim = undefined;
        burst(pending.slot);
        if (pending.float) float();
      }
      return;
    }
    const before = state.total;
    const elapsed = dt * state.pace;
    if (secret > 0) {
      secret = Math.max(0, secret - elapsed);
      if (!secret) jar.pull(cx, cy, 0, 0);
      heard({ kind: "secret", x: cx, y: cy, progress: 1 - secret });
    }
    if (slow > 0 && (slow -= dt) <= 0) state.pace = 1;
    silence = Math.max(0, silence - dt);
    jar.step(elapsed, listen);
    let changed = before !== state.total;
    const clear = state.floats > 0 && !pairs(jar);
    if (clear) {
      grace = 0;
      state.floats = Math.min(state.floats, .65);
    }
    const reading = Math.min(grace, dt);
    grace -= reading;
    safe = Math.max(0, safe - elapsed);
    if (state.floats && (state.floats -= dt - reading) <= 1e-9) {
      state.floats = 0;
      jar.letGo?.();
      jar.float?.(false);
      safe = 2;
      settle = 2;
      heard({ kind: "float", on: false, seconds: 0, merges, gain: airGain });
      if (clear) word("Clear sky", 0, .75, 3);
      else if (merges) word(merges === 1 ? "One merge!" : merges + " merges!", 0, .75, 3);
      ground = chain = 0;
    }
    if (state.floats || safe) changed = true;
    if (pause > 0) pause -= elapsed;
    if (praise && pause <= 0 && !jar.jellies.mate.some((mate, i) => mate >= 0 && jar.jellies.id[i])) {
      finishWord(heard);
    }
    const lip = state.floats || safe || out >= 0 ? -1 : onRim(jar);
    const tipping = lip >= 0 && overhang(jar, lip) >= .5 ? lip : -1;
    if (tipping >= 0 && tipping !== edge) slowDown(.1);
    edge = tipping;
    const target = state.floats || safe ? 0 : danger(jar, lip);
    state.danger = out < 0 ? Math.max(state.danger - dt, Math.min(state.danger + 2 * dt, target)) : 1;
    const tenth = Math.floor(state.danger * 10);
    if (tenth !== level) {
      level = tenth;
      heard({ kind: "danger", level: level / 10 });
    }
    if (out >= 0) {
      // Give the last landing time to start a melt. Each link buys the next the same time.
      quiet += dt;
      falling += dt;
      const j = jar.jellies;
      if (falling < 2.5 && j.id[out] && j.y[out] > RADIUS[j.kind[out]] * 1.08) return;
      if (quiet < .7 || secret > 0) return;
      for (let i = 0; i < j.end; i++) if (j.id[i] && j.mate[i] >= 0) return;
      const { total } = state, isBest = total > state.best;
      state.phase = "over";
      state.best = Math.max(state.best, total);
      save();
      heard({ kind: "over", total, best: state.best, isBest, largest, slot: out });
      return;
    }
    if (wait > 0 && (wait -= dt) <= 1e-9) {
      wait = 0;
      state.holds = state.next;
      state.next = draw();
      if (visit && state.drops + 1 >= visit && !jar.jellies.guest?.some((g, i) => g && jar.jellies.id[i])) {
        const roll = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad) >>> 0;
        visit = state.drops + 1 + 15 + (roll >>> 1) % 6;
        hand = roll & 1 ? 1 : 2;
      }
      ready();
      changed = true;
    }
    if (ripening.length) ripen();
    if (settle > 0 && (settle -= dt) <= 0) changed = true;
    if (changed) unsaved = true;
    if (unsaved && sinceSave >= 2) save();
  }

  if (saved?.run) {
    try { resume(saved.run); }
    catch { start(state.mode); }
  } else start(state.mode);

  return {
    jar, state, start, float,
    save() { if (unsaved) save(); },
    aim(at) {
      if (out >= 0 || !Number.isFinite(at)) return;
      x = Math.max(-.5, Math.min(.5, at));
      jar.aim(x);
    },
    drop() {
      if (state.floats || state.phase !== "ready") return;
      finishWord(queue);
      state.phase = "falling";
      countDrop();
      state.drops++;
      goals.reach("drops", state.drops, queue);
      if (gold && state.drops > gold) {
        const j = jar.jellies;
        for (let i = 0; i < j.end; i++) if (j.id[i] && j.guest?.[i] === 2 && j.place[i]) jar.tame?.(i);
        gold = 0;
      }
      if (hand === 2) gold = state.drops + 8;
      hand = 0;
      made[state.holds]++;
      largest = Math.max(largest, state.holds);
      chain = 0;
      wait = .45;
      settle = 1.5;
      direct = false;
      dropped = held;
      aim = jar.jellies.x[held];
      jar.drop();
      events.push({ kind: "drop", of: state.holds, x: aim });
      save();
    },
    step(dt, hear) {
      heard = hear;
      for (const event of events) heard(event);
      events.length = 0;
      while (dt > 1e-10) {
        const part = Math.min(dt, .05, brim?.left ?? Infinity, state.floats || Infinity, wait > 0 && out < 0 ? wait : Infinity);
        advance(part);
        dt -= part;
      }
      for (const event of events) heard(event);
      events.length = 0;
    },
  };
};
