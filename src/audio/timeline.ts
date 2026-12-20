import type {SpatialSource} from './spatial';

export interface Recording {
  readonly id: string;
  readonly file: string;
  readonly seconds: number;
  readonly attack: number;
  readonly bakedFades?: boolean;
}

export interface SoundBank {
  readonly action: string;
  readonly material: string;
  readonly source?: string;
  readonly recordings: readonly Recording[];
}

export interface SoundContact {
  readonly id: string;
  readonly frame: number;
  readonly action: string;
  readonly material: string;
  readonly source?: string;
  readonly gain: number;
}

export type AudioRole = 'contact' | 'motion' | 'ambience' | 'music' | 'voice';

export interface GainKey {
  readonly frame: number;
  readonly gain: number;
}

export interface AudioCue {
  readonly spatial?: SpatialSource;
  readonly id: string;
  readonly file: string;
  readonly from: number;
  readonly durationInFrames: number;
  readonly gain: number;
  readonly perspectiveGain?: number;
  readonly gainEnvelope?: readonly GainKey[];
  readonly attackOffset?: number;
  readonly role?: AudioRole;
  readonly label?: string;
  readonly trimBefore?: number;
  readonly trimAfter?: number;
  readonly fadeIn?: number;
  readonly fadeOut?: number;
  readonly loop?: boolean;
}

export interface CueChoices {
  readonly emptyReason?: string;
  readonly label: string;
  readonly original: AudioCue;
  readonly options: readonly {label: string; detail: string; cue: AudioCue}[];
}

/** Optional scene trim for quiet recordings. Leave headroom for simultaneous cues. */
export function masterGain(db=0) {
  if (!Number.isFinite(db) || db < -60 || db > 24) throw new RangeError('Master trim must be −60 to +24 dB');
  return 10 ** (db / 20);
}

export interface AudioProgram {
  readonly masterDb?: number;
  readonly cues: readonly AudioCue[];
  readonly missingSounds?: readonly {readonly id: string; readonly label: string; readonly frame: number}[];
  readonly reference?: {readonly label: string; readonly cues: readonly AudioCue[]};
}

export function gainAtFrame(keys: readonly GainKey[] = [], frame: number) {
  const first = keys[0];
  if (!first || frame <= first.frame) return first?.gain ?? 1;
  for (let i = 1; i < keys.length; i++) {
    const before = keys[i - 1];
    const after = keys[i];
    if (frame <= after.frame) {
      const t = (frame - before.frame) / (after.frame - before.frame);
      return before.gain + (after.gain - before.gain) * t;
    }
  }
  return keys[keys.length - 1].gain;
}

/** Multiply the authored clip curve by a mixing curve keyed in composition frames. */
export function applyMixCurve(cue: AudioCue, keys: readonly GainKey[]): AudioCue {
  if (!keys.length) return cue;
  const first = keys[0];
  const last = keys[keys.length - 1];
  if ((first.frame >= cue.from + cue.durationInFrames && first.gain === 1) ||
      (last.frame < cue.from && last.gain === 1)) return cue;
  return {...cue, gainEnvelope: Array.from({length: cue.durationInFrames}, (_, frame) => ({
    frame,
    gain: gainAtFrame(cue.gainEnvelope, frame) * gainAtFrame(keys, cue.from + frame),
  }))};
}

/** Distance and reference use the same scene-authored units. */
export function distanceGain(distance: number, reference: number) {
  if (!Number.isFinite(distance) || distance < 0 || !Number.isFinite(reference) || reference <= 0) {
    throw new RangeError('Expected a non-negative distance and a positive reference distance');
  }
  return 1 / (1 + (distance / reference) ** 2);
}

