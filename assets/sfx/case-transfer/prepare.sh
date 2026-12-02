#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
source_dir=public/audio/sfx/courier
target_dir=public/audio/sfx/case-transfer
placement_preview=${1:?Pass the locally downloaded Freesound HQ MP3 preview shown in CREDITS.md}
expected_sha='682fe25631e7cdaee824d1975d060db2b89212e669d6bcc8d0e301201a065fd1'
actual_sha=$(shasum -a 256 "$placement_preview" | cut -d ' ' -f 1)
if [ "$actual_sha" != "$expected_sha" ]; then
  printf '%s\n' 'The placement recording differs from the credited preview.' >&2
  exit 1
fi

cut() {
  ffmpeg -hide_banner -loglevel error -y -i "$1" \
    -af "aresample=48000,atrim=start=$2:duration=$3,asetpts=PTS-STARTPTS,$4" \
    -ac 1 -c:a pcm_s16le "$target_dir/$5.wav"
}

# Three short pressure changes from one recorded leather movement.
leather="$source_dir/bag-leather-flex.wav"
band='highpass=f=115,lowpass=f=6200'
cut "$leather" 0.101 0.125 "$band,afade=t=in:d=0.004,afade=t=out:st=0.086:d=0.039,volume=-1.5dB" glove-grip
cut "$leather" 0.319 0.208 "$band,afade=t=in:d=0.003,afade=t=out:st=0.114:d=0.094,volume=-9dB" glove-load
cut "$leather" 0.509 0.241 "$band,afade=t=in:d=0.035,afade=t=out:st=0.155:d=0.086,apad=whole_dur=0.375" glove-carry

# A single close set-down with a naturally body-heavy transient.
cut "$placement_preview" 37.175 0.208 'highpass=f=70,lowpass=f=5800,afade=t=in:d=0.004,afade=t=out:st=0.128:d=0.080,volume=-12dB' metal-on-wood
