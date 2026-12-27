# The sound of the jar

The low strike tells you how big the jelly is. Its pitch falls from D4 to D2 across eleven kinds and its decay grows from 32 to 84 ms. For a crowd landing in one frame only the hardest impact plays. The next has to wait 74 ms.

The pull begins on `melt`. The bell waits for `score`, where the rules know both the size and the chain. After the first note, every merge climbs one step in D major pentatonic, even if it made a larger jelly. Starting with the smallest pair, the first ten steps are D4, E4, F♯4, A4, B4, D5, E5, F♯5, A5 and B5. Above A5 the lower octave gradually takes over. Each strike bends flat and springs back. A quieter felt note answers from alternating sides, with extra weight on steps three, five and eight. Simultaneous merges play 78–112 ms apart.

The backing has a 390 ms pulse. The bass moves through eight phrases while the right hand moves through five, with seven variations in timing. The fill of the jar adds voices. The upper part leaves gaps for the chain. The music switch leaves the bell, its answer and all other effects intact.

## Page

Make one sound instance at load. Opening the audio device can stall the caller. The first gesture only needs to resume it. The audio thread makes the tones, with a single second of seeded noise for air. Pass events straight to `hear` before `step`, including events after a jelly goes out. The splat follows that jelly to the floor and the record waits for the last chain to settle. Hidden tabs suspend the clock.

## Silent checks

Run `node --test scripts/sound.test.mjs` or `node scripts/sound.test.mjs --webkit`. The nine checks include a touch on a device guarded by zero gain, pitch measurements on the ten rendered notes and a comparison of sixty simultaneous small impacts with the strongest one alone.

Run `node scripts/sound.mjs` with optional `--webkit`. This builds under `.builds/05`, checks the first touch and uses OfflineAudioContext and FFmpeg to write 48 kHz stereo WAVs and spectrograms there. The game uses the current jar and rules, Today for January 3, 2026, and a drop every 54 frames when ready. The isolated chain is scripted. Changes to the jar or rules can change the game.

One build of each engine during development gave 56 drops, 31 merges and 3,300 frames including the ending. Both measured −27.2 LUFS integrated and −9.3 dBTP, with at most 28 simultaneous sources including quiet tails. Energy through two 4 kHz high-pass filters was 39.3–39.5 dB below the full mix. The largest jump between adjacent samples was 0.0245 of full scale. These last two checks can flag harshness or clicks. Nobody has listened to these renders or judged an hour of play.

Timing covers event scheduling and sound steps on the main thread, including measurement hooks. It excludes device latency and rendering on the audio thread. Chromium measured 0.1 ms at p99 and 0.5 ms worst. WebKit rounded five frames to 1 ms and all others to zero. This cannot establish a strict sub-millisecond maximum. Cold device opening at load took 84 ms in Chromium and 40 ms in WebKit in those runs.
