/**
 * What the parts of the game know of each other. The rules decide, the jar does it with soft jelly and tells what happened,
 * and picture, sound and page only listen. Change it only by adding what is optional.
 *
 * Units: the jar is 1 wide inside, from x = -0.5 to 0.5, its floor is at y = 0 and y goes up. Time is in seconds.
 * The game happens in one flat layer, one jelly deep. The picture gives it its depth.
 */

/** Points around each jelly, counterclockwise. Point 0 was on its right when it was born, so the ring shows how it has turned. */
export const RING = 24;
/** As many jellies as there can be at once, with the one in the hand and those that are falling out. */
export const MOST = 96;
/** From the smallest, 0, to the largest, 10. */
export const KINDS = 11;
/** Points for each merge while the star waits. */
export const STAR_BONUS = 2;
export type Kind = number;

/** The glass. Above `rim` there is no wall: what gets over it falls out. */
export const JAR = { width: 1, rim: 1.25 } as const;

/** Radius at rest of each kind. The rules own the numbers, everybody reads them. */
export const RADIUS: readonly number[] = [0.066, 0.088, 0.113, 0.140, 0.165, 0.184, 0.205, 0.229, 0.255, 0.284, 0.327];

/**
 * All jellies as they are right now, slot by slot. The arrays stay the same for the whole life of the jar and are written in
 * place. A jelly keeps its slot while it lives. Read `id` first: a slot with id 0 is empty.
 */
export interface Jellies {
  /** Slots from here on are empty. */
  readonly end: number;
  /** Grows with each jelly that is born, so the higher one is younger. */
  readonly id: Int32Array;
  readonly kind: Int8Array;
  /** x and y of each point of the ring: slot * RING * 2. */
  readonly ring: Float32Array;
  /** Middle, how fast it moves, and how far it has turned. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly turn: Float32Array;
  /** 0: lies free. 1: pressed as hard as anything gets in this jar. Smooth in time, for faces and light. */
  readonly press: Float32Array;
  /** Local strength of the finger and of a passing shock, from 0 to 1. */
  readonly poke?: Float32Array;
  readonly shiver?: Float32Array;
  /** Latest point of a finger press, in jar coordinates. */
  readonly fingerX?: number;
  readonly fingerY?: number;
  /** Seconds since it was born. Those that came out of two are born at the moment when the two are one. */
  readonly age: Float32Array;
  /** 0, or from 0 to 1 while it melts into another one, and the slot of that one, or -1. */
  readonly melt: Float32Array;
  readonly mate: Int16Array;
  /** 0: in the hand. 1: falling, has touched nothing yet. 2: in the jar. 3: fell out. */
  readonly place: Uint8Array;
}

export type JarEvent =
  /** Touched something for the first time or hard again. `force` is 0 to 1. */
  | { readonly kind: "land"; readonly slot: number; readonly x: number; readonly y: number; readonly force: number }
  /** Two alike have touched for long enough and begin to melt. */
  | { readonly kind: "melt"; readonly a: number; readonly b: number; readonly x: number; readonly y: number }
  /** They are one. `of` is what they were, `slot` holds the new one, or -1 when the rules had nothing larger for them. */
  | { readonly kind: "merge"; readonly of: Kind; readonly slot: number; readonly x: number; readonly y: number; /** 2 if one of the two was gold, else 1 if one was wild. */ readonly guest?: Guest }
  /** It went over the rim and is on its way down outside. */
  | { readonly kind: "out"; readonly slot: number; readonly side: -1 | 1 };

