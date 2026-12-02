#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
source_dir=assets/sfx/stone-yard
target_dir=public/audio/sfx/stone-yard

cut() {
  ffmpeg -hide_banner -loglevel error -y -i "$source_dir/$1" \
    -af "aresample=48000,atrim=start=$2:duration=$3,asetpts=PTS-STARTPTS,$4" \
    -ac 1 -c:a pcm_s16le "$target_dir/$5.wav"
}

# Separate hits from the same recording. Their main onsets sit at the head of
# the clip, 5–7 ms after the output frame boundary.
impact='highpass=f=65,equalizer=f=230:t=o:w=1.5:g=3,lowpass=f=6500,afade=t=in:d=0.003,afade=t=out:st=0.164:d=0.052'
cut hammer-on-stone-hq.mp3 4.770 0.216 "$impact,volume=-1.5dB" strike-1
cut hammer-on-stone-hq.mp3 2.930 0.216 "$impact,volume=1.5dB" strike-2

# Two distinct sections of the same gravel recording. The finer initial grains
# lead the denser cluster and the fade leaves the courtyard floor intact.
gravel='highpass=f=180,lowpass=f=7250,afade=t=in:d=0.009'
cut gravel-debris-hq.mp3 0.307 0.331 "$gravel,afade=t=out:st=0.259:d=0.072,volume=-6dB" chips-1
# Bring up the grains during the faster second landing and fade a late isolated tick.
cut gravel-debris-hq.mp3 1.108 0.331 "$gravel,afade=t=out:st=0.221:d=0.110,volume=1.5dB" chips-2

# The hammer-to-steel snap and the chisel driving into stone start together.
# Fade the metal before its longer stake ring, and keep the stone body underneath.
steel_strike() {
  ffmpeg -hide_banner -loglevel error -y \
    -i "$source_dir/stonemason-hq.mp3" -i "$source_dir/sledgehammer-spike-hq.mp3" \
    -filter_complex "[0:a]aresample=48000,atrim=start=$1:duration=0.216,asetpts=PTS-STARTPTS,highpass=f=105,lowpass=f=5900,afade=t=in:d=0.003,afade=t=out:st=0.084:d=0.080,volume=$3dB[body];[1:a]aresample=48000,atrim=start=$2:duration=0.216,asetpts=PTS-STARTPTS,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=1400,lowpass=f=9100,afade=t=in:d=0.003,afade=t=out:st=0.014:d=0.038,volume=$4dB[edge];[body][edge]amix=inputs=2:normalize=0" \
    -ac 1 -c:a pcm_s16le "$target_dir/$5.wav"
}

steel_strike 4.992 3.441 -19 -28 strike-steel-1
steel_strike 5.435 10.546 -17 -24.5 strike-steel-2
