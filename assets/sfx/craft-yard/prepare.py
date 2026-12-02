"""Rebuild the courtyard's mono PCM WAVs from its adjacent documented CC0 previews."""

from array import array
from math import cos, pi, sqrt
from pathlib import Path
import subprocess
import sys
import wave

SOURCE = Path(__file__).resolve().parent
OUTPUT = SOURCE.parents[2] / "public" / "audio" / "sfx" / "craft-yard"
RATE = 48_000
FPS = 24


def decode(name, filters):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(SOURCE / (name + "-preview.mp3")),
        "-ac", "1", "-ar", str(RATE), "-af", filters, "-f", "f32le", "-",
    ])
    samples = array("f", raw)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def excerpt(samples, start, duration):
    start_sample = round(start * RATE)
    length = round(duration * RATE)
    padding = max(0, -start_sample)
    values = array("f", [0.0]) * padding
    values.extend(samples[max(0, start_sample):start_sample + length])
    if len(values) != length:
        raise ValueError(f"Short decoded excerpt at {start:.3f}s")
    return values


def fade_edges(samples, attack, release):
    attack_samples = round(attack * RATE)
    release_samples = round(release * RATE)
    for i in range(attack_samples):
        samples[i] *= .5 - .5 * cos(pi * i / attack_samples)
    for i in range(release_samples):
        samples[-1 - i] *= .5 - .5 * cos(pi * i / release_samples)


def write(name, samples, loudness, measurement=.050):
    window = round(measurement * RATE)
    windows = (samples[i:i+window] for i in range(0, len(samples)-window+1, window//2))
    peak_rms = max(sqrt(sum(value*value for value in block) / window) for block in windows)
    gain = min(10 ** (loudness / 20) / peak_rms, .86 / max(map(abs, samples)))
    encoded = array("h", (round(value * gain * 32767) for value in samples))
    if sys.byteorder != "little":
        encoded.byteswap()
    with wave.open(str(OUTPUT / (name + ".wav")), "wb") as file:
        file.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        file.writeframes(encoded.tobytes())


def sawing(samples, name, frames, source_peaks, scene_centres):
    first, end = frames
    phrase = array("f", [0.0]) * ((end - first) * (RATE // FPS))
    for source_peak, scene_centre in zip(source_peaks, scene_centres, strict=True):
        # Keep each original stroke's timbre and contour. Shift its stronger centre
        # to a different sweep of the blade and leave the direction change quiet.
        stroke = excerpt(samples, source_peak - .215, .480)
        fade_edges(stroke, .049, .062)
        offset = round((scene_centre - .215) * RATE) - first * (RATE // FPS)
        if offset < 0 or offset + len(stroke) > len(phrase):
            raise ValueError(f"Saw stroke outside {name}")
        for i, value in enumerate(stroke, offset):
            phrase[i] += value
    write(name, phrase, -24.5)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    saw = decode("saw", "highpass=f=155,lowpass=f=4100")
    sawing(saw, "saw-1", (11, 99), (3.730, 4.470, 5.130, 5.730, 6.290),
           (.800, 1.565, 2.330, 3.080, 3.780))
    sawing(saw, "saw-2", (127, 218), (20.630, 21.110, 21.690, 22.290, 22.910),
           (5.655, 6.400, 7.145, 7.910, 8.670))

    wheel = decode("wheel", "highpass=f=155,lowpass=f=2150")
    for name, start, frames in (("spit-1", 12.10, 63), ("spit-2", 27.10, 57)):
        source = excerpt(wheel, start, frames / FPS)
        fade_edges(source, .075, .105)
        write(name, source, -29)

    steps = decode("steps", "highpass=f=105,lowpass=f=4900")
    for index, attack in enumerate((.029, .952, 1.889, 3.247, 4.528, 5.646), 1):
        source = excerpt(steps, attack - .042, .28)
        fade_edges(source, .007, .071)
        write(f"stone-step-{index}", source, -24.5, measurement=.022)


if __name__ == "__main__":
    main()
