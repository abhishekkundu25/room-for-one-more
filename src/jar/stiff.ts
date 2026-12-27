import type { MakeJar } from "../contract.ts";
import { solver } from "./index.ts";

// The players can isolate the effect of compliance without changing the glass or friction.
export const makeStiffJar: MakeJar = (seed) => solver(seed, 0);
