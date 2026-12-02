import {compileSceneSound, type SceneSoundEvent} from '../../audio/scene-sound';
import {resolveContacts, type Recording} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import bank from '../sound-stage-catalog.json';
import mix from '../sound-mix-catalog.json';
import {riverBeats, riverFootfalls} from './motion';
import {riverSamplingScene} from './scene';
import {riverSamplingSettings} from './settings';

const riverAudioPath = 'audio/sfx/river-sampling/';
const swash: Recording = {id:'river-backwash', file:riverAudioPath + 'backwash.wav', seconds:6, attack:0};
const shoreBed: Recording = {id:'river-shore-bed', file:riverAudioPath + 'shore-bed.wav', seconds:6, attack:0};
const seat: Recording = {id:'cylinder-seat', file:riverAudioPath + 'seat.wav', seconds:.16, attack:0, bakedFades:true};
const signal: Recording = {id:'receiver-signal', file:riverAudioPath + 'signal.wav', seconds:.125, attack:0, bakedFades:true};
const {fps, durationInFrames} = riverSamplingSettings;
const walk = riverFootfalls.map(({frame}, index) => ({
  id:'river-step-' + (index + 1), frame, action:'step', material:'tile', source:'startas-low-sneaker',
  gain:[.48,.53,.58,.61,.63,.61,.55][index] ?? .6,
}));
const cleaned = new Map(Object.entries(mix.recorded));
const tileSteps = Object.values(bank.recordings).filter(recording => recording.source === 'tile')
  .flatMap(recording => {
    const prepared = cleaned.get(recording.file);
    return prepared ? [prepared] : [];
  });
const steps = resolveContacts(walk, [{action:'step',material:'tile',source:'startas-low-sneaker',recordings:tileSteps}],
  fps, 'river-sampling');

export const riverAudio = compileSceneSound(riverSamplingSettings, [
  {kind:'span', id:'river-background', label:'Накат и отлив у берега', role:'ambience', from:0, to:durationInFrames,
    recording:swash, gain:.22, fadeIn:4, fadeOut:8},
  {kind:'bed', id:'river-shore-bed', label:'Тихий берег между волнами', recording:shoreBed, gain:.86},
  ...steps.map(({event, recording}, index): SceneSoundEvent => ({
    ...event, kind:'contact', label:'Шаг по плитке ' + (index + 1), role:'contact', recording,
  })),
  {kind:'contact', id:'cylinder-seated', label:'Цилиндр садится в гнездо', role:'contact', frame:riverBeats.contact,
    recording:seat, gain:.53},
  {kind:'contact', id:'receiver-ready', label:'Прибор подтверждает приём', role:'contact', frame:riverBeats.signal,
    recording:signal, gain:.43},
]);

const Picture = createRemotionScene(riverSamplingScene);
export function RiverSamplingSound() {
  return <><Picture/><AudioTrack {...riverAudio}/></>;
}
