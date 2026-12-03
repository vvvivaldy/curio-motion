import type {AudioCue} from './timeline';

/** Horizontal position relative to the chosen listener, -1 left, +1 right. Time is a composition frame. */
export interface SpatialSource {
  readonly space: 'screen' | 'room';
  readonly panAtFrame: (frame: number) => number;
}

export interface SpatialPlan {
  readonly file: string;
  readonly fps: number;
  readonly pan: readonly number[];
  readonly trimBefore?: number;
  readonly trimAfter?: number;
  readonly loop?: boolean;
}

export function spatialPlan(cue: AudioCue, fps: number): SpatialPlan | undefined {
  const source = cue.spatial;
  if (!source) return;
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(cue.durationInFrames) || cue.durationInFrames < 1)
    throw new RangeError('Expected positive frame rate and duration for spatial cue ' + cue.id);
  const pan = Array.from({length:cue.durationInFrames}, (_, i) => {
    const value = source.panAtFrame(cue.from + i);
    if (!Number.isFinite(value)) throw new RangeError('Invalid spatial position for ' + cue.id + ' at frame ' + (cue.from + i));
    return Math.max(-1, Math.min(1, value));
  });
  return {file:cue.file, fps, pan, trimBefore:cue.trimBefore, trimAfter:cue.trimAfter, loop:cue.loop};
}

function readMonoWave(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const id = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (bytes.length < 44 || id(0) !== 'RIFF' || id(8) !== 'WAVE') throw Error('Spatial audio needs a mono PCM16 WAV');
  const end = view.getUint32(4, true) + 8;
  if (end > bytes.length) throw Error('Truncated WAV');
  let sampleRate = 0, offset = 0, count = 0;
  for (let p = 12; p + 8 <= end;) {
    const size = view.getUint32(p + 4, true), data = p + 8;
    if (size > end - data) throw Error('Truncated WAV chunk');
    if (id(p) === 'fmt ') {
      if (size < 16 || view.getUint16(data,true) !== 1 || view.getUint16(data+2,true) !== 1 ||
          view.getUint16(data+12,true) !== 2 || view.getUint16(data+14,true) !== 16)
        throw Error('Spatial audio needs a mono PCM16 WAV');
      sampleRate = view.getUint32(data+4,true);
    } else if (id(p) === 'data') {
      if (size % 2) throw Error('Incomplete PCM sample');
      offset = data; count = size / 2;
    }
    p = data + size + size % 2;
  }
  if (!sampleRate || !count) throw Error('Missing PCM data or sample rate');
  return {view, sampleRate, offset, count};
}

/** Bake position and source range. AudioTrack still owns gain, solo and fades. */
export function renderSpatialWave(bytes: Uint8Array, plan: SpatialPlan): Uint8Array<ArrayBuffer> {
  const {view, sampleRate, offset, count} = readMonoWave(bytes);
  const {fps, pan, trimBefore = 0, trimAfter, loop} = plan;
  if (!Number.isFinite(fps) || fps <= 0 || !pan.length || pan.some(v => !Number.isFinite(v) || Math.abs(v) > 1) ||
      !Number.isSafeInteger(trimBefore) || trimBefore < 0 ||
      (trimAfter !== undefined && (!Number.isSafeInteger(trimAfter) || trimAfter <= trimBefore)))
    throw new RangeError('Invalid spatial WAV timeline');
  const sampleAt = (frame: number) => Math.round(frame * sampleRate / fps);
  const start = sampleAt(trimBefore);
  const end = trimAfter === undefined ? count : Math.min(count, sampleAt(trimAfter));
  if (start >= end) throw new RangeError('Spatial cue starts beyond the source: ' + plan.file);
  const samples = sampleAt(pan.length);
  if (!Number.isSafeInteger(samples) || samples < 1 || samples * 4 > 0xffffffff - 36)
    throw new RangeError('Spatial cue exceeds PCM WAV duration');
  const result = new Uint8Array(44 + samples * 4);
  const out = new DataView(result.buffer);
  const label = (at: number, s: string) => result.set(new TextEncoder().encode(s), at);
  label(0,'RIFF'); out.setUint32(4, result.length-8, true); label(8,'WAVE'); label(12,'fmt ');
  out.setUint32(16,16,true); out.setUint16(20,1,true); out.setUint16(22,2,true);
  out.setUint32(24,sampleRate,true); out.setUint32(28,sampleRate*4,true);
  out.setUint16(32,4,true); out.setUint16(34,16,true); label(36,'data'); out.setUint32(40,samples*4,true);
  const length = end - start;
  const period = trimAfter === undefined ? length : sampleAt(trimAfter) - start;
  for (let f = 0; f < pan.length; f++) {
    const first = sampleAt(f), last = sampleAt(f + 1);
    const previous = (1 + pan[Math.max(0, f - 1)]) * Math.PI / 4;
    const target = (1 + pan[f]) * Math.PI / 4;
    const left = Math.cos(target), right = Math.sin(target);
    // A cut takes effect on its own frame. Slew the gains briefly to avoid a waveform discontinuity.
    const transition = Math.min(last-first, Math.max(1, Math.round(sampleRate * .005)));
    for (let i = first; i < last; i++) {
      const local = loop ? i % period : i;
      if (local >= length) {
        if (!loop) break;
        continue;
      }
      const mono = view.getInt16(offset + 2 * (start + local), true);
      const moving = i-first < transition && previous !== target;
      const angle = previous + (target-previous) * ((i-first+1) / transition);
      out.setInt16(44 + 4*i, Math.round(mono * (moving ? Math.cos(angle) : left)), true);
      out.setInt16(46 + 4*i, Math.round(mono * (moving ? Math.sin(angle) : right)), true);
    }
  }
  return result;
}
