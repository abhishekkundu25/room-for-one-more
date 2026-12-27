# The sound of the jar

The low strike tells you how big the jelly is. Its pitch falls from D4 to D2 across eleven kinds and its decay grows from 32 to 84 ms. For a crowd landing in one frame only the hardest impact plays. The next has to wait 74 ms.

The pull begins on `melt`. The bell waits for `score`, where the rules know both the size and the chain. After the first note, every merge climbs one step in D major pentatonic, even if it made a larger jelly. Starting with the smallest pair, the first ten steps are D4, E4, F♯4, A4, B4, D5, E5, F♯5, A5 and B5. Above A5 the lower octave gradually takes over. Each strike bends flat and springs back. A quieter felt note answers from alternating sides, with extra weight on steps three, five and eight. Simultaneous merges play 78–112 ms apart.

The backing has a 390 ms pulse. The bass moves through eight phrases while the right hand moves through five, with seven variations in timing. The fill of the jar adds voices. The upper part leaves gaps for the chain. The music switch leaves the bell, its answer and all other effects intact.

## Page

Make one sound instance at load. Opening the audio device can stall the caller. The first gesture only needs to resume it. The audio thread makes the tones, with a single second of seeded noise for air. Pass events straight to `hear` before `step`, including events after a jelly goes out. The splat follows that jelly to the floor and the record waits for the last chain to settle. Hidden tabs suspend the clock.

## Silent checks

Run `node --test scripts/sound.test.mjs` or `node scripts/sound.test.mjs --webkit`. The eleven checks include a touch on a device guarded by zero gain, pitch measurements on the ten rendered notes and a comparison of sixty simultaneous small impacts with the strongest one alone.

Run `node scripts/sound.mjs` with optional `--webkit`. This builds under `.builds/05`, checks the first touch and uses OfflineAudioContext and FFmpeg to write 48 kHz stereo WAVs and spectrograms there. The game uses the current jar and rules, Today for January 3, 2026, and a drop every 54 frames when ready. The isolated chain is scripted. Changes to the jar or rules can change the game.

## Mix and impact checks

The reference was the saved 60-second Thin Skin run. Its three local renders each measured −16.2 LUFS integrated and −1.7 dBTP with the same FFmpeg EBU R128 meter. The new mix raises low levels, rounds off coincident peaks and gives close or high chain notes less gain.

One render in each engine during development gave 62 drops, 35 merges and 3,660 frames including the ending. Both measured −15.8 LUFS and −3.8 dBTP, with at most 38 simultaneous sources including quiet tails. The isolated ten-note run peaked at −3.9 dBTP. In the game the signal through two 4 kHz high-pass filters was 39.3–39.4 dB below the full mix. The largest adjacent sample jump was 0.079 of full scale.

The script also writes `phone.wav` and `phone.png` from the same game through two 300 Hz high-pass filters. The filtered game measured −21.2 LUFS and peaked at −5.7 dBTP or lower. Adjacent harmonics keep the larger strikes present above the cutoff. In a separate test the largest landing lost 8.3 dB through this filter over its first 160 ms, down from 18.0 dB. The largest merge led a half-force second-kind plop by 10.6 dB in the full mix and 4.7 dB after filtering. All ten chain notes remained the strongest pitches in their windows with accompaniment on both paths.

The first jelly went out at 55.133 s, struck at 55.900 s and the game ended at 56.583 s. The breath continues until the outside jelly reports a landing near the floor. The position and speed cover gentle impacts without a landing event. The splat plays only once, including when the jelly bounces. In the Chromium render the last 250 ms before contact measured −34.5 dBFS RMS, the next strike −10.1 dBFS over 80 ms and the 80 ms before the end −64.5 dBFS.

Scheduling includes measurement hooks and excludes device latency and processing on the audio thread. Chromium measured 0.1 ms at p99 and 0.5 ms worst. WebKit rounded nine frames to 1 ms and all others to zero. This cannot establish a strict sub-millisecond maximum. Cold device opening at load took 132 ms in Chromium and 43 ms in WebKit in those runs. Nobody has listened to these renders. The filter cannot establish how the game sounds on a particular phone or after an hour.
