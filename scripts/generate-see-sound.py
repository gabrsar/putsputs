"""Render a soft putsputs arrangement of Twinkle Twinkle Little Star.

88 seconds, 96 BPM, C major. Traditional public-domain melody; original
arrangement and standard-library synthesis. No samples, downloaded recordings
or runtime dependencies.
Run manually: python scripts/generate-see-sound.py. Not server startup work.
"""
from array import array
from pathlib import Path
import math
import random
import sys
import wave

RATE = 44100
DURATION = 88
BEAT = .625
BAR = 4 * BEAT
SIZE = 8192
TAU = 2 * math.pi
left = array('d', [0]) * (RATE * DURATION)
right = array('d', [0]) * (RATE * DURATION)
rng = random.Random(7777)


def table(partials):
    values = array('d', (sum(gain * math.sin(TAU * harmonic * i / SIZE)
                            for harmonic, gain in enumerate(partials, 1))
                         for i in range(SIZE)))
    maximum = max(abs(v) for v in values)
    return array('d', (v / maximum for v in values))


# Deliberately restrained upper harmonics: warmth without bright test tones.
voices = {
    'clear': table([1, .035]),
    'piano': table([1, .20, .08, .025, .008]),
    'strings': table([1, .26, .16, .075, .04, .015]),
    'horn': table([1, .33, .12, .035]),
    'bass': table([1, .12, .025]),
}


def note(at, midi, strength, length, voice='piano', pan=0):
    hz = 440 * 2 ** ((midi - 69) / 12)
    wt = voices[voice]
    phase = 0.
    step = hz * SIZE / RATE
    start = round(at * RATE)
    count = min(round(length * RATE), len(left) - start)
    gain_l = math.sqrt((1 - pan) / 2) * strength
    gain_r = math.sqrt((1 + pan) / 2) * strength
    sustained = voice in ('strings', 'horn')
    attack = .46 if voice == 'strings' else .14 if voice == 'horn' else .012
    release = min(length * .35, .75 if sustained else .20)
    decay = length * (.75 if voice == 'bass' else .40)
    for i in range(count):
        t = i / RATE
        env = min(1., t / attack) * min(1., (length - t) / release)
        if sustained:
            env *= .78 + .22 * math.sin(math.pi * t / length)
            # Slow, extremely small intonation movement; no beating bright saws.
            phase += step * (1 + .0011 * math.sin(TAU * 4.6 * t))
        else:
            env *= math.exp(-t / decay)
            phase += step
        index = int(phase) % SIZE
        fraction = phase % 1
        value = (wt[index] + (wt[(index + 1) % SIZE] - wt[index]) * fraction) * env
        left[start + i] += value * gain_l
        right[start + i] += value * gain_r


def drum(at, strength=.12, kind='low'):
    start = round(at * RATE)
    length = .85 if kind == 'low' else .27
    count = min(round(length * RATE), len(left) - start)
    filtered = 0.
    for i in range(count):
        t = i / RATE
        noise = rng.uniform(-1, 1)
        filtered += .085 * (noise - filtered)
        if kind == 'low':
            phase = TAU * (48 * t + 1.7 * (1 - math.exp(-t * 16)))
            value = (.88 * math.sin(phase) + .12 * filtered) * math.exp(-t / .19)
        else:
            value = filtered * math.exp(-t / .045) * .65
        value *= strength * min(1, t / .006) * min(1, (length - t) / .04)
        left[start + i] += value
        right[start + i] += value * .96


# Traditional melody, quarter notes with a half-note at the end of each line.
# It starts immediately: C C G G A A G / F F E E D D C. The first ten
# seconds show repeated pitches with different dynamics, then pitch movement.
A = [(60,1),(60,1),(67,1),(67,1),(69,1),(69,1),(67,2)]
B = [(65,1),(65,1),(64,1),(64,1),(62,1),(62,1),(60,2)]
C = [(67,1),(67,1),(65,1),(65,1),(64,1),(64,1),(62,2)]
theme = [A, B, C, C, A, B]
# One full statement, a lower-register variation, then a spacious four-line coda.
lines = theme + theme + [A, B, A, B]
for line_index, phrase in enumerate(lines):
    at = .18 + line_index * 8 * BEAT
    second_statement = 6 <= line_index < 12
    octave = -12 if 6 <= line_index < 8 else 0
    for index, (midi, beats) in enumerate(phrase):
        # Quiet/strong pairs are clear at the opening but remain musical.
        strength = ([.105,.19,.12,.19,.14,.19,.16][index]
                    if line_index == 0 else .155 if line_index < 6
                    else .13 if second_statement else .145)
        voice = 'piano' if not (6 <= line_index < 8) else 'horn'
        length = beats * BEAT * (.87 if voice == 'piano' else .94)
        if line_index >= 12:
            length *= 1.16
        note(at, midi + octave, strength, length, voice, .10)
        at += beats * BEAT

