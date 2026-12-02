import {compileSceneSound} from '../../audio/scene-sound';
import {applyMixCurve, defineAudioProgram, type GainKey} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {yardCraneScene} from '../yard-crane/scene';
import {craneBeats} from '../yard-crane/motion';
import {craneAudio} from '../yard-crane/sound';

const settings = yardCraneScene.settings;
const voiceFrom = craneBeats.planted - 22;
const voiceTo = voiceFrom + 46;
const path = 'audio/sfx/voice-mix/';

const additions = compileSceneSound(settings, [
  {kind: 'span', id: 'yard-score', label: 'Музыкальная подложка', role: 'music',
    from: 0, to: settings.durationInFrames, gain: .16, fadeIn: 4, fadeOut: 0,
    recording: {id: 'yard-score', file: path + 'yard-score.wav', seconds: 11, attack: 0}},
  {kind: 'span', id: 'voice-warning', label: 'Реплика за кадром', role: 'voice',
    from: voiceFrom, to: voiceTo, gain: .58, fadeIn: 0, fadeOut: 0,
    recording: {id: 'look-out', file: path + 'look-out.wav', seconds: 46 / settings.fps, attack: 0}},
]);

function aroundVoice(gain: number): GainKey[] {
  return [
    {frame: voiceFrom - 5, gain: 1}, {frame: voiceFrom + 1, gain},
    {frame: voiceTo - 4, gain}, {frame: voiceTo + 8, gain: 1},
  ];
}

const flat = [...craneAudio.cues, ...additions.cues];
const focused = flat.map(cue => {
  if (cue.role === 'music') return applyMixCurve(cue, aroundVoice(.42));
  if (cue.id === 'cargo-lower' || cue.id === 'hook-return') return applyMixCurve(cue, aroundVoice(.56));
  return cue;
});

export const voiceMixAudio = defineAudioProgram(focused, {label: 'A · постоянный баланс', cues: flat});
const Picture = createRemotionScene(yardCraneScene);

export function VoiceMixSound() {
  return <><Picture/><AudioTrack {...voiceMixAudio}/></>;
}

export function VoiceMixSoundFlat() {
  return <><Picture/><AudioTrack cues={voiceMixAudio.reference!.cues}/></>;
}
