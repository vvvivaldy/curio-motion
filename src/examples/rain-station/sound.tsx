import {compileSceneSound, type SceneSoundEvent} from '../../audio/scene-sound';
import {distanceGain, type Recording} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import {tween} from '../../core/time';
import {createRemotionScene} from '../../remotion/create-scene';
import mix from '../sound-mix-catalog.json';
import {dispatchBeats} from './dispatch';
import {gateBeats, rainStationMainFootfalls, rainStationPose} from './motion';
import {rainStationScene} from './scene';
import {rainStationSettings} from './settings';

const path = 'audio/sfx/rain-station/';
const rain: Recording = {id:'canopy-rain',file:path+'canopy-rain.wav',seconds:12,attack:0};
const train: Recording = {id:'train-departure',file:path+'train-departure.wav',seconds:6.375,attack:0};
const card: Recording = {id:'card-tap',file:path+'card-tap.wav',seconds:4/24,attack:1/24,bakedFades:true};
const concrete = ([1, 2, 3, 4] as const).map(index => mix.recorded[`audio/sfx/material-study/concrete-${index}.wav`]);
const {fps,durationInFrames} = rainStationSettings;
const firstFrameAt = (time: number) => Math.ceil(time*fps - 1e-8);
const cardFrame = firstFrameAt(gateBeats.tap);
const start = firstFrameAt(dispatchBeats.depart);

const ambience: SceneSoundEvent = {
  kind:'bed',id:'rain',label:'Дождь за навесом',recording:rain,gain:.71,fadeIn:3,fadeOut:0,
};
const shoeGain = .23;
const referenceDistance = 830;
const referenceGain = distanceGain(referenceDistance,referenceDistance);
type Contact = Extract<SceneSoundEvent, {kind:'contact'}>;
const footsteps = rainStationMainFootfalls.map(({time,foot}, index): Contact => {
  const frame = firstFrameAt(time);
  const {main,camera} = rainStationPose(frame/fps);
  const [x,y,z] = main.stance.feet[foot].point;
  const distance = Math.max(referenceDistance, Math.hypot(x-camera.x, y-camera.y, z-camera.z));
  const gain = shoeGain * distanceGain(distance,referenceDistance) / referenceGain;
  // Advance the variation between alternating pairs of feet.
  const recording = concrete[(index + Math.floor(index/4)) % concrete.length];
  return {kind:'contact',id:`passenger-step-${index+1}`,label:`Шаг пассажира ${index+1}`,
    role:'contact',frame,recording,gain};
});
const readerContact: SceneSoundEvent = {
  kind:'contact',id:'card-contact',label:'Карта касается считывателя',role:'contact',
  frame:cardFrame,recording:card,gain:.43,
};
const trainDeparture: SceneSoundEvent = {
  kind:'span',id:'train-departure',label:'Поезд трогается и набирает ход',role:'motion',
  from:start,to:durationInFrames,recording:train,gain:.46,fadeIn:4,fadeOut:8,
};

const natural = compileSceneSound(rainStationSettings, [ambience, ...footsteps, readerContact, trainDeparture]);
const focused = compileSceneSound(rainStationSettings, [
  ambience,
  ...footsteps.map(step => ({
    ...step,gain:step.gain * (1 - .28 * tween(step.frame,start+6,start+30)),
  })),
  {...readerContact,gain:.68},
  {...trainDeparture,gain:.80,gainEnvelope:[
    {frame:0,gain:.575},{frame:8,gain:.65},{frame:16,gain:.86},{frame:30,gain:1},
  ]},
]);

export const rainStationAudio = {
  ...focused,
  reference:{label:'A · естественный баланс',cues:natural.cues},
};

const Picture = createRemotionScene(rainStationScene);
export function RainStationSound() {
  return <><Picture/><AudioTrack {...rainStationAudio}/></>;
}
export function RainStationSoundFlat() {
  return <><Picture/><AudioTrack {...natural}/></>;
}
