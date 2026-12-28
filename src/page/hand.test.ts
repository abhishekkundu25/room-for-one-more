import { afterEach, expect, it, vi } from "vitest";
import { makeJar } from "../jar";
import { makeGame } from "../rules";
import { hand } from "./hand";

afterEach(() => vi.unstubAllGlobals());

function setup(over = true) {
  vi.stubGlobal("window", new EventTarget());
  const canvas = new EventTarget() as HTMLCanvasElement;
  canvas.setPointerCapture = vi.fn();
  const game = makeGame(makeJar, { get: () => null, set() {} }, () => new Date(0));
  const poke = vi.fn();
  game.jar.poke = poke;
  let scale = 200;
  const controls = hand(canvas, over ? { ...game, state: { ...game.state, phase: "over" } } : game, {
    jarX: x => (x - 300) / scale,
    onScreen: (x, y) => ({ x: x * scale + 300, y: 500 - y * scale }),
  }, vi.fn(), vi.fn(), () => false);
  const finger = { pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 350, clientY: 400 } as PointerEvent;
  return { canvas, game, poke, controls, finger, zoom: () => { scale *= 2; } };
}

it("drops during play without pressing the pile", () => {
  const { canvas, game, poke, finger } = setup(false);
  canvas.onpointerdown!(finger);
  canvas.onpointerup!(finger);
  expect(game.state.drops).toBe(1);
  expect(poke).not.toHaveBeenCalled();
});

it("uses the latest camera for each move after the end and releases a long press", () => {
  const { canvas, controls, game, poke, finger, zoom } = setup();
  canvas.onpointerdown!(finger);
  expect(poke).toHaveBeenLastCalledWith(.25, .5, 1);
  controls.step(2);
  expect(poke).toHaveBeenCalledTimes(1);
  zoom();
  canvas.onpointermove!(finger);
  expect(poke).toHaveBeenLastCalledWith(.125, .25, 1);
  canvas.onpointerup!(finger);
  expect(poke).toHaveBeenLastCalledWith(0, 0, 0);
  expect(game.state.drops).toBe(0);
});

it("leaves a tap in the skin for at least a frame but clears it on interruption", () => {
  const { canvas, controls, poke, finger } = setup();
  canvas.onpointerdown!(finger);
  canvas.onpointerup!(finger);
  canvas.onlostpointercapture!(finger);
  controls.step(1 / 60);
  expect(poke).toHaveBeenCalledTimes(1);
  for (let i = 0; i < 10; i++) controls.step(1 / 60);
  expect(poke).toHaveBeenLastCalledWith(0, 0, 0);
  canvas.onpointerdown!(finger);
  canvas.onpointercancel!(finger);
  expect(poke).toHaveBeenLastCalledWith(0, 0, 0);
});

it("keeps two throws separate and never drops when a float ends during a drag", () => {
  const { canvas, game, controls, finger } = setup(false);
  canvas.focus = vi.fn();
  Object.assign(game.state, { hasStar: true });
  game.jar.grab = vi.fn(() => 0);
  game.jar.drag = vi.fn();
  game.jar.letGo = vi.fn();
  const other = { ...finger, pointerId: 2, isPrimary: false, clientX: 250 };
  canvas.onpointerdown!(finger);
  controls.float();
  canvas.onpointerup!(finger);
  canvas.onpointerdown!(finger);
  canvas.onpointerdown!(other);
  expect(game.jar.grab).toHaveBeenCalledWith(.25, .5, 0);
  expect(game.jar.grab).toHaveBeenCalledWith(-.25, .5, 1);
  canvas.onpointercancel!(finger);
  expect(game.jar.letGo).toHaveBeenCalledWith(0);
  canvas.onpointermove!({ ...other, clientY: 300 });
  expect(game.jar.drag).toHaveBeenCalledWith(-.25, 1, 1);
  controls.cancel();
  expect(game.jar.letGo).toHaveBeenCalledWith(1);
  game.step(10, () => {});
  controls.land();
  controls.step(.6);
  canvas.onpointerup!(other);
  expect(game.state.drops).toBe(0);
});

