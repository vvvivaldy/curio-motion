import {Html5Audio, Sequence, staticFile} from 'remotion';
import {createRemotionScene} from '../../remotion/create-scene';
import {distanceGain, type AudioRole} from '../../audio/timeline';
import {courierSoundCues, courierSoundAssets} from '../raccoon-courier/sound';
import {runPlans} from '../raccoon-courier/motion';
import {morningDeliveryScene} from './scene';
import {morningSegments} from './motion';
import {morningDeliverySettings} from './settings';

const Picture = createRemotionScene(morningDeliveryScene);
const {fps} = morningDeliverySettings;
export interface MorningSoundCue {
  id: string;
  asset: string;
  from: number;
  durationInFrames: number;
  gain: number;
  fadeOut?: number;
  targetSeconds: number;
  sourceDurationSeconds: number;
  action: string;
  attackFrame: number;
  role: AudioRole;
  sourceCueId?: string;
  offscreen?: boolean;
  station?: number;
}
const courierOffset = morningSegments.courier.from;
const existing: MorningSoundCue[] = courierSoundCues.map(c => ({...c,
  role: c.id === 'paper-lift-rustle' ? 'motion' : 'contact',
  attackFrame: courierOffset + ('frame' in c ? c.frame : c.from + Math.round(c.technicalActivityAnchorSeconds * fps)),
  id: `courier-${c.id}`, sourceCueId: c.id,
  from: courierOffset + c.from, targetSeconds: courierOffset / fps + c.targetSeconds}));

// Continue the actual exit contact plan beyond the old image-edge audio filter.
// Full recorded tails survive; distance attenuation changes gain, never run timing.
export const distantExitCues: MorningSoundCue[] = runPlans.exit.contacts
  .filter(c => c.time > runPlans.exit.start && c.station >= 1370)
  .map((contact, i) => {
    const recording = contact.side === 0 ? courierSoundAssets.shoe0 : courierSoundAssets.shoe1;
    const distance = contact.station - 1370;
    const from = courierOffset + Math.round((contact.time - recording.activityAnchorSeconds) * fps);
    return {id: `distant-exit-${i}`, asset: `audio/sfx/courier/${recording.id}.wav`,
      from, attackFrame:from + Math.round(recording.activityAnchorSeconds * fps),
      durationInFrames: Math.ceil(recording.durationSeconds * fps), sourceDurationSeconds: recording.durationSeconds,
      targetSeconds: courierOffset / fps + contact.time, gain: .5 * distanceGain(distance, 180), role: 'contact',
      offscreen: true, station: contact.station, action: 'Удаляющиеся шаги по деревянному полу за краем кадра'};
  });
const intro: MorningSoundCue = {id: 'intro-envelope', asset: 'audio/sfx/courier/paper-soft-brush.wav',
  from: 12, durationInFrames: Math.ceil(courierSoundAssets.settle.durationSeconds * fps),
  gain: .25, targetSeconds: .5 + courierSoundAssets.settle.activityAnchorSeconds, attackFrame:12, role: 'motion',
  sourceDurationSeconds: courierSoundAssets.settle.durationSeconds, action: 'Короткий бумажный фоли появления векторного конверта'};
export const morningSoundCues = [intro, ...existing, ...distantExitCues].sort((a, b) => a.from - b.from);

export function MorningDelivery() {
  return <><Picture/>{morningSoundCues.map(c => <Sequence key={c.id} from={c.from}
    durationInFrames={c.durationInFrames} layout="none">
    <Html5Audio src={staticFile(c.asset)} volume={c.gain}/>
  </Sequence>)}</>;
}
