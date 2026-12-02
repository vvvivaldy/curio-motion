"""Prepare the RainStation recordings from the adjacent official HQ previews."""

from pathlib import Path
import subprocess

source = Path(__file__).resolve().parent
output = source.parents[2] / "public" / "audio" / "sfx" / "rain-station"
output.mkdir(parents=True, exist_ok=True)

for name, original, start, duration, filters in (
    ("canopy-rain", "rain-prefix", 9, 12, "highpass=f=145,lowpass=f=4800,volume=13dB"),
    ("train-departure", "train", 0, 6.375, "highpass=f=65,lowpass=f=3500,volume=-5dB"),
    ("card-tap", "card", 3.7898, 4 / 24, "highpass=f=180,lowpass=f=4500,volume=-15dB,"
                                            "afade=t=in:st=0:d=0.005,afade=t=out:st=0.105:d=0.06"),
):
    cut = f"atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(source / (original + ".mp3")), "-t", str(duration),
         "-af", f"{cut},{filters}", "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", "-y", str(output / (name + ".wav"))],
        check=True,
    )
