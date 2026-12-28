import { KINDS } from "../contract";

// D major pentatonic. Degree zero is D3.
const steps = [0, 2, 4, 7, 9];
function hz(degree: number) {
  const octave = Math.floor(degree / 5);
  return 146.8324 * 2 ** (octave + steps[degree - 5 * octave] / 12);
}

export function voices(ctx: AudioContext) {
  const master = ctx.createGain(), room = ctx.createGain();
  const ceiling = ctx.createWaveShaper();
  // Keep quiet detail linear and round off coincident strikes below −3 dBTP.
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => .66 * Math.tanh((i - 512) / 81));
  master.connect(room).connect(ceiling).connect(ctx.destination);
  const play = ctx.createGain(), music = ctx.createGain(), ending = ctx.createGain();
  music.connect(play).connect(master);
  ending.connect(master);
  const sky = ctx.createGain(), skyMusic = ctx.createGain();
  sky.gain.value = 0;
  const cut = ctx.createBiquadFilter();
  cut.type = "highpass";
  cut.frequency.value = 275;
  cut.Q.value = -3;
  const duck = ctx.createGain();
  skyMusic.connect(duck).connect(sky).connect(cut).connect(master);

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
    /** Opens the right doors after a silence, without a sound of its own. */
    place(at: number, floating: boolean, over: boolean) {
      play.gain.cancelScheduledValues(at).setTargetAtTime(floating || over ? 0 : 1, at, .009);
      sky.gain.cancelScheduledValues(at).setTargetAtTime(floating && !over ? 1 : 0, at, .009);
      ending.gain.cancelScheduledValues(at).setTargetAtTime(over ? 1 : 0, at, .009);
    },
    music(on: boolean, awake: boolean) {
      for (const bus of [music, skyMusic]) {
        if (awake) bus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .035);
        else bus.gain.value = on ? 1 : 0;
      }
    },
    float(at: number, on: boolean) {
      rim(at, false);
      play.gain.setTargetAtTime(on ? 0 : 1, at, on ? .009 : .003);
      sky.gain.setTargetAtTime(on ? 1 : 0, at, .008);
      if (!on) return;
      // Air and a unison open out into a fourth, then dissolve into separate droplets.
      for (const side of [-1, 1]) {
        const out = pan(0, sky);
        out.pan.setValueAtTime(0, at).linearRampToValueAtTime(side * .94, at + .28);
        mist(out, at, 410, .128, .135, .17).exponentialRampToValueAtTime(2700, at + .52);
        tone(out, at, hz(side < 0 ? 8 : 10), .068, .17, .33, hz(5));
        bubble(out, at + .029, 425, .045);
        glass(out, at + (side < 0 ? .19 : .31), side < 0 ? 11 : 13, .046, .37);
      }
    },
    drift(at: number, beat: number) {
      const side = beat % 2 ? .88 : -.88;
      const degree = [8, 10, 12, 11, 9, 8, 7, 10][beat % 8];
      const f = hz(degree);
      const level = .052;
      tone(pan(side, skyMusic), at, f, level, .156, .47, f * .985);
      tone(pan(-side, skyMusic), at + .09, f * 1.004, level * .5, .23, .52);
      if (beat % 3 === 0) glass(pan(-side, skyMusic), at + .24, degree + 3, .018, .39);
    },
    fling(at: number, x: number, vx: number, speed: number) {
      const out = pan(x, sky);
      out.pan.setValueAtTime(x, at).linearRampToValueAtTime(Math.tanh(x + vx), at + .15);
      const strength = Math.min(1, .22 + speed * .33);
      mist(out, at, 860, .11 * strength, .023, .043).exponentialRampToValueAtTime(2360, at + .1);
      tone(out, at, 735 + 390 * strength, .065 * strength, .011, .036, 342);
      bubble(out, at + .065, 585, .024 * strength);
    },
    rise(at: number, x: number, count: number, close: boolean) {
      duck.gain.cancelScheduledValues(at).setTargetAtTime(.32, at, .015).setTargetAtTime(1, at + .164, .36);
      // Hand the line down an octave one partial at a time, keeping the climb audible.
      const degree = count < 13 ? count + 5 : 13 + (count - 13) % 5;
      const blend = Math.max(0, (degree - 14) / 4);
      const gain = (close ? .087 : .147) * Math.min(1, 676 / hz(degree));
      const out = pan(x, cut);
      bubble(out, at, 465 + 16 * degree, gain * .42);
      glass(out, at + .006, degree, gain * Math.sqrt(1 - blend), .29);
      if (blend) glass(out, at + .006, degree - 5, gain * Math.sqrt(blend), .31);
      const side = count % 2 ? -.9 : .9;
      const answer = degree < 10 ? degree + 5 : degree;
      tone(pan(side, cut), at + .044, hz(answer) * 1.004, gain * (degree < 10 ? .16 : .29), .052, .35);
      if (!close) glass(pan(-side, cut), at + .176, answer, gain * .24, .28);
    },
    warning(at: number, pulse: number, span: number) {
      const out = pan((pulse % 2 ? -1 : 1) * (.8 - pulse * .16), sky);
      const f = hz(8 + pulse);
      // Swell into each shorter gap until both sides meet at the centre.
      tone(pan(pulse % 2 ? .81 : -.81, sky), at, hz(pulse % 2 ? 8 : 10), .068 + .009 * pulse, span, .2);
      mist(out, at, 760, .046 + .016 * pulse, span, .06).linearRampToValueAtTime(1640, at + span);
      tone(out, at, f, .056 + .006 * pulse, .009, .071, f * 1.29);
      bubble(out, at + .046, f, .03);
    },
    hush(at: number) {
      sky.gain.setTargetAtTime(0, at, .021);
    },
    bang(at: number, count: number, wet: boolean) {
      // Keep the weight of the impact even in a dry jar.
      const f = hz(-5);
      tone(play, at, f, .227, .009, .21).setValueAtTime(1900, at).setTargetAtTime(0, at, .029);
      tone(play, at + .009, f * 2, .088, .009, .144, 329);
      harmonics(play, at, f, .088, 1);
      if (wet) for (const side of [-1, 1]) {
        const out = pan(side * .82);
        const spray = ctx.createBiquadFilter();
        spray.frequency.value = 2100;
        spray.connect(out);
        mist(spray, at, 1130, .159, .027, .098).exponentialRampToValueAtTime(392, at + .34);
      }
      if (count) {
        felt(pan(-.28), at + .11, 3, .066);
        glass(pan(.34), at + .18, count < 4 ? 5 : 10, .081, .44);
      }
    },
    spark(at: number, level: number) {
      tone(pan(.5), at + .16, hz(6 + Math.floor(level * 6)), .018, .021, .076);
    },
    star(at: number) {
      for (const [i, d] of [8, 11, 13].entries()) {
        glass(pan(.35 + i * .16), at + .17 + i * .106, d, .068, .35);
      }
    },
    guest(at: number, x: number, gold: boolean, floating: boolean) {
      const out = pan(x, floating ? sky : play);
      if (gold) {
        glass(out, at + .08, 10, .045, .22);
        glass(out, at + .152, 15, .038, .29);
      } else {
        tone(out, at, hz(11), .046, .023, .082, hz(6));
        bubble(out, at + .108, 417, .047);
      }
    },
    feat(at: number) {
      // A feat can arrive one event before lift-off.
      glass(pan(-.52, cut), at + .25, 12, .044, .19);
      glass(pan(.52, cut), at + .395, 10, .057, .36);
    },
    slow(at: number, floating: boolean) {
      const out = floating ? sky : play;
      mist(out, at, 1660, .083, .087, .087).exponentialRampToValueAtTime(320, at + .29);
      tone(out, at, hz(floating ? 7 : -2), .034, .084, .116, hz(10));
    },
    splash(at: number, x: number, size: number, floating: boolean) {
      const out = pan(x, floating ? sky : play);
      mist(out, at, 1110, .052 + .035 * size, .007, .033);
      bubble(out, at + .032, 688 - 211 * size, .026);
    },
    drip(at: number, x: number, radius: number, speed: number) {
      bubble(pan(x * 1.6), at, 820 - Math.min(420, radius * 30000), .034 * Math.min(1, speed));
    },
    ripen(at: number, share: number, x: number) {
      // A drop moves the tune one step. Waiting lets it die away.
      const f = hz(Math.round(share * 12) - 6);
      const level = .004 + .027 * share * share;
      const out = pan(x);
      tone(out, at, f, level, .245, .39, f * .965);
      tone(out, at + .055, 2 * f, level * .49, .23, .36, 1.96 * f);
      if (share >= .75) {
        tone(pan(-x), at + .13, f * 1.505, level * .46, .22, .32, f * 1.455);
      }
    },
    hold(at: number) {
      rim(at, false);
      room.gain.setValueAtTime(1, ctx.currentTime).linearRampToValueAtTime(0, at);
    },
    release(at: number) {
      room.gain.setValueAtTime(0, at).linearRampToValueAtTime(1, at + .05);
    },
    burst(at: number, x: number) {
      // A soft B under the jar. The skin opens outwards, then the chord settles onto D.
      const core = pan(x * .55);
      tone(core, at, hz(-6), .202, .104, .34, hz(-3));
      tone(core, at + .014, hz(-1), .121, .128, .35, hz(0));
      tone(core, at, hz(2), .064, .087, .29, hz(4));
      for (const side of [-1, 1]) {
        // A star spent during the pause lifts the spray while the bass leaves.
        const out = pan(x, cut);
        out.pan.setValueAtTime(x, at).linearRampToValueAtTime(.94 * side, at + .23);
        const veil = ctx.createBiquadFilter();
        veil.frequency.value = 1500;
        veil.connect(out);
        const start = at + (side < 0 ? .012 : .033);
        mist(veil, start, 340, .183, .094, .21)
          .exponentialRampToValueAtTime(1140, start + .19)
          .exponentialRampToValueAtTime(420, start + .58);
        tone(out, start, hz(side < 0 ? 7 : 9), .058, .121, .22, hz(4));
      }
      tone(pan(-.72), at + .115, hz(3), .072, .16, .54);
      tone(pan(.75), at + .205, hz(5), .079, .19, .61);
      tone(pan(-.86), at + .32, hz(7), .043, .17, .53);
      tone(pan(.53), at + .46, hz(8), .032, .18, .45);
      tone(play, at + .41, hz(0), .058, .21, .61);
    },
    bloom(at: number, degree: number) {
      const f = hz(degree - 5);
      tone(play, at, f, .074, .184, .33, f * 1.07);
      harmonics(play, at + .08, f, .044, 1);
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
      mist(out, at, 310, .044, .11, .033).exponentialRampToValueAtTime(680, at + .15);
      tone(out, at, 385, .04, .106, .025, 112);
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