# Harmony follows the traditional tune. Two bars per phrase. Wide lower
# voicings, changing density and a quiet middle prevent a fixed repeating beat.
Cmaj = (36, [48,55,64])
Fmaj = (41, [53,57,60])
Gmaj = (43, [50,55,59])
Amin = (33, [52,57,60])
Dm = (38, [50,57,65])
line_chords = [(Cmaj,Fmaj),(Fmaj,Cmaj),(Gmaj,Dm),(Cmaj,Gmaj),(Cmaj,Fmaj),(Gmaj,Cmaj)]
for bar in range(32):
    at = .18 + bar * BAR
    if bar < 4:
        continue  # First ten seconds: the sound-to-image relationship is exposed.
    line_index = bar // 2
    source_line = line_index % 6 if line_index < 12 else (line_index - 12) % 2
    bass,chord = line_chords[source_line][bar % 2]
    if 12 <= bar < 16:
        intensity = .42  # A new register and a genuine pause in the orchestration.
    elif 16 <= bar < 24:
        intensity = .82
    elif 24 <= bar < 28:
        intensity = 1.0
    elif bar >= 28:
        intensity = .52
    else:
        intensity = .52 + (bar - 4) * .045
    for j,midi in enumerate(chord):
        note(at - .10,midi,.026 * intensity,3.05,'strings',[-.52,.1,.52][j])
    note(at,bass,.092 * intensity,2.4,'bass',-.05)
    if 18 <= bar < 28:
        note(at+.16,chord[0],.029 * intensity,2.3,'horn',-.2)
    if 8 <= bar < 12 or 18 <= bar < 28:
        pattern = [0,2,1] if bar % 2 else [1,0,2]
        for j,index in enumerate(pattern):
            note(at + (.5+j)*BEAT,chord[index],.043 * intensity,.82,'piano',-.3+j*.17)
        drum(at,.085 * intensity)
        if bar % 2 == 0:
            drum(at+2.5*BEAT,.040 * intensity)
        if bar >= 20:
            drum(at+1.5*BEAT,.04 * intensity,'brush')

# Final C major resolution, with a long natural tail and silent loop boundary.
for j,midi in enumerate([36,48,55,60,64]):
    note(78.93,midi,.029 if j else .060,7.3,'strings' if j else 'bass',(j-2)*.15)

# Short diffuse stereo room, kept nearly dry during the teaching introduction.
# Sparse unequal taps form a tail without a tempo-locked repeating delay.
print('Rendering room and master...', flush=True)
wet_l = array('d', [0]) * len(left)
wet_r = array('d', [0]) * len(right)
for seconds, gain in [(.061, .075), (.097, .062), (.149, .052), (.223, .044),
                      (.337, .036), (.487, .029), (.691, .022), (.919, .014)]:
    offset = round(seconds * RATE)
    for i in range(offset, len(left)):
        amount = gain * (.12 if i < RATE * 10 else 1)
        wet_l[i] += right[i - offset] * amount
        wet_r[i] += left[i - offset] * amount

# Gentle low-pass, DC blocker and global peak normalization (no pumping limiter).
alpha = 1 - math.exp(-TAU * 3800 / RATE)
peak = 0.
for channel, wet in [(left, wet_l), (right, wet_r)]:
    low = old_x = old_y = 0.
    for i in range(len(channel)):
        value = channel[i] + wet[i]
        dc = value - old_x + .9993 * old_y
        old_x, old_y = value, dc
        low += alpha * (dc - low)
        fade = min(1, max(0, (DURATION - i / RATE) / 1.8))
        channel[i] = low * fade
        peak = max(peak, abs(channel[i]))
scale = .79 / peak
pcm = array('h')
power = 0.
for l, r in zip(left, right):
    l, r = l * scale, r * scale
    power += l * l + r * r
    pcm.extend((round(l * 32767), round(r * 32767)))
if sys.byteorder != 'little':
    pcm.byteswap()
destination = Path(__file__).resolve().parents[1] / 'assets/audio/see-sound.wav'
with wave.open(str(destination), 'wb') as output:
    output.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
    output.writeframes(pcm.tobytes())
print(f'{destination.name}: {DURATION}s, stereo, {RATE}Hz, peak {20 * math.log10(.79):.2f} dBFS, '
      f'RMS {10 * math.log10(power / (2 * len(left))):.2f} dBFS, {destination.stat().st_size:,} bytes')
assert pcm[0] == pcm[1] == pcm[-1] == pcm[-2] == 0
assert max(pcm) < 32767 and min(pcm) > -32768
