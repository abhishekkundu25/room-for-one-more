import { KINDS } from "../contract";

// D major pentatonic. Degree zero is D3.
const steps = [0, 2, 4, 7, 9];
function hz(degree: number) {
  const octave = Math.floor(degree / 5);
  return 146.8324 * 2 ** (octave + steps[degree - 5 * octave] / 12);
}

export function voices(ctx: AudioContext) {
  const master = ctx.createGain();
  const ceiling = ctx.createWaveShaper();
  // Keep quiet detail linear and round off coincident strikes below −3 dBTP.
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => .66 * Math.tanh((i - 512) / 81));
  master.connect(ceiling).connect(ctx.destination);
  const play = ctx.createGain(), music = ctx.createGain(), ending = ctx.createGain();
  music.connect(play).connect(master);
  ending.connect(master);

  // Only the air needs samples. The audio thread makes everything pitched.
  const air = ctx.createBuffer(1, 16000, 16000);
  const samples = air.getChannelData(0);
  let seed = 139;
  for (let i = 0; i < samples.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    samples[i] = seed / 2147483648;
  }

  function pan(x: number, bus: AudioNode = play) {
    const node = ctx.createStereoPanner();
    node.pan.value = x;
    node.connect(bus);
    return node;
  }

  function strike(out: AudioNode, at: number, gain: number, attack: number, decay: number) {
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, at).linearRampToValueAtTime(gain, at + attack)
      .exponentialRampToValueAtTime(gain * .0025, at + attack + 6 * decay)
      .linearRampToValueAtTime(0, at + attack + 6 * decay + .005);
    amp.connect(out);
    return amp;
  }

  function tone(out: AudioNode, at: number, f: number, gain: number, attack: number, decay: number, from = f) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, at);
    if (from !== f) osc.frequency.setTargetAtTime(f, at, Math.min(decay * .65, .12));
    osc.connect(strike(out, at, gain, attack, decay));
    osc.start(at);
    osc.stop(at + attack + 6 * decay + .006);
    return osc.detune;
  }

  function mist(out: AudioNode, at: number, f: number, gain: number, attack: number, decay: number) {
    const hiss = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    hiss.buffer = air;
    hiss.loop = true;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(f, at);
    filter.Q.value = 1.4;
    hiss.connect(filter).connect(strike(out, at, gain, attack, decay));
    hiss.start(at, at % 1);
    hiss.stop(at + attack + 6 * decay + .006);
    return filter.frequency;
  }

  function bubble(out: AudioNode, at: number, f: number, gain: number) {
    tone(out, at, f * 1.65, gain, .0025, .014, f);
  }

  function glass(out: AudioNode, at: number, degree: number, gain: number, decay: number) {
    const f = hz(degree);
    const bend = tone(out, at, f, gain, .008, decay);
    // The strike first flattens the bell. Each rebound is a little smaller.
    bend.setValueAtTime(-58, at);
    for (let i = 0; i < 6; i++) {
      bend.linearRampToValueAtTime(32 * (-.53) ** i, at + .032 + i * .068);
    }
    bend.linearRampToValueAtTime(0, at + .45);
    const low = Math.max(0, 1 - f / 330);
    tone(out, at + .002, f * 2.003, gain * (.23 + low * .52), .004, decay * (.45 + low * .8));
    tone(out, at, f * 3.016, gain * (.1 + low * .48), .003, .044 + low * decay);
  }

  function felt(out: AudioNode, at: number, degree: number, gain: number) {
    const f = hz(degree);
    tone(out, at, f, gain, .027, .61);
    tone(out, at + .004, f * 2.001, gain * .45, .012, .24);
    tone(out, at, f * 3, gain * .19, .006, .085);
  }

  // Adjacent harmonics carry the missing bass on a small speaker.
  function harmonics(out: AudioNode, at: number, f: number, level: number, size: number) {
    const n = Math.ceil(330 / f);
    tone(out, at, n * f, level, .009, .023 + .076 * size, n * f * 1.21);
    tone(out, at, (n + 1) * f, level * .67, .014, .022 + .064 * size, (n + 1) * f * 1.21);
  }

  function body(out: AudioNode, at: number, kind: number, gain: number) {
    const size = kind / (KINDS - 1);
    const f = hz(KINDS - 1 - kind) / 2;
    tone(out, at, f, gain, .004 + size * .005, .032 + .052 * size, f * 1.84);
    tone(out, at + .007, f * 2, gain * .34, .004, .03 + .025 * size, f * 2.65);
    if (size >= .3) harmonics(out, at, f, gain * (.12 + .34 * size), size);
    bubble(out, at + .022 + .017 * size, 350 + 1.4 * f, gain * .31);
  }

  let breath: GainNode | undefined;
  function rim(at: number, held: boolean) {
    if (held === !!breath) return;
    if (breath) {
      breath.gain.setTargetAtTime(0, at, .047);
      breath = undefined;
    } else {
      breath = ctx.createGain();
      breath.connect(play);
      mist(breath, at, 440, .061, .49, 1.7).exponentialRampToValueAtTime(1090, at + 2.4);
      tone(breath, at, hz(3), .024, .55, 1.7, hz(3) * .975);
      tone(breath, at, hz(8), .015, .76, 1.6, hz(8) * .988);
    }
  }

  return {
    rim,
    mute(on: boolean, awake: boolean) {
      if (awake) master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, .009);
      else master.gain.value = on ? 0 : 1;
    },
    music(on: boolean, awake: boolean) {
      if (awake) music.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .035);
      else music.gain.value = on ? 1 : 0;
    },
    drop(at: number, kind: number, x: number) {
      bubble(pan(x), at, hz(9 - kind), .055);
    },
    land(at: number, kind: number, x: number, force: number) {
      const out = pan(x);
      body(out, at, kind, .033 + .17 * force);
      mist(out, at, 1080 - kind * 62, .078 * force, .003, .021);
    },
    swing(at: number, kind: number, x: number, amount: number) {
      const f = hz(8 - kind);
      const out = pan(x);
      tone(out, at, f, .021 * amount, .009, .029, f * .71);
      mist(out, at, f * 2, .033 * amount, .007, .022);
    },
    slip(at: number, kind: number, x: number) {
      const out = pan(x);
      body(out, at, kind, .052);
      bubble(out, at + .036, 482 - 19 * kind, .022);
    },
    shiver(at: number, x: number, strength: number, over: boolean) {
      const out = pan(Math.max(-1, Math.min(1, x * 1.6)), over ? ending : play);
      const gain = Math.sqrt(strength);
      mist(out, at, 680, .042 * gain, .011, .028);
      tone(out, at, 314, .01 * gain, .013, .025, 475);
    },
    poke(at: number, kind: number, x: number, release: boolean) {
      const out = pan(x, ending);
      const f = hz(4 - kind), gain = release ? .043 : .085;
      tone(out, at, f, gain, .01, .071, f * (release ? .64 : 1.64));
      tone(out, at, f * 2, gain * .43, .014, .053, f * (release ? 1.32 : 2.85));
      if (kind >= 3) harmonics(out, at, f, gain * .36, .58);
      bubble(out, at + .026, 420 - 19 * kind, gain * .28);
    },
    melt(at: number, x: number) {
      const out = pan(x);
      mist(out, at, 310, .09, .11, .033).exponentialRampToValueAtTime(1220, at + .18);
      tone(out, at, 385, .04, .106, .025, 112);
      bubble(out, at + .124, 414, .035);
      bubble(out, at + .163, 657, .029);
    },
    ring(at: number, kind: number, x: number, degree: number, chain: number, close: boolean) {
      const out = pan(x);
      body(out, at, kind, close ? .063 : .108);
      // Crossfade to the octave below as the run climbs out of the sweet spot.
      const high = degree < 18 ? degree : 13 + (degree - 13) % 5;
      const blend = Math.max(0, (high - 13) / 5);
      // High notes cut through with less energy, especially in a rapid run.
      const gain = (.19 + .007 * Math.min(5, chain - 1)) * Math.min(1, 445 / hz(high)) * (close ? .57 : 1);
      const tail = .18 + kind * .013 + .022 * Math.min(4, chain - 1);
      glass(out, at + .009, high, gain * Math.sqrt(1 - blend), tail);
      if (blend) glass(out, at + .009, high - 5, gain * Math.sqrt(blend), tail);
      if (chain > 1) {
        const accent = chain === 3 || chain === 5 || chain === 8;
        const left = chain % 2 === 0;
        felt(pan(left ? -.44 : .44), at + .061, high > 12 ? high - 10 : high - 5, close ? .021 : accent ? .048 : .031);
      }
    },
    found(at: number, degree: number) {
      glass(pan(-.32), at + .124, degree + 3, .055, .24);
      glass(pan(.32), at + .29, degree + 5, .051, .34);
    },
    squeeze(at: number, x: number) {
      const out = pan(x);
      mist(out, at, 500, .034, .06, .058).linearRampToValueAtTime(210, at + .14);
      tone(out, at, 163, .014, .057, .042, 306);
      bubble(out, at + .088, 283, .009);
    },
    key(at: number, degree: number, gain: number, x: number) {
      felt(pan(x, music), at, degree, gain);
    },
    chime(at: number, degree: number, gain: number, x: number) {
      glass(pan(x, music), at, degree, gain, .46);
    },
    secret(at: number, x: number) {
      const out = pan(x);
      mist(out, at, 1300, .21, .59, .05).exponentialRampToValueAtTime(100, at + .65);
      tone(out, at, hz(-5), .22, .53, .13, hz(7));
      for (let i = 0; i < 5; i++) glass(pan(.52 * Math.cos(i * 2.5)), at + .74 + i * .065, 3 + i * 2, .087, .44);
    },
    splat(at: number, x: number) {
      ending.gain.setTargetAtTime(1, at, .01);
      const out = pan(x, ending);
      tone(out, at, 68, .28, .006, .089, 251);
      const spray = ctx.createBiquadFilter();
      spray.frequency.value = 2200;
      spray.connect(out);
      mist(spray, at, 490, .39, .004, .044);
      for (let i = 0; i < 7; i++) bubble(out, at + i * i * .004, 288 + (i * 211) % 470, .066 - i * .006);
    },
    end(at: number, best: boolean) {
      rim(at, false);
      play.gain.setTargetAtTime(0, at, .055);
      if (best) {
        felt(ending, at + .55, 0, .089);
        [5, 7, 8, 10].forEach((d, i) => glass(ending, at + .55 + i * .143, d, .09, .37));
      }
    },
    restart(at: number) {
      play.gain.cancelScheduledValues(at).setTargetAtTime(1, at, .025);
      ending.gain.cancelScheduledValues(at).setTargetAtTime(0, at, .025);
    },
  };
}