it("shows the target under the mouse and closes the hand until release", () => {
  const { canvas, game, controls, finger } = setup(false);
  Object.assign(canvas, { style: {} });
  Object.assign(game.state, { hasStar: true });
  controls.float();
  game.jar.target = vi.fn(() => 4);
  game.jar.grab = vi.fn(() => 4);
  const mouse = { ...finger, pointerType: "mouse" };
  canvas.onpointermove!(mouse);
  controls.step(.01);
  expect(controls.hover).toBe(4);
  expect(game.jar.target).toHaveBeenCalledWith(.25, .5);
  expect(canvas.style.cursor).toBe("grab");
  canvas.onpointerdown!(mouse);
  controls.step(.01);
  expect(controls.hover).toBe(-1);
  expect(canvas.style.cursor).toBe("grabbing");
  canvas.onpointerup!(mouse);
  controls.step(.01);
  expect(controls.hover).toBe(4);
  controls.cancel();
  expect(canvas.style.cursor).toBe("");
});

it.each(["KeyF", "ArrowUp"])("%s spends the star and space throws a matching jelly without dropping", code => {
  const { game, controls } = setup(false);
  vi.stubGlobal("HTMLButtonElement", class {});
  game.jar.clear();
  game.jar.hold(1, -.3);
  game.jar.drop();
  game.jar.hold(1, .3);
  game.jar.drop();
  Object.assign(game.state, { hasStar: true });
  window.dispatchEvent(Object.assign(new Event("keydown"), { code }));
  expect(game.state.floats).toBeGreaterThan(0);
  window.dispatchEvent(Object.assign(new Event("keydown"), { code: "Space" }));
  expect(game.jar.jellies.vx[0]).toBeGreaterThan(1);
  expect(controls.hit(0, 1)).toBe(true);
  expect(game.jar.jellies.bands?.[0].slot).toBe(-1);
  expect(game.state.drops).toBe(0);
});

it("starts at the middle, shakes a lone jelly, and moves the ring before each timed throw", () => {
  const { game, controls, poke } = setup(false);
  vi.stubGlobal("HTMLButtonElement", class {});
  const press = (code: string) => window.dispatchEvent(Object.assign(new Event("keydown"), { code }));
  const jar = game.jar;
  jar.clear();
  jar.hold(1, -.3);
  jar.drop();
  jar.hold(2, 0);
  jar.drop();
  jar.hold(1, .3);
  jar.drop();
  const grab = vi.spyOn(jar, "grab");
  Object.assign(game.state, { hasStar: true });
  press("ArrowUp");
  controls.step(.01);
  expect(controls.hover).toBe(1);
  press("Space");
  expect(poke).toHaveBeenCalled();
  expect(grab).not.toHaveBeenCalled();
  press("ArrowRight");
  controls.step(.01);
  expect(controls.hover).toBe(2);
  press("Space");
  expect(jar.jellies.vx[2]).toBeLessThan(-1);
  controls.step(.44);
  press("Space");
  expect(grab).toHaveBeenCalledTimes(1);
  controls.step(.01);
  press("Space");
  expect(grab).toHaveBeenCalledTimes(2);
  press("ArrowLeft");
  controls.step(.01);
  expect(controls.hover).toBe(1);
});

function taps() {
  const { canvas, game, controls, finger } = setup(false);
  const drops: number[] = [];
  function tick(dt: number) {
    controls.step(dt);
    game.step(dt, event => {
      if (event.kind === "ready") controls.ready();
      if (event.kind === "drop") drops.push(event.x);
    });
  }
  function tap(clientX: number) {
    const at = { ...finger, clientX };
    canvas.onpointerdown!(at);
    canvas.onpointerup!(at);
  }
  return { canvas, game, controls, finger, drops, tick, tap };
}

