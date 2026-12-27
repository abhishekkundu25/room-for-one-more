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