function unitGain(value: number) {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Validate authored keys before playback. Key frames start at the cue's visible entry. */
export function defineAudioProgram(cues: readonly AudioCue[], reference?: AudioProgram['reference']): AudioProgram {
  for (const track of [cues, reference?.cues ?? []]) {
    const ids = new Set<string>();
    for (const cue of track) {
      const {id, from, durationInFrames, gain, perspectiveGain = 1, attackOffset = 0, gainEnvelope} = cue;
      if (ids.has(id) || !Number.isSafeInteger(from) || from < 0 ||
          !Number.isSafeInteger(durationInFrames) || durationInFrames < 1 ||
          !unitGain(gain) || !unitGain(perspectiveGain) ||
          !Number.isSafeInteger(attackOffset) || attackOffset < 0 || attackOffset >= durationInFrames) {
        throw new RangeError('Invalid or duplicate audio cue: ' + id);
      }
      ids.add(id);
      let previous = -1;
      for (const key of gainEnvelope ?? []) {
        if (!Number.isSafeInteger(key.frame) || key.frame <= previous ||
            key.frame >= durationInFrames || !unitGain(key.gain)) {
          throw new RangeError('Invalid gain envelope for cue: ' + id);
        }
        previous = key.frame;
      }
    }
  }
  return {cues, reference};
}

/** Validate before rounding. A late but valid attack may round to the exclusive end. */
export function recordingFrames(recording: Recording, fps: number): number {
  const frames = Math.ceil(recording.seconds * fps);
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(frames) || frames < 1 ||
      !Number.isFinite(recording.attack) || recording.attack < 0 || recording.attack >= recording.seconds) {
    throw new RangeError('Invalid recording duration or attack: ' + recording.id);
  }
  return frames;
}

export function clipAtContact(event: Pick<SoundContact, 'id' | 'frame' | 'gain'>, recording: Recording, fps: number): AudioCue {
  if (!Number.isSafeInteger(event.frame) || event.frame < 0 || !unitGain(event.gain))
    throw new RangeError('Invalid sound contact: ' + event.id);
  const sourceFrames = recordingFrames(recording, fps);
  const attack = recording.attack * fps;
  // At frame zero a round-up would physically cut off the transient.
  const offset = Math.min(sourceFrames - 1, event.frame === 0 ? Math.floor(attack) : Math.round(attack));
  const from = Math.max(0, event.frame - offset);
  const trimBefore = Math.max(0, offset - event.frame);
  const durationInFrames = sourceFrames - trimBefore;
  if (durationInFrames < 1) throw new RangeError('Recording has no audible frames after leading trim');
  return {id: event.id, file: recording.file, from, durationInFrames, gain: event.gain, trimBefore,
    attackOffset: event.frame - from,
    ...(recording.bakedFades ? {fadeOut: 0} : {})};
}

// Choose by the whole schedule, so visiting frames or reloading the Player cannot change a choice.
export function resolveContacts(events: readonly SoundContact[], banks: readonly SoundBank[], fps: number, seed: string) {
  if (!Number.isFinite(fps) || fps <= 0) throw new RangeError('Expected positive frame rate');
  const ids = new Set<string>();
  const last = new Map<SoundBank, string>();
  const played = new Map<SoundBank, Set<string>>();
  return [...events].sort((a, b) => a.frame - b.frame || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(event => {
    if (ids.has(event.id) || !Number.isSafeInteger(event.frame) || event.frame < 0 ||
        !Number.isFinite(event.gain) || event.gain < 0 || event.gain > 1) {
      throw new RangeError('Invalid or duplicate sound contact: ' + event.id);
    }
    ids.add(event.id);
    const matches = banks.filter(bank => bank.action === event.action && bank.material === event.material);
    const exact = matches.find(bank => bank.source === event.source);
    const bank = exact ?? matches.find(bank => bank.source === undefined);
    if (!bank?.recordings.length) return {event, cue: null, recording: null, warning: 'missing-bank' as const};
    const used = played.get(bank) ?? new Set<string>();
    const unplayed = bank.recordings.filter(recording => !used.has(recording.id));
    if (!unplayed.length) used.clear();
    const available = (unplayed.length ? unplayed : bank.recordings)
      .filter(recording => recording.id !== last.get(bank));
    const pool = available.length ? available : bank.recordings;
    let hash = 2166136261;
    for (const char of seed + '\u0000' + event.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    const recording = pool[(hash >>> 0) % pool.length];
    last.set(bank, recording.id);
    used.add(recording.id);
    played.set(bank, used);
    const warning = exact ? null : 'unspecified-source' as const;
    return {event, recording, cue: clipAtContact(event, recording, fps), warning};
  });
}
