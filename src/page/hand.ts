import { arrows } from "./keys";
import { RADIUS, type Game, type Picture } from "../contract";

export function hand(canvas: HTMLCanvasElement, game: Game, picture: Pick<Picture, "jarX" | "onScreen">, restart: () => void, mute: () => void, paused: () => boolean) {
  let pointer = -1, x = 0, direction = 0, last = 0;
  let brim = false;
  let queuedX = 0, expires = 0, landing = 0, replay = 0;
  const thrown = new Set<number>();
  const keys = arrows(game.jar);
  const fingers = [-1, -1];
  let mouse: PointerEvent | null = null, hover = -1;
  let cursor = "";
  let pressing = false, held = 0;
  const j = game.jar.jellies;
  // A saved throw can still have fingers on the glass.
  if (game.state.floats) {
    game.jar.letGo?.(0);
    game.jar.letGo?.(1);
  }
  for (let i = 0; i < j.end; i++) {
    if (j.id[i] && j.place[i] === 0) x = j.x[i];
  }
  function aim(at: number) {
    const limit = .5 - RADIUS[game.state.phase === "falling" ? game.state.next : game.state.holds];
    x = Math.max(-limit, Math.min(limit, at));
    if (!brim) game.aim(x);
  }
  function move(e: PointerEvent) {
    const at = picture.jarX(e.clientX);
    // A drag back in from the edge has to move the jelly immediately.
    aim(e.pointerType === "touch" ? x + at - last : at);
    last = at;
  }
  function drop() {
    if (landing > 1e-9 || replay > 1e-9) return;
    if (brim || game.state.phase === "falling") {
      queuedX = x;
      expires = performance.now() + 600;
    } else game.drop();
  }
  function ready() {
    if (brim || !expires || game.state.phase !== "ready") return;
    if (performance.now() < expires && !game.state.floats) {
      // Hovering after a tap must not move the promised drop.
      game.aim(queuedX);
      game.drop();
      game.aim(x);
    }
    expires = 0;
  }
  function height(e: PointerEvent) {
    const floor = picture.onScreen(0, 0).y;
    const scale = floor - picture.onScreen(0, 1).y;
    return (floor - e.clientY) / scale;
  }
  function press(e: PointerEvent) {
    game.jar.poke?.(picture.jarX(e.clientX), height(e), 1);
    pressing = true;
  }
  function release() {
    if (pressing) game.jar.poke?.(0, 0, 0);
    pressing = false;
  }
  function point(selected = -1) {
    const held = mouse && fingers.includes(mouse.pointerId);
    hover = mouse && !held ? game.jar.target?.(picture.jarX(mouse.clientX), height(mouse)) ?? -1 : selected;
    const next = held ? "grabbing" : mouse && hover >= 0 ? "grab" : "";
    if (next !== cursor) canvas.style.cursor = cursor = next;
  }
  function free(f: 0 | 1) {
    if (fingers[f] !== -1) game.jar.letGo?.(f);
    fingers[f] = -1;
  }
  function cancel() {
    expires = 0;
    mouse = null;
    keys.clear();
    point();
    free(0);
    free(1);
    release();
    pointer = -1;
    direction = 0;
  }
  function float() {
    if (!game.state.hasStar || paused()) return;
    game.float?.();
    if (brim || game.state.floats) cancel();
  }
  canvas.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    if (game.state.floats) {
      keys.clear();
      if (e.pointerType === "mouse") mouse = e;
      const f = fingers[0] === -1 ? 0 : 1;
      if (fingers[f] !== -1) return;
      const slot = game.jar.grab?.(picture.jarX(e.clientX), height(e), f);
      if (slot !== undefined && slot >= 0) {
        thrown.add(j.id[slot]);
        fingers[f] = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (landing > 1e-9 || !e.isPrimary || pointer !== -1) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    if (game.state.phase === "over") {
      held = 0;
      press(e);
      return;
    }
    last = picture.jarX(e.clientX);
    aim(last);
  };
  canvas.onpointerleave = e => { if (e.pointerType === "mouse") mouse = null; };
  canvas.onpointermove = e => {
    if (e.pointerType === "mouse") mouse = e;
    if (game.state.floats) {
      keys.clear();
      const f = fingers.indexOf(e.pointerId);
      if (f === 0 || f === 1) game.jar.drag?.(picture.jarX(e.clientX), height(e), f);
      return;
    }
    if (game.state.phase === "over") {
      if (pointer === e.pointerId) press(e);
      return;
    }
    if (pointer === e.pointerId || (pointer === -1 && e.pointerType === "mouse")) move(e);
  };
  canvas.onpointerup = e => {
    const f = fingers.indexOf(e.pointerId);
    if (f === 0 || f === 1) {
      game.jar.drag?.(picture.jarX(e.clientX), height(e), f);
      free(f);
    }
    if (pointer !== e.pointerId) return;
    pointer = -1;
    if (game.state.phase === "over") {
      if (held >= .06) release();
      return;
    }
    move(e);
    drop();
  };
  canvas.onpointercancel = canvas.onlostpointercapture = e => {
    const f = fingers.indexOf(e.pointerId);
    if (f === 0 || f === 1) free(f);
    if (e.pointerId === pointer) cancel();
  };
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "KeyM" && !e.repeat) mute();
    if (paused()) return;
    if (e.code === "KeyR" && !e.repeat) restart();
    if (game.state.phase === "over") return;
    const space = e.code === "Space" && !(e.target instanceof HTMLButtonElement);
    if (game.state.floats) {
      if (!space && !e.code.startsWith("Arrow")) return;
      e.preventDefault();
      if (e.repeat || fingers[0] !== -1 || fingers[1] !== -1) return;
      mouse = null;
      if (space) {
        const slot = keys.toss();
        if (slot !== undefined) thrown.add(j.id[slot]);
      } else keys.move(e.code);
      return;
    }
    if (e.code === "KeyF" || e.code === "ArrowUp") {
      e.preventDefault();
      if (!e.repeat) {
        float();
        if (game.state.floats) keys.select();
      }
    }
    if (space) {
      e.preventDefault();
      if (!e.repeat) drop();
    }
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      canvas.focus();
      direction = e.code === "ArrowLeft" ? -1 : 1;
      if (!e.repeat) aim(x + direction * .025);
    }
  });
  window.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") direction = 0;
  });
  return {
    cancel, float, ready,
    get holding() { return brim; },
    hold(on: boolean) {
      brim = on;
      if (!on) game.aim(x);
    },
    get hover() { return hover; },
    get queued() { return expires > 0 && performance.now() < expires; },
    hit(a: number, b: number) { return thrown.has(j.id[a]) || thrown.has(j.id[b]); },
    land() {
      cancel();
      thrown.clear();
      landing = .4;
    },
    reset(delay = 0) {
      brim = false;
      cancel();
      thrown.clear();
      landing = x = 0;
      replay = delay;
    },
    step(dt: number) {
      landing = Math.max(0, landing - dt);
      replay = Math.max(0, replay - dt);
      const selected = keys.step(dt);
      if (game.state.floats) point(selected);
      if (direction) aim(x + direction * dt * .8);
      // A tap can start and end between two frames. Give it a moment to dent the skin.
      if (pressing && pointer < 0 && held >= .06) release();
      if (pressing) held += dt;
    },
  };
}