/** The soft jelly in the glass. It knows nothing of points, turns or winning. */
export interface Jar {
  readonly jellies: Jellies;
  /** Puts a jelly in the hand above the jar. It hangs there softly and is not in anybody's way. */
  hold(kind: Kind, x: number, guest?: Guest): number;
  /** Where the hand wants to be. It is kept so that the jelly is between the walls. */
  aim(x: number): void;
  /** Lets go. */
  drop(): void;
  /** Always the same steps for the same calls, whatever `dt` the page has: it keeps the rest for the next time. */
  step(dt: number, heard: (event: JarEvent) => void): void;
  /** 0 to 1: how much everything still moves. Under 0.05 it looks at rest. */
  readonly unrest: number;
  /** The highest point of all that is in the jar and at rest. */
  readonly top: number;
  /** Pulls all that is within `reach` to a place, and takes what gets there. With strength 0 it ends. */
  pull(x: number, y: number, strength: number, reach: number): void;
  /** Press into the nearest jelly at jar coordinates. Strength 0 lets go. */
  poke?(x: number, y: number, strength: number): void;
  clear(): void;
  /** All that is needed to go on later just like this. */
  save(): JarSave;
  load(from: JarSave): void;
}
/** Additions of phase 3, "the peak". All optional until every part has them. */
export interface Jar {
  /** Gravity goes or comes back. While it is gone everything drifts, stays inside the glass, and nothing can fall out. */
  float?(on: boolean): void;
  /** Takes hold of the jelly at or near a place, and gives its slot or -1. */
  grab?(x: number, y: number, finger?: 0 | 1): number;
  /** Which slot `grab` would take from there, or -1, without taking it. */
  target?(x: number, y: number, finger?: 0 | 1): number;
  /** Pulls it along on a soft band. */
  drag?(x: number, y: number, finger?: 0 | 1): void;
  /** Tells the jar how ripe it is, for all who look at it. The rules count. */
  ripen?(slot: number, share: number): void;
  /** It is gone at once, and its neighbours get a soft push and its room. Nothing may leave the jar by it. */
  burst?(slot: number): void;
  /** Makes a guest an ordinary jelly of its kind. The rules say when. */
  tame?(slot: number): void;
  /** Lets go. It keeps the speed that it has, so it can be thrown. */
  letGo?(finger?: 0 | 1): void;
}
/** 0: ordinary. 1: "wild" melts with the first jelly it touches, whatever that is. 2: "gold" pays a lot when it melts. */
export type Guest = 0 | 1 | 2;
export interface Jellies {
  readonly guest?: Uint8Array;
  /** How ripe one of the largest kind is, from 0 when it was made to 1 when it bursts. 0 for all others. */
  readonly ripe?: Float32Array;
  /** The two bands by which fingers hold a jelly during a float: its slot, or -1, and where the finger is. Written in place by the jar. */
  readonly bands?: readonly [Band, Band];
}
export interface Band {
  slot: number;
  x: number;
  y: number;
}

/** Loose juice in the jar: many small drops that run between the jellies and gather on the floor. Only the eye needs it. */
export interface Juice {
  /** Drops from 0 to here are in use. */
  readonly end: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly radius: Float32Array;
  /** 1 for syrup sliding down the near glass in front of the jellies, 0 among the bodies. */
  readonly front?: Uint8Array;
  /** The kind of jelly that it came from, for its colour. */
  readonly kind: Int8Array;
  hear(event: GameEvent, jellies: Jellies): void;
  step(dt: number, jellies: Jellies, floats: boolean): void;
  clear(): void;
}
export type MakeJuice = (seed: number) => Juice;

export type JarSave = { readonly version: 1; readonly jellies: readonly { readonly kind: Kind; readonly ring: readonly number[] }[] };
export type MakeJar = (seed: number) => Jar;

/** "free": any order. "today": the same order of jellies for everybody on this day, as often as one likes. */
export type Mode = "free" | "today";

export type GameEvent =
  | JarEvent
  | { readonly kind: "ready"; readonly holds: Kind; readonly next: Kind; readonly lesson?: string }
  | { readonly kind: "drop"; readonly of: Kind; readonly x: number }
  /** `chain` is 1 for the first merge after a drop, and goes up with each one that follows from it. `base × times` excludes chain and Clear sky bonuses. */
  | { readonly kind: "score"; readonly gain: number; readonly base?: number; readonly times?: number; readonly total: number; readonly chain: number; readonly x: number; readonly y: number; readonly of: Kind }
  /** The first of its kind ever made by this player. */
  | { readonly kind: "found"; readonly of: Kind; readonly slot: number }
  /** It gets close: 0 is calm, 1 is right before it is over. Told when it changes by a tenth. */
  | { readonly kind: "danger"; readonly level: number }
  | { readonly kind: "over"; readonly total: number; readonly best: number; readonly isBest: boolean; readonly largest: Kind; readonly slot: number }
  /** How full the meter of juice is, from 0 to 1. */
  | { readonly kind: "juice"; readonly level: number }
  /** The meter is full: from now on the player may let everything float, whenever they like. */
  | { readonly kind: "star" }
  /** Gravity goes, for so many seconds, or comes back. `merges` counts the matches. On return `gain` includes the whole float and any clear bonus. */
  | { readonly kind: "float"; readonly on: boolean; readonly seconds: number; readonly merges: number; readonly gain?: number }
  /** A word of praise at a place. `size` is 1 to 3. */
  | { readonly kind: "word"; readonly text: string; readonly x: number; readonly y: number; readonly size: number }
  /** A small feat is done for the first time. */
  | { readonly kind: "feat"; readonly id: string; readonly text: string }
  /** One of the largest kind has got riper, and is nearly there from about 0.75 on. */
  | { readonly kind: "ripe"; readonly slot: number; readonly share: number; readonly lesson?: string }
  /** It holds its breath: `seconds` later it bursts. */
  | { readonly kind: "brim"; readonly slot: number; readonly seconds: number }
  | { readonly kind: "burst"; readonly slot: number; readonly x: number; readonly y: number; readonly gain: number }
  /** What happens at the very top of the ladder, in steps from 0 to 1. */
  | { readonly kind: "secret"; readonly x: number; readonly y: number; readonly progress: number };

