import { expect, it } from "vitest";
import { makeJar } from "../jar";
import { threePairs } from "./star";

it("waits for three separate pairs in the glass before inviting a throw", () => {
  const jar = makeJar(0);
  const j = jar.jellies;
  for (const kind of [1, 2, 1, 2, 2, 2]) {
    jar.hold(kind, 0);
    jar.drop();
  }
  j.place.fill(2, 0, 5);
  expect(threePairs(j)).toBe(false);
  j.place[5] = 2;
  expect(threePairs(j)).toBe(true);
  j.mate[2] = 0;
  j.mate[0] = 2;
  expect(threePairs(j)).toBe(false);
});
