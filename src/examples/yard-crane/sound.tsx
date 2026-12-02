import {compileSceneSound, type SceneSoundEvent} from '../../audio/scene-sound';
import {defineAudioProgram, distanceGain, type Recording} from '../../audio/timeline';
import type {Vec3} from '../../core/spatial';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {craneBeats, cranePose} from './motion';
import {yardCraneScene} from './scene';
import {yardCraneSettings} from './settings';

const path = 'audio/sfx/yard-crane/';
const yard: Recording = {id:'yard-air',file:path+'yard-air.wav',seconds:11,attack:0};
const emptyHoist: Recording = {id:'hoist-empty',file:path+'hoist-empty.wav',seconds:1.5,attack:0};
const loadedHoist: Recording = {id:'hoist-loaded',file:path+'hoist-loaded.wav',seconds:1.5,attack:0};
const trolley: Recording = {id:'trolley',file:path+'trolley.wav',seconds:3.5,attack:0};
const pallet: Recording = {id:'pallet',file:path+'pallet.wav',seconds:.2,attack:.041,bakedFades:true};
const hook: Recording = {id:'hook-tap',file:'audio/sfx/river-sampling/seat.wav',seconds:.16,attack:0,bakedFades:true};
const {fps} = yardCraneSettings;

const cable = (pose: ReturnType<typeof cranePose>) => pose.ropeLength;
const carriage = (pose: ReturnType<typeof cranePose>) => pose.travel;

function motor(id: string, label: string, from: number, to: number, recording: Recording,
  gain: number, position: typeof cable): SceneSoundEvent {
  const speed = Array.from({length:to - from}, (_, index) => {
    const frame = from + index;
    return Math.abs(position(cranePose((frame + .5) / fps)) - position(cranePose((frame - .5) / fps)));
  });
  const peak = Math.max(...speed);
  // A soft-root curve retains the low-speed texture while not extending it through a hold.
  const gainEnvelope = speed.map((value, frame) => ({frame, gain:Math.sqrt(value / peak)}));
  return {kind:'span',id,label,role:'motion',from,to,recording,gain,gainEnvelope,fadeIn:3,fadeOut:4};
}

const beats = craneBeats;
const flatAudio = compileSceneSound(yardCraneSettings, [
  {kind:'bed',id:'crane-yard',label:'Тихий фон стройплощадки',recording:yard,gain:.81},
  motor('hook-lower','Пустой крюк опускается',beats.hookApproach,beats.pickup,emptyHoist,.43,cable),
  {kind:'contact',id:'hook-engage',label:'Крюк берёт проушину',role:'contact',frame:beats.pickup,recording:hook,gain:.27},
  motor('cargo-lift','Лебёдка поднимает груз',beats.lift,beats.raised,loadedHoist,.60,cable),
  motor('loaded-travel','Поворот стрелы и ход тележки',beats.travel,beats.arrive,trolley,.54,carriage),
  motor('cargo-lower','Лебёдка опускает груз',beats.lower,beats.planted,loadedHoist,.51,cable),
  {kind:'contact',id:'pallet-set-down',label:'Груз садится на поддон',role:'contact',frame:beats.planted,recording:pallet,gain:.66},
  motor('hook-return','Освободившийся крюк поднимается',beats.release,beats.parked,emptyHoist,.38,cable),
  {kind:'contact',id:'hook-release',label:'Крюк освобождает проушину',role:'contact',frame:beats.release+1,recording:hook,gain:.16},
  motor('trolley-backoff','Тележка отходит назад',beats.cartBackoff,beats.parked,trolley,.19,carriage),
]);

function listenerDistance([x,y,z]: Vec3, camera: ReturnType<typeof cranePose>['camera']) {
  return Math.hypot(x-camera.x, y-camera.y, z-camera.z);
}

const firstTravelPose = cranePose(beats.travel/fps);
const referenceDistance = listenerDistance(firstTravelPose.ropeStart, firstTravelPose.camera);
const referenceGain = distanceGain(referenceDistance, referenceDistance);
function perspectiveAt(point: Vec3, camera: ReturnType<typeof cranePose>['camera']) {
  const distance = Math.max(referenceDistance, listenerDistance(point,camera));
  return distanceGain(distance,referenceDistance)/referenceGain;
}

const contactSources: Record<string,(pose: ReturnType<typeof cranePose>)=>Vec3> = {
  'hook-engage':pose=>pose.hook,
  'pallet-set-down':pose=>pose.cargo.origin,
  'hook-release':pose=>pose.hook,
};
const perspectiveCues = flatAudio.cues.map(cue => {
  if (cue.role === 'motion' && cue.gainEnvelope) {
    const gainEnvelope = cue.gainEnvelope.map(({frame,gain}) => {
      const pose = cranePose((cue.from+frame)/fps);
      return {frame,gain:gain*perspectiveAt(pose.ropeStart,pose.camera)};
    });
    return {...cue,gainEnvelope};
  }
  const contactSource = contactSources[cue.id];
  if (contactSource) {
    const pose = cranePose((cue.from+(cue.attackOffset ?? 0))/fps);
    return {...cue,perspectiveGain:perspectiveAt(contactSource(pose),pose.camera)};
  }
  return cue;
});
export const craneAudio = {
  ...defineAudioProgram(perspectiveCues,{label:'A · без ослабления по расстоянию',cues:flatAudio.cues}),
  missingSounds:flatAudio.missingSounds,
};

const Picture = createRemotionScene(yardCraneScene);
export function YardCraneSound() {
  return <><Picture/><AudioTrack {...craneAudio}/></>;
}
