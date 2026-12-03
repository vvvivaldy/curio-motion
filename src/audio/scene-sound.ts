import {clipAtContact, defineAudioProgram, type AudioCue, type AudioProgram, type AudioRole, type Recording} from './timeline';

interface SceneSoundAction {
  readonly spatial?: AudioCue['spatial'];
  readonly id: string;
  readonly label: string;
  readonly role: AudioRole;
  readonly recording?: Recording | null;
  readonly gain: number;
  readonly gainEnvelope?: AudioCue['gainEnvelope'];
}

interface SoundEdges {
  readonly fadeIn?: number;
  readonly fadeOut?: number;
  readonly loop?: boolean;
}

export type SceneSoundEvent =
  (SceneSoundAction & {readonly kind: 'contact'; readonly frame: number}) |
  (SceneSoundAction & SoundEdges & {readonly kind: 'span'; readonly from: number; readonly to: number}) |
  (Omit<SceneSoundAction, 'role'> & SoundEdges & {readonly kind: 'bed'});

interface SceneSoundSettings {
  readonly fps: number;
  readonly durationInFrames: number;
}

/** Contacts mark attacks, spans use [from, to), and beds carry ambience through the scene. */
export function compileSceneSound({fps, durationInFrames}: SceneSoundSettings,
  events: readonly SceneSoundEvent[]): AudioProgram {
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isSafeInteger(durationInFrames) || durationInFrames < 1) {
    throw new RangeError('Invalid scene sound settings');
  }
  const ids = new Set<string>();
  const cues: AudioCue[] = [];
  const missingSounds: NonNullable<AudioProgram['missingSounds']>[number][] = [];
  for (const sound of events) {
    const event = sound.kind === 'bed' ? {
      ...sound, kind: 'span' as const, role: 'ambience' as const, from: 0, to: durationInFrames,
      fadeIn: sound.fadeIn ?? Math.min(durationInFrames - 1, Math.round(fps / 8)),
      fadeOut: sound.fadeOut ?? 0,
    } : sound;
    const {id, label, recording, role, gain, gainEnvelope, spatial} = event;
    const frame = event.kind === 'contact' ? event.frame : event.from;
    const end = event.kind === 'contact' ? frame + 1 : event.to;
    if (!id.trim() || !label.trim() || ids.has(id) || !Number.isSafeInteger(frame) || frame < 0 ||
        !Number.isSafeInteger(end) || end <= frame || end > durationInFrames ||
        !Number.isFinite(gain) || gain < 0 || gain > 1) {
      throw new RangeError('Invalid or duplicate scene sound event: ' + id);
    }
    ids.add(id);
    if (!recording) {
      missingSounds.push({id, label, frame});
      continue;
    }
    const sourceFrames = Math.ceil(recording.seconds * fps);
    if (!recording.file.trim() || !Number.isSafeInteger(sourceFrames) || sourceFrames < 1 ||
        !Number.isFinite(recording.attack) || recording.attack < 0 || recording.attack >= recording.seconds) {
      throw new RangeError('Invalid recording for scene sound event: ' + id);
    }
    if (event.kind === 'contact') {
      const cue = clipAtContact(event, recording, fps);
      cues.push({...cue, label, role, ...(spatial && {spatial}), ...(gainEnvelope && {gainEnvelope})});
      continue;
    }
    const length = end - frame;
    const {fadeIn, fadeOut, loop} = event;
    if ((!loop && length > sourceFrames) ||
        [fadeIn, fadeOut].some(fade => fade !== undefined &&
          (!Number.isSafeInteger(fade) || fade < 0 || fade >= length))) {
      throw new RangeError('Recording or fades do not fit scene sound span: ' + id);
    }
    cues.push({id, file: recording.file, label, role, gain, from: frame, durationInFrames: length,
      fadeIn, fadeOut, loop, ...(spatial && {spatial}), ...(gainEnvelope && {gainEnvelope})});
  }
  const program = defineAudioProgram(cues);
  return missingSounds.length ? {...program, missingSounds} : program;
}
