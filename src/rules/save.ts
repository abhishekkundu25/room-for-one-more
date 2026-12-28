import { KINDS, MOST, RING, type Guest, type JarSave, type Keep, type Mode } from "../contract.ts";

export interface Ripening { slot: number; id: number; drops: number }
export interface Brim { slot: number; left: number; float: boolean }

export interface Save {
  version: 2;
  mode: Mode;
  best: number;
  made: number[];
  feats?: number;
  lessons?: number;
  taughtRipe?: boolean;
  records?: { chain: number; air: number; next: "chain" | "air" };
  run: {
    holds: number; next: number; drops: number; total: number;
    seed: number; x: number; wait: number; chain: number; largest: number;
    jar: JarSave;
    shot?: { dropped: number; aim: number; direct: boolean };
    slow?: number; pace?: number;
    guests?: { visit: number; hand: Guest; gold: number };
    star?: { juice: number; floats: number; uses: number; merges: number; safe: number; airGain?: number; grace?: number; ground?: number; bursts?: number };
    pause?: number;
    ripening?: Ripening[];
    brim?: Brim;
    secret?: { cx: number; cy: number; left: number };
  } | null;
}

const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const hand = (n: number) => count(n) && n < 5;

export function read(keep: Keep): Save | null {
  try {
    const text = keep.get("game");
    if (!text) return null;
    const s: Save | (Omit<Save, "version"> & { version: 1 }) = JSON.parse(text);
    if (!s || (s.version !== 1 && s.version !== 2) || (s.mode !== "free" && s.mode !== "today") || !count(s.best)
      || !Array.isArray(s.made) || s.made.length !== KINDS || !s.made.every(count)) return null;
    if (s.taughtRipe !== undefined && typeof s.taughtRipe !== "boolean") return null;
    if (s.lessons !== undefined && (!count(s.lessons) || s.lessons > 3)) return null;
    if (s.records !== undefined && (!count(s.records.chain) || !count(s.records.air)
      || (s.records.next !== "air" && s.records.next !== "chain"))) return null;
    if (s.feats !== undefined && (!count(s.feats) || s.feats >= 2 ** 25)) return null;
    if (s.version === 1) {
      // Old points would leave an unreachable best. Keep the original game intact for recovery.
      keep.set("game-v1", text);
      return { ...s, version: 2, best: 0, run: null };
    }
    const r = s.run;
    if (r === null) return s;
    if (!hand(r.holds) || !hand(r.next) || !count(r.drops) || !count(r.total)
      || !count(r.seed) || r.seed >= 2 ** 32 || !count(r.chain) || !count(r.largest) || r.largest >= KINDS
      || !Number.isFinite(r.x) || Math.abs(r.x) > .5 || !Number.isFinite(r.wait) || r.wait < 0 || r.wait > .45
      || r.jar.version !== 1 || !Array.isArray(r.jar.jellies) || r.jar.jellies.length >= MOST) return null;
    if (r.shot !== undefined) {
      const { dropped, aim, direct } = r.shot;
      if (!count(dropped + 1) || dropped >= MOST || !Number.isFinite(aim) || Math.abs(aim) > .5 || typeof direct !== "boolean") return null;
    }
    if (r.pace !== undefined && ![.1, .3, 1].includes(r.pace)) return null;
    if (r.slow !== undefined && (!Number.isFinite(r.slow) || r.slow < 0 || r.slow > .4)) return null;
    if (r.guests !== undefined) {
      const { visit, hand, gold } = r.guests;
      if (!count(visit) || !count(hand) || hand > 2 || !count(gold)) return null;
    }
    if (r.star?.bursts !== undefined && !count(r.star.bursts)) return null;
    if (r.pause !== undefined && (!Number.isFinite(r.pause) || r.pause < 0 || r.pause > .7)) return null;
    if (r.star?.ground !== undefined && (!count(r.star.ground) || r.star.ground > r.total)) return null;
    if (r.star?.airGain !== undefined && (!count(r.star.airGain) || r.star.airGain > r.total)) return null;
    if (r.star?.grace !== undefined && (!Number.isFinite(r.star.grace) || r.star.grace < 0 || r.star.grace > 2.5)) return null;
    if (r.star !== undefined) {
      const { juice, floats, uses, merges, safe } = r.star;
      if (!count(uses) || !count(merges) || !Number.isFinite(juice) || juice < 0 || juice > 1
        || !Number.isFinite(floats) || floats < 0 || floats > 10 || !Number.isFinite(safe) || safe < 0 || safe > 2) return null;
    }
    if (r.ripening !== undefined && (!Array.isArray(r.ripening) || r.ripening.length > MOST
      || r.ripening.some(p => !count(p.slot) || p.slot >= MOST || !count(p.id) || !p.id || !count(p.drops) || p.drops > 12))) return null;
    if (r.brim !== undefined && (!count(r.brim.slot) || r.brim.slot >= MOST || !Number.isFinite(r.brim.left)
      || r.brim.left <= 0 || r.brim.left > .25 || typeof r.brim.float !== "boolean" || r.star?.floats)) return null;
    if (r.secret !== undefined && (!Number.isFinite(r.secret.cx) || !Number.isFinite(r.secret.cy)
      || !Number.isFinite(r.secret.left) || r.secret.left <= 0 || r.secret.left > 1)) return null;
    for (const body of r.jar.jellies) {
      if (!count(body.kind) || body.kind >= KINDS || !Array.isArray(body.ring) || body.ring.length !== RING * 2
        || !body.ring.every((p: number) => Number.isFinite(p) && Math.abs(p) < 5)) return null;
    }
    return s;
  } catch {
    return null;
  }
}
