import { RADIUS, type Game, type Picture } from "../contract";

export function hand(canvas: HTMLCanvasElement, game: Game, picture: Pick<Picture, "jarX" | "onScreen">, restart: () => void, mute: () => void, paused: () => boolean) {
  let pointer = -1, x = 0, direction = 0, last = 0;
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
    const limit = .5 - RADIUS[game.state.holds];
    x = Math.max(-limit, Math.min(limit, at));
    game.aim(x);
  }
  function move(e: PointerEvent) {
    const at = picture.jarX(e.clientX);
    // A drag back in from the edge has to move the jelly immediately.
    aim(e.pointerType === "touch" ? x + at - last : at);
    last = at;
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
  function point() {
    const held = mouse && fingers.includes(mouse.pointerId);
    hover = mouse && !held ? game.jar.target?.(picture.jarX(mouse.clientX), height(mouse)) ?? -1 : -1;
    const next = held ? "grabbing" : hover >= 0 ? "grab" : "";
    if (next !== cursor) canvas.style.cursor = cursor = next;
  }
  function free(f: 0 | 1) {
    if (fingers[f] !== -1) game.jar.letGo?.(f);
    fingers[f] = -1;
  }
  function cancel() {
    mouse = null;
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
    if (game.state.floats) {
      const here = mouse;
      cancel();
      mouse = here;
    }
  }
  // Space flicks one of the closest pair. Other jellies can still get in the way.
  function toss() {
    if (fingers[0] !== -1 || fingers[1] !== -1) return;
    let from = -1, to = -1, best = Infinity;
    for (let a = 0; a < j.end; a++) {
      if (!j.id[a] || !j.place[a] || j.mate[a] >= 0) continue;
      for (let b = a + 1; b < j.end; b++) {
        if (!j.id[b] || !j.place[b] || j.mate[b] >= 0) continue;
        if (j.kind[a] !== j.kind[b] && j.guest?.[a] !== 1 && j.guest?.[b] !== 1) continue;
        const d = (j.x[a] - j.x[b]) ** 2 + (j.y[a] - j.y[b]) ** 2;
        if (d < best) { best = d; from = a; to = b; }
      }
    }
    if (from < 0 || (game.jar.grab?.(j.x[from], j.y[from], 0) ?? -1) < 0) return;
    game.jar.drag?.(j.x[to], j.y[to], 0);
    game.jar.letGo?.(0);
  }
  canvas.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    if (game.state.floats) {
      if (e.pointerType === "mouse") mouse = e;
      const f = fingers[0] === -1 ? 0 : 1;
      if (fingers[f] !== -1) return;
      const slot = game.jar.grab?.(picture.jarX(e.clientX), height(e), f);
      if (slot !== undefined && slot >= 0) {
        fingers[f] = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (!e.isPrimary || pointer !== -1) return;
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
    game.drop();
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
    if (e.code === "KeyF" || e.code === "ArrowUp") {
      e.preventDefault();
      if (!e.repeat) float();
    }
    if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (!e.repeat) {
        if (game.state.floats) toss();
        else game.drop();
      }
    }
    if (game.state.floats) return;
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
    cancel, float,
    get hover() { return hover; },
    reset() { cancel(); x = 0; },
    step(dt: number) {
      if (game.state.floats) point();
      if (direction) aim(x + direction * dt * .8);
      // A tap can start and end between two frames. Give it a moment to dent the skin.
      if (pressing && pointer < 0 && held >= .06) release();
      if (pressing) held += dt;
    },
  };
}
