"""Prepare the crane recordings from the adjacent official HQ previews."""

from pathlib import Path
import subprocess

source = Path(__file__).resolve().parent
output = source.parents[2] / "public" / "audio" / "sfx" / "yard-crane"
output.mkdir(parents=True, exist_ok=True)

for name, original, start, duration, filters in (
    ("yard-air", "outdoor", 2.10, 11, "highpass=f=100,lowpass=f=5300,volume=2.5dB"),
    ("hoist-empty", "column", 1.45, 1.5, "highpass=f=105,lowpass=f=3000,volume=13dB"),
    ("hoist-loaded", "freight", 7.00, 1.5, "highpass=f=95,lowpass=f=2200,volume=-5dB"),
    ("trolley", "motor", 4.20, 3.5, "highpass=f=110,lowpass=f=2800,volume=-3.5dB"),
    ("pallet", "crate", 6.312, .20, "highpass=f=55,lowpass=f=3600,volume=2dB,"
                                  "afade=t=in:st=0:d=0.005,afade=t=out:st=0.12:d=0.08"),
):
    subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(source / (original + ".mp3")),
         "-t", str(duration), "-ac", "1", "-ar", "48000", "-af", filters, "-c:a", "pcm_s16le",
         "-y", str(output / (name + ".wav"))], check=True,
    )
