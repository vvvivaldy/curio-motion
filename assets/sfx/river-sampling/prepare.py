"""Rebuild the river scene's runtime WAVs with Python and FFmpeg."""

from array import array
from math import cos, exp, pi, sin
from pathlib import Path
import subprocess
import wave

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE.parents[2] / "public" / "audio" / "sfx" / "river-sampling"
RATE = 48_000


def decode(name, seconds, filters, start=0, channels=1):
    data = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-ss", str(start), "-i",
            str(SOURCE / (name + "-preview.mp3")), "-t", str(seconds),
            "-ac", str(channels), "-ar", str(RATE), "-af", filters, "-f", "f32le", "-",
        ],
        check=True, stdout=subprocess.PIPE,
    ).stdout
    samples = array("f", data)
    if len(samples) != round(seconds * RATE) * channels:
        raise ValueError(f"{name} did not decode to the requested length")
    return samples


def write_wav(name, samples, channels=1):
    pcm = array("h", (round(value * 32767) for value in samples))
    with wave.open(str(OUTPUT / (name + ".wav")), "wb") as file:
        file.setparams((channels, 2, RATE, 0, "NONE", "not compressed"))
        file.writeframes(pcm.tobytes())


OUTPUT.mkdir(parents=True, exist_ok=True)
stream = decode("stream", 6, "highpass=f=105,lowpass=f=1800,volume=19dB", start=12.5)
write_wav("stream", stream)
# Retain a little stereo width and the texture of splashing at the surface.
shore = decode("shore", 6, "highpass=f=180,lowpass=f=6000,"
               "pan=stereo|c0=0.85*c0+0.15*c1|c1=0.15*c0+0.85*c1,volume=11dB",
               start=12, channels=2)
write_wav("shore", shore, channels=2)

def shore_bed(final_wave):
    """Keep the first wash identical when comparing endings."""
    bed = array("f", [0.0]) * (6 * RATE * 2)
    for source_time, scene_time, length, fade_in, fade_out, gain_db in (
        (27.00, .74, 1.27, .16, .39, 0),
        final_wave,
    ):
        filters = ("highpass=f=190,lowpass=f=5200,"
                   "pan=stereo|c0=0.82*c0+0.18*c1|c1=0.18*c0+0.82*c1,"
                   f"volume={gain_db}dB,afade=t=in:st=0:d={fade_in},"
                   f"afade=t=out:st={length - fade_out:.3f}:d={fade_out}")
        wave_cut = decode("swash", length, filters, start=source_time, channels=2)
        start = round(scene_time * RATE) * 2
        bed[start:start + len(wave_cut)] = wave_cut
    return bed


write_wav("swash", shore_bed((4.65, 4.24, 1.62, .18, .49, 2)), channels=2)
# Start the same wave earlier and preserve more of its natural retreat.
write_wav("backwash", shore_bed((4.56, 3.94, 2.05, .24, .26, 2)), channels=2)

# The quiet between individual waves belongs to the same location.
shore_air = array("f")
overlap = round(.18 * RATE)
for start, length, gain_db in ((.58, 2.38, 2.5), (24.88, 1.48, 0), (32.10, 1.20, .5), (15.92, 1.48, 0)):
    water = decode("swash", length, "highpass=f=170,lowpass=f=5000,"
                   f"pan=stereo|c0=0.82*c0+0.18*c1|c1=0.18*c0+0.82*c1,volume={gain_db}dB",
                   start=start, channels=2)
    if not shore_air:
        shore_air.extend(water)
        continue
    for frame in range(overlap):
        angle = pi * .5 * frame / (overlap - 1)
        for channel in range(2):
            sample = frame * 2 + channel
            index = len(shore_air) - overlap * 2 + sample
            shore_air[index] = shore_air[index] * cos(angle) + water[sample] * sin(angle)
    shore_air.extend(water[overlap * 2:])
assert len(shore_air) == 6 * RATE * 2
write_wav("shore-bed", shore_air, channels=2)

seat = decode("seat", .16, "highpass=f=120,lowpass=f=4300,volume=-4dB,"
             "afade=t=in:st=0:d=0.001,afade=t=out:st=0.065:d=0.095")
write_wav("seat", seat)

# One short equipment confirmation around the lamp's first lit frame.
duration = .125
signal = []
for index in range(round(duration * RATE)):
    t = index / RATE
    envelope = min(1, t / .006) * exp(-27 * t) * min(1, (duration - t) / .025)
    tone = sin(2 * pi * 820 * t) + .18 * sin(2 * pi * 1230 * t)
    signal.append(.27 * envelope * tone)
write_wav("signal", signal)
