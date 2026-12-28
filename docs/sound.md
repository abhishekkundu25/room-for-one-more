# The sound of the jar

The low strike tells you how big the jelly is. Its pitch falls from D4 to D2 across eleven kinds and its decay grows from 32 to 84 ms. For a crowd landing in one frame only the hardest impact plays. The next has to wait 74 ms.

The pull begins on `melt`. The bell waits for `score`, where the rules know both the size and the chain. After the first note, every merge climbs one step in D major pentatonic, even if it made a larger jelly. Starting with the smallest pair, the first ten steps are D4, E4, F♯4, A4, B4, D5, E5, F♯5, A5 and B5. Above A5 the lower octave gradually takes over. Each strike bends flat and springs back. A quieter felt note answers from alternating sides, with extra weight on steps three, five and eight. Simultaneous merges play 78–112 ms apart.

The backing has a 390 ms pulse. The bass moves through eight phrases while the right hand moves through five, with seven variations in timing. The fill of the jar adds voices. The upper part leaves gaps for the chain. The music switch leaves the bell, its answer and all other effects intact.

## Page

At load, pass the jar’s drop simulation to `makeSound(juice)`. Advance the drops before calling `sound.step`. Opening the audio device can stall the caller. The first gesture only needs to resume it. The audio thread makes the tones, with a single second of seeded noise for air. Pass events straight to `hear` before `step`, including events after a jelly goes out. The splat follows that jelly to the floor and the record waits for the last chain to settle. Hidden tabs suspend the clock.

Muting, a panel (`rest`) and the end of a game suspend the clock too, five seconds later, when the last tail has rung. While muted, `hear` makes no voices and only follows where the game is, so that unmuting opens the right bus. Any touch or key wakes it. `node scripts/sound-rest.mjs <build>` checks this in both browsers.

## Silent checks

Run `node --test scripts/sound.test.mjs` or `node scripts/sound.test.mjs --webkit`. The 33 checks include a touch on a device guarded by zero gain, pitch measurements on the ten rendered notes and a comparison of sixty simultaneous small impacts with the strongest one alone.

Run `node scripts/sound.mjs` with optional `--webkit`. This builds under `.builds/17`, checks the first touch and uses OfflineAudioContext and FFmpeg to write 48 kHz stereo WAVs and spectrograms there. The game uses the current jar and rules, Today for January 3, 2026, and a drop every 54 frames when ready. It spends each star immediately. Use `--calm` to leave the star alone, or `--peak` to render only the scripted float. The isolated chain is scripted. The bounce take uses the real jar for the drop, press and release, with a simulated end at three seconds. Changes to the jar or rules can change the game.

## When Cloud Nine ripens

Each landing lifts a quiet note one step from D2 towards E4. Waiting lets the note die away. From the ninth landing a second tone joins across the jar. If the last landing starts the breath, silence takes the place of that note. The whole mix fades out in the usual 4 ms of scheduling time. It stays at zero for at least 250 ms on a running clock and waits for the actual burst.

A low B swells under the syrup. The spray spreads from the jelly to both sides in 230 ms as a D major chord settles underneath. The backing waits 1.35 seconds. For the first 1.7 seconds the strongest returning drop can sound every 42 ms. Beads running down the front of the glass make quieter notes as they reach the pool.

Run `node scripts/sound.mjs --ripe` with optional `--webkit`. It seeds one Cloud Nine and makes twelve drops with the real rules and jar. The 28-second takes go in `.builds/05/ripe`. In one run per browser both had 12,000 zero samples in each channel between the breath and burst at 48 kHz, −17.9 LUFS integrated and −3.9 dBTP. Each reached 40 simultaneous sources. In Chromium the first 20 ms of the burst measured −39.5 dBFS RMS, rising to −9.3 dBFS at 125–270 ms. Side to mid grew from −23.1 dB at 50–125 ms to −7.8 dB at 390–600 ms. Scheduling over 1,680 frames took 0.1 ms at p99 and 0.6 ms worst in Chromium. WebKit recorded five frames at its 1 ms timer resolution.

The drop wakes a sleeping device at release. With output held at zero and suspension forced just before release, advancing the clock 20 ms took 516 ms in Chromium and 473 ms in WebKit. The last flight in this run took 1,067 ms. A wake first requested at the breath could miss the burst. These measurements cover one flight and one device. No sound was played.

## When juice appears

The soft pull and bell play on ordinary merges. The splash uses the same `splashes` decision as the picture. With the rules in `65766b7`, a pair of kind 7 or higher, a live gold guest or the fourth merge on the ground makes a splash. A gold merge on that fourth step still splashes only once.

The trickle follows the strongest visible drop rebounding near the floor, at most once per 96 ms. Its position sets the pan, its speed sets the level and its radius sets the pitch. While the jar floats the trickle stops. Gravity always returns with a low strike. It only adds spray if drops remain.

## When gravity goes

The light in the meter has a quiet glass tone that climbs in six steps. The star plays three glass notes. Spending it fades the entire ordinary mix, including any low notes already ringing. A sigh opens from the centre to both sides. Two voices start together, then separate into a fourth. Each hand has its own throw, panned along the direction of release.

The float has its own count, carried across saves. Each merge takes the next step from E4 up to D6 and beyond, with the lower octave taking over gradually. A second strike answers across the glass. The accompaniment dips for the main strike. Switching music off leaves the melody and countdown. Five accelerating swells follow the last 1.5 seconds on the game clock. Clearing the last pair can shorten that clock. The room falls quiet just before the bang, but the final merge can still ring over the returning bass.

