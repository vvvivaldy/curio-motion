import {compileSceneSound} from '../../audio/scene-sound';
import {defineAudioProgram, type Recording} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import mix from '../sound-mix-catalog.json';
import {windAt} from '../weather-motion';
import {windowGustScene, windowGusts, windowTwigLag} from './scene';
import {windowGustSettings} from './settings';

const path = 'audio/sfx/window-gust/';
const wind: Recording = {id:'window-wind',file:path+'wind.wav',seconds:5,attack:0};
const foliage: Recording = {id:'window-foliage',file:path+'foliage.wav',seconds:5,attack:0};
const naturalWind: Recording = {id:'natural-window-wind',file:path+'natural-wind.wav',seconds:5,attack:0};
const room = {kind:'bed',id:'window-room',label:'Тихий фон комнаты',recording:mix.designed.air,gain:.57} as const;
const {fps,durationInFrames} = windowGustSettings;
const from = Math.floor(windowGusts[0].start*fps);

function response(delay: number, exponent: number) {
  return Array.from({length:durationInFrames-from},(_,frame)=>({
    frame, gain:windAt(windowGusts,(from+frame)/fps,delay)**exponent,
  }));
}

const shapedMix = compileSceneSound(windowGustSettings, [
  room,
  {kind:'span',id:'window-wind',label:'Ветер за окном',role:'motion',from,to:durationInFrames,
    recording:wind,gain:.69,gainEnvelope:response(0,1),fadeOut:0},
  {kind:'span',id:'window-foliage',label:'Ветка и листья отзываются на порыв',role:'motion',from,to:durationInFrames,
    recording:foliage,gain:.64,gainEnvelope:response(windowTwigLag,.85),fadeOut:0},
]);

const recordedMix = compileSceneSound(windowGustSettings, [
  room,
  {kind:'span',id:'window-natural-wind',label:'Цельная запись ветра у окна',role:'motion',from:0,to:durationInFrames,
    recording:naturalWind,gain:.72,fadeIn:3,fadeOut:0},
]);
export const windowGustAudio = {
  ...defineAudioProgram(recordedMix.cues,{label:'A · предыдущий микс',cues:shapedMix.cues}),
  missingSounds:recordedMix.missingSounds,
};

const Picture = createRemotionScene(windowGustScene);
export function WindowGustSound() {
  return <><Picture/><AudioTrack {...windowGustAudio}/></>;
}
