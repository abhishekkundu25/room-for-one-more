import type { Game, Picture } from "../contract";

export function hand(canvas: HTMLCanvasElement, game: Game, picture: Picture, restart: () => void, mute: () => void, paused: () => boolean) {
  let pointer = -1, x = 0, direction = 0;
  function aim(at: number) {
    x = Math.max(-.5, Math.min(.5, at));
    game.aim(x);
  }
  function cancel() {
    pointer = -1;
    direction = 0;
  }
  canvas.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || pointer !== -1) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    aim(picture.jarX(e.clientX));
  };
  canvas.onpointermove = e => {
    if (pointer === e.pointerId || (pointer === -1 && e.pointerType === "mouse")) aim(picture.jarX(e.clientX));
  };
  canvas.onpointerup = e => {
    if (pointer !== e.pointerId) return;
    pointer = -1;
    aim(picture.jarX(e.clientX));
    game.drop();
  };
  canvas.onlostpointercapture = cancel;
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === "KeyM" && !e.repeat) mute();
    if (paused()) return;
    if (e.code === "KeyR" && !e.repeat) restart();
    if (game.state.phase === "over") return;
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      canvas.focus();
      direction = e.code === "ArrowLeft" ? -1 : 1;
      if (!e.repeat) aim(x + direction * .025);
    }
    if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (!e.repeat) game.drop();
    }
  });
  window.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") direction = 0;
  });
  return {
    cancel,
    reset() { cancel(); x = 0; },
    step(dt: number) { if (direction) aim(x + direction * dt * .8); },
  };
}
