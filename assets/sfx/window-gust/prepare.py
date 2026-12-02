"""Prepare the wind and leaf layers from the adjacent official HQ previews."""

from pathlib import Path
import subprocess

source = Path(__file__).resolve().parent
output = source.parents[2] / "public" / "audio" / "sfx" / "window-gust"
output.mkdir(parents=True, exist_ok=True)

for name, start, band, gain_db, right in (
    ("wind", 20.15, "highpass=f=130,lowpass=f=3100", -7, .42),
    ("foliage", 25.25, "highpass=f=420,lowpass=f=5200", 9, .34),
):
    mix = f"pan=stereo|c0=0.5*c0+0.5*c1|c1={right}*c0+{right}*c1"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(source / (name + ".mp3")),
         "-t", "5", "-ar", "48000", "-af", f"{band},{mix},volume={gain_db}dB",
         "-c:a", "pcm_s16le", "-y", str(output / (name + ".wav"))], check=True,
    )

# A single continuous gust heard from inside, preserving its recorded rise and fall.
subprocess.run(
    ["ffmpeg", "-v", "error", "-ss", "15.69", "-i", str(source / "wind.mp3"), "-t", "5",
     "-ar", "48000", "-af",
     "highpass=f=135,lowpass=f=4200,pan=stereo|c0=0.88*c0+0.12*c1|c1=0.12*c0+0.78*c1,volume=-14dB",
     "-c:a", "pcm_s16le", "-y", str(output / "natural-wind.wav")], check=True,
)