it.each([.1, .2, .3, .4])("keeps a tap %.1f s later in its own place even when the mouse moves", dt => {
  const { canvas, game, controls, finger, drops, tick, tap } = taps();
  tap(300);
  tick(dt);
  tap(250);
  canvas.onpointermove!({ ...finger, pointerType: "mouse" });
  expect(game.state.drops).toBe(1);
  expect(controls.queued).toBe(true);
  tick(.45 - dt);
  expect(controls.queued).toBe(false);
  expect(drops).toEqual([0, -.25]);
});

it("remembers only the last tap, and drops nothing after a pause or expiry", () => {
  const { controls, drops, tick, tap } = taps();
  tap(300);
  tick(.1);
  tap(250);
  tap(350);
  tick(.35);
  tick(.1);
  tap(340);
  controls.cancel();
  tick(.5);
  expect(drops).toEqual([0, .25]);
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  tap(300);
  tick(.1);
  tap(250);
  now.mockReturnValue(1601);
  expect(controls.queued).toBe(false);
  tick(.35);
  now.mockRestore();
  expect(drops).toEqual([0, .25, 0]);
});

it("ignores a tap begun just after gravity returns, even if released much later", () => {
  const { canvas, game, controls, finger, tap } = taps();
  vi.stubGlobal("HTMLButtonElement", class {});
  controls.land();
  tap(300);
  controls.step(.39);
  window.dispatchEvent(Object.assign(new Event("keydown"), { code: "Space" }));
  canvas.onpointerdown!(finger);
  controls.step(.4);
  canvas.onpointerup!(finger);
  expect(game.state.drops).toBe(0);
  tap(300);
  expect(game.state.drops).toBe(1);
});

it("only counts a match involving a jelly picked up in this float", () => {
  const { canvas, game, controls, finger } = setup(false);
  game.jar.clear();
  for (const x of [-.3, 0, .3]) {
    game.jar.hold(1, x);
    game.jar.drop();
  }
  Object.assign(game.state, { hasStar: true });
  controls.float();
  game.jar.grab = () => 1;
  canvas.onpointerdown!(finger);
  canvas.onpointerup!(finger);
  expect(controls.hit(0, 2)).toBe(false);
  expect(controls.hit(0, 1)).toBe(true);
  controls.land();
  expect(controls.hit(0, 1)).toBe(false);
});

it("lets the first jelly move during replay but ignores a second tap on Again", () => {
  const { game, controls, tick, tap, drops } = taps();
  const aim = vi.spyOn(game, "aim");
  controls.reset(.35);
  tick(.06);
  tap(250);
  expect(aim).toHaveBeenLastCalledWith(-.25);
  tick(.28);
  tap(350);
  expect(game.state.drops).toBe(0);
  tick(.01);
  tap(325);
  tick(.7);
  expect(drops).toEqual([.125]);
});

it("keeps the hand still and releases only the last promised drop after a burst", () => {
  const { canvas, game, controls, finger, drops, tap, tick } = taps();
  const aim = vi.spyOn(game, "aim");
  controls.hold(true);
  tap(300);
  tick(.1);
  tap(250);
  canvas.onpointermove!({ ...finger, pointerType: "mouse" });
  tick(.15);
  expect(aim).not.toHaveBeenCalled();
  expect(game.state.drops).toBe(0);
  expect(controls.queued).toBe(true);
  controls.hold(false);
  controls.ready();
  tick(.01);
  tick(.5);
  expect(drops).toEqual([-.25]);
  expect(controls.queued).toBe(false);
});

it("cancels a drop under a panel without ending the breath, and clears both on restart", () => {
  const { controls, tap, tick, drops } = taps();
  controls.hold(true);
  tap(325);
  controls.cancel();
  expect(controls.holding).toBe(true);
  controls.hold(false);
  controls.ready();
  tick(.2);
  controls.hold(true);
  tap(300);
  controls.reset();
  tap(250);
  tick(.1);
  expect(drops).toEqual([-.25]);
});