export interface State {
  readonly mode: Mode;
  readonly phase: "ready" | "falling" | "over";
  readonly holds: Kind;
  readonly next: Kind;
  readonly total: number;
  readonly best: number;
  readonly drops: number;
  readonly danger: number;
  /** For each kind, how often this player has ever made it. 0: still unknown. */
  readonly made: readonly number[];
  /** Guests that have reached the hand, across games. Bit 1 for Wild, 2 for Gold. */
  readonly guestsSeen?: number;
}

/** Additions of phase 3. */
export interface State {
  readonly juice?: number;
  readonly hasStar?: boolean;
  /** Seconds that are left without gravity, 0 when there is gravity. */
  readonly floats?: number;
  /** How fast time runs, 1 as a rule, less for a moment at something great. The rules use it inside `step`; sound and picture may follow it. */
  readonly pace?: number;
  /** The small feat that is next, and how many are done. */
  readonly feat?: { readonly text: string; readonly done: number; readonly of: number } | null;
}
export interface Game {
  /** Keeps what has not been written yet. For a page that may not come back. */
  save?(): void;
  /** Uses the star. Does nothing without one. */
  float?(): void;
}

export interface Game {
  readonly jar: Jar;
  readonly state: State;
  start(mode: Mode): void;
  aim(x: number): void;
  drop(): void;
  step(dt: number, heard: (event: GameEvent) => void): void;
}
/** `keep` holds the best, what was made and a game that was left, under the names that the rules choose. */
export type Keep = { get(name: string): string | null; set(name: string, value: string): void };
export type MakeGame = (makeJar: MakeJar, keep: Keep, now: () => Date) => Game;

/** How one jelly looks. Plain data, one file for all eleven: the cost of a jelly is the same whatever is written here. */
export interface Look {
  readonly name: string;
  /** Light that is left after one radius of jelly, for red, green and blue. */
  readonly tint: readonly [number, number, number];
  /** 0 is clear as glass, 1 is milky. */
  readonly cloud: number;
  /** Ridges of the mould around it, 0 for smooth, and how deep they are, as a share of the radius. */
  readonly ridges: number;
  readonly deep: number;
  /** What hangs in it. The picture has one way to draw each. */
  readonly inside: "none" | "seeds" | "bubbles" | "flakes" | "swirl" | "core" | "layers";
  readonly insideTint: readonly [number, number, number];
  /** Eyes: how far apart, how large and how high, as shares of the radius. */
  readonly eyes: { readonly apart: number; readonly size: number; readonly up: number };
}

/** What the picture sees. Values run from 0 to 1 unless signed (-1 to 1). Missing values mean zero. */
export interface Face {
  open: number;
  squint: number;
  /** Signed, right and up positive. */
  lookX: number;
  lookY: number;
  /** Surprise: wide eyes. */
  wide: number;
  /** Visibility. At rest there is no mouth. */
  mouth?: number;
  /** Signed, pout to grin. */
  smile?: number;
  /** From a line to a round O. */
  gape?: number;
  /** A flush in the light. */
  warmth?: number;
  /** Signed, worried (high inner corners) to angry (low inner corners). */
  lid?: number;
  /** Signed, viewer's left eye shut to viewer's right eye shut. */
  wink?: number;
}

/** The album writes a single face. Times since opening and since the last poke are in seconds. */
export type Portrait = (face: Face, kind: Kind, guest: Guest, seconds: number, pokedFor?: number) => void;

export interface Faces {
  /** One for each slot. */
  readonly now: readonly Face[];
  hear(event: GameEvent): void;
  step(dt: number, jellies: Jellies, danger: number): void;
}

export interface Picture {
  /** Only breath and dust moved in the last picture, so fewer in a second will do. */
  readonly calm?: boolean;
  /** Prepare the shaders and draw all passes off screen before the first frame. */
  prepare?(told: (share: number) => void): Promise<void>;
  /** Draw the album jelly in slot zero. Centre and radius are in CSS pixels. */
  portrait?(dt: number, jellies: Jellies, faces: Faces, x: number, y: number, r: number): void;
  hear(event: GameEvent): void;
  resize(width: number, height: number, density: number): void;
  /** During a float, hover is the slot the mouse would grab, or -1 for none. */
  draw(dt: number, game: Game, faces: Faces, juice?: Juice, hover?: number): void;
  /** Where a place on the screen is in the jar, in CSS pixels. */
  jarX(clientX: number): number;
  /** And the other way, for words that rise from a merge. */
  onScreen(x: number, y: number): { readonly x: number; readonly y: number };
  dispose(): void;
}

export interface Sound {
  /** On the first touch or key, since browsers allow it only then. */
  wake(): void;
  hear(event: GameEvent, jellies: Jellies): void;
  step(dt: number, game: Game): void;
  mute(on: boolean): void;
  /** The game stands still under a panel. */
  rest?(on: boolean): void;
  music(on: boolean): void;
}
