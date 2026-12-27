import { expect, test } from "vitest";
import { KINDS, type Face } from "../contract";
import { portrait } from "./index";

test("each album face performs, rests without a mouth and answers a poke", () => {
  const face: Face = { open: 0, squint: 0, lookX: 0, lookY: 0, wide: 0 };
  for (let i = 0; i < KINDS + 2; i++) {
    const guest = i === KINDS ? 1 : i > KINDS ? 2 : 0;
    const kind = guest ? 2 : i;
    let change = 0, answer = 0;
    for (let frame = 0; frame < 180; frame++) {
      portrait(face, kind, guest, frame / 60);
      change = Math.max(change, face.mouth!, Math.abs(face.lookX!), Math.abs(face.lookY!));
      portrait(face, kind, guest, 4, frame / 60);
      answer = Math.max(answer, face.mouth!, 1 - face.open);
      for (const [key, value] of Object.entries(face)) {
        const signed = ["lookX", "lookY", "wink", "lid", "smile"].includes(key);
        if (!(value >= (signed ? -1 : 0) && value <= 1)) throw Error(`${i} ${frame} ${key} ${value}`);
      }
    }
    expect(change).toBeGreaterThan(.6);
    expect(answer).toBeGreaterThan(.6);
    portrait(face, kind, guest, 4);
    expect(face.mouth).toBe(0);
  }
});