In the scripted 14-second take, gravity goes at 3 seconds and returns at 11. The ten merges change side, size and chain. In Chromium and WebKit, all ten expected notes led their 100 ms windows with music on, both directly and through the phone filter. One Chromium render with the quieter liquid effects measured −13.9 LUFS and −3.7 dBTP, with at most 40 sources and a largest adjacent sample change below 0.100.

Before the change to liquid effects, one Chromium game had 66 drops, 40 merges and a 7.5-second float with three merges. It measured −15.3 LUFS and −3.8 dBTP. The phone filter gave −19.9 LUFS and −4.0 dBTP. Energy through two 4 kHz high-pass filters was 35.8 dB below the full mix. The maximum sample step was below 0.129. Scheduling for 4,380 frames took 0.1 ms at p99 and 0.7 ms worst, with at most 57 sources including tails.

| Time in that game (s) | Stereo RMS (dBFS) | Power below 200 Hz relative to all frequencies (dB) | Side to mid (dB) |
| --- | ---: | ---: | ---: |
| Before, 24–26.86 | −15.5 | −8.2 | −14.5 |
| Lift, 26.93–27.28 | −13.3 | −31.4 | −8.1 |
| Floating, 27.30–32.86 | −18.8 | −45.7 | −3.6 |
| Countdown, 32.88–34.24 | −17.2 | −43.5 | −3.6 |
| Hush, 34.30–34.37 | −42.5 | −58.8 | −3.0 |
| Impact, 34.37–34.87 | −10.6 | −2.5 | −17.9 |

Each spectrum uses a Hann window over the stated interval. Side to mid compares the difference between the channels with their sum.

A separate paired Chromium check left the star alone for the same 74 drops and 51 merges, with jar `4f64945` and rules as in `bd45769`. The previous sound at `8761ecd` measured −14.9 LUFS and −3.8 dBTP. The new sound at `db3f4a6` measured −14.7 LUFS and −3.7 dBTP. Each measurement is one offline render. Nobody has listened to these takes.

## Following a squeeze

The loudest landing gets one voice. For each frame the sound reads that jelly’s outline, following its ID so a merge ends the swing. When the jelly stops stretching taller and starts to widen again, a small upward bend follows. Its level comes from the change in shape since the last turn. Holding the shape still holds back the next accent indefinitely.

A descending jelly under pressure can start a creak when it narrows below 89% of its resting diameter and stretches above 105% in height. Recovering 96% of its width gives the plop. Only one jelly can own that sound at a time. A wave takes the strongest new shiver on each front, panned to its place in the pile. Sixty identical simultaneous shivers produce the same samples as one within a single bit of 16-bit PCM.

Keep calling `step` after the game ends. The strongest finger pressure picks a jelly, including one outside the jar. The press bends down and the release bends up. Large jellies speak lower. Upper harmonics give the low notes some presence through the phone filter.

With jar revision `200924e`, one paired Chromium run used the same 100 drops and 78 merges for both mixes. The previous sound (`482b407`) and this one measured −14.6 LUFS and −3.8 dBTP each. The phone simulations both measured −20.4 LUFS. The difference between the two full renders was 22.4 dB below the earlier mix by RMS. The new graph reached 79 sources including fading tails. Scheduling took 0.1 ms at p99 and 0.6 ms worst over 5,700 frames.

In the isolated small drop, six rebound accents peaked one or two frames after the six corresponding maximum stretches at 60 Hz. Their levels fell from −30.5 to −44.2 dBFS RMS, measured in frame-length windows after subtracting the previous render. The finger goes down at four seconds and lifts at 4.5 seconds. Both Chromium and WebKit passed the small and large drop tests. No sound was played.

## Phase 1 mix and impact checks

The reference was the saved 60-second Thin Skin run. Its three local renders each measured −16.2 LUFS integrated and −1.7 dBTP with the same FFmpeg EBU R128 meter. The new mix raises low levels, rounds off coincident peaks and gives close or high chain notes less gain.

One render in each engine during development gave 62 drops, 35 merges and 3,660 frames including the ending. Both measured −15.8 LUFS and −3.8 dBTP, with at most 38 simultaneous sources including quiet tails. The isolated ten-note run peaked at −3.9 dBTP. In the game the signal through two 4 kHz high-pass filters was 39.3–39.4 dB below the full mix. The largest adjacent sample jump was 0.079 of full scale.

The script also writes `phone.wav` and `phone.png` from the same game through two 300 Hz high-pass filters. The filtered game measured −21.2 LUFS and peaked at −5.7 dBTP or lower. Adjacent harmonics keep the larger strikes present above the cutoff. In a separate test the largest landing lost 8.3 dB through this filter over its first 160 ms, down from 18.0 dB. The largest merge led a half-force second-kind plop by 10.6 dB in the full mix and 4.7 dB after filtering. All ten chain notes remained the strongest pitches in their windows with accompaniment on both paths.

The first jelly went out at 55.133 s, struck at 55.900 s and the game ended at 56.583 s. The breath continues until the outside jelly reports a landing near the floor. The position and speed cover gentle impacts without a landing event. The splat plays only once, including when the jelly bounces. In the Chromium render the last 250 ms before contact measured −34.5 dBFS RMS, the next strike −10.1 dBFS over 80 ms and the 80 ms before the end −64.5 dBFS.

Scheduling includes measurement hooks and excludes device latency and processing on the audio thread. Chromium measured 0.1 ms at p99 and 0.5 ms worst. WebKit rounded nine frames to 1 ms and all others to zero. This cannot establish a strict sub-millisecond maximum. Cold device opening at load took 132 ms in Chromium and 43 ms in WebKit in those runs. Nobody has listened to these renders. The filter cannot establish how the game sounds on a particular phone or after an hour.
