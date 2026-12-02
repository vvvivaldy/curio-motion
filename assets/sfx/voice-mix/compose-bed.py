"""Produce the original music fixture used in the dialogue A/B."""
import math
import struct
import wave
from pathlib import Path

rate = 48_000
frames = 11 * rate
# Each bar uses a different voicing. Delay and harmonics soften the transients.
chords = ((43, 55, 62, 69), (41, 53, 60, 67), (46, 58, 65, 72), (45, 57, 64, 69))
notes = [(bar * 2.75 + beat * 0.6875, chord[index], 0.31 if beat == 0 else 0.15)
         for bar, chord in enumerate(chords) for beat, index in enumerate((0, 2, 1, 3))]
track = [0.0] * frames
for start, note, volume in notes:
    frequency = 440 * 2 ** ((note - 69) / 12)
    start_sample = round(start * rate)
    for offset in range(min(round(1.7 * rate), frames - start_sample)):
        elapsed = offset / rate
        envelope = min(1.0, elapsed / 0.07) * math.exp(-elapsed / 0.31)
        envelope *= min(1.0, (1.7 - elapsed) / 0.20)
        angle = math.tau * frequency * elapsed
        track[start_sample + offset] += volume * envelope * (
            math.sin(angle) + 0.29 * math.sin(2 * angle) + 0.12 * math.sin(3 * angle)
        )

path = Path(__file__).resolve().parents[3] / 'public/audio/sfx/voice-mix/yard-score.wav'
path.parent.mkdir(parents=True, exist_ok=True)
delay = round(0.13 * rate)
with wave.open(str(path), 'wb') as out:
    out.setparams((1, 2, rate, frames, 'NONE', 'not compressed'))
    out.writeframes(b''.join(
        struct.pack('<h', int(32767 * min(1.0, (frames - i) / (0.25 * rate)) *
                              (value + (0.14 * track[i - delay] if i >= delay else 0))))
        for i, value in enumerate(track)
    ))
