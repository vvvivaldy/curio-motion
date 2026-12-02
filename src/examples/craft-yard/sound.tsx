import {compileSceneSound, type SceneSoundEvent} from '../../audio/scene-sound';
import {defineAudioProgram, distanceGain, type Recording} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import type {Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {createRemotionScene} from '../../remotion/create-scene';
import {
  craftYardFootContacts, craftYardPose, craftYardSawRuns, craftYardSpitTurns,
  placement, spitAt, spitAxis,
} from './motion';
import {craftYardScene} from './scene';
import {craftYardSettings} from './settings';

const path = 'audio/sfx/craft-yard/';
const {fps} = craftYardSettings;
const ceilFrame = (time: number) => Math.ceil(time * fps);
const bed: Recording = {id:'courtyard',file:'audio/sfx/yard-crane/yard-air.wav',seconds:11,attack:0};
const wood: Recording = {
  id:'billet-on-bench',file:'audio/sfx/yard-crane/pallet.wav',seconds:.2,attack:.041,bakedFades:true,
};

function scenePerspective(point: Vec3, frame: number) {
  const {camera} = craftYardPose(frame / fps);
  const distance = Math.hypot(point[0] - camera.x, point[1] - camera.y, point[2] - camera.z);
  const reference = 780;
  return distanceGain(Math.max(distance, reference), reference) / distanceGain(reference, reference);
}

function sawFocus(frame: number) {
  // Duck the competing saw around the last three footfalls and the second turn.
  const steps = tween(frame, 50, 55) * (1 - tween(frame, 78, 82));
  const spit = tween(frame, 133, 138) * (1 - tween(frame, 190, 195));
  return mix(1, .63, Math.max(steps, spit));
}

function motionEvents(useFocus: boolean): SceneSoundEvent[] {
  const saw: SceneSoundEvent[] = craftYardSawRuns.map(([start, end], index) => {
    const from = ceilFrame(start);
    const to = ceilFrame(end);
    const id = 'saw-' + (index + 1);
    const recording: Recording = {id,file:path+id+'.wav',seconds:(to-from)/fps,attack:0,bakedFades:true};
    const gainEnvelope = Array.from({length:to-from}, (_, frame) => {
      const absolute = from + frame;
      const pose = craftYardPose(absolute / fps);
      const perspective = scenePerspective(pose.saw.centre, absolute);
      return {frame,gain:perspective * (useFocus ? sawFocus(absolute) : 1)};
    });
    return {kind:'span',id,label:'Ручная пила, проход ' + (index + 1),role:'motion',
      from,to,recording,gain:.81,gainEnvelope,fadeOut:0};
  });
  const spit: SceneSoundEvent[] = craftYardSpitTurns.map(([start, end], index) => {
    const from = ceilFrame(start);
    const to = ceilFrame(end);
    const id = 'spit-' + (index + 1);
    const recording: Recording = {id,file:path+id+'.wav',seconds:(to-from)/fps,attack:0,bakedFades:true};
    const speeds = Array.from({length:to-from}, (_, frame) =>
      Math.abs(spitAt((from+frame+.5)/fps).angle - spitAt((from+frame-.5)/fps).angle));
    const peak = Math.max(...speeds);
    const gainEnvelope = speeds.map((speed, frame) => ({
      frame,gain:Math.sqrt(speed / peak) * scenePerspective(spitAxis, from+frame),
    }));
    return {kind:'span',id,label:'Рукоять вертела, поворот ' + (index + 1),role:'motion',
      from,to,recording,gain:index === 0 ? .50 : .57,gainEnvelope,fadeOut:0};
  });
  return [...saw, ...spit];
}

const stepGains = [.66, .72, .68, .75, .70, .62] as const;
const footsteps: SceneSoundEvent[] = craftYardFootContacts.map(({time,foot}, index) => {
  const frame = ceilFrame(time);
  const point = craftYardPose(frame / fps).helper.stance.feet[foot].point;
  const id = 'stone-step-' + (index + 1);
  const recording: Recording = {id,file:path+id+'.wav',seconds:.28,attack:.042,bakedFades:true};
  return {kind:'contact',id,frame,label:'Подошва на каменной плите, шаг ' + (index + 1),
    role:'contact',recording,gain:stepGains[index] * scenePerspective(point, frame)};
});

const billetFrame = ceilFrame(placement.contact);
const contacts: SceneSoundEvent[] = [
  ...footsteps,
  {kind:'contact',id:'billet-on-bench',label:'Заготовка садится на деревянный стол',role:'contact',
    frame:billetFrame,recording:wood,gain:.62 * scenePerspective(craftYardPose(billetFrame / fps).billet, billetFrame)},
];

function yardMix(useFocus: boolean) {
  return compileSceneSound(craftYardSettings, [
    {kind:'bed',id:'yard-air',label:'Тихий воздух двора',recording:bed,gain:.64,fadeIn:4,fadeOut:7},
    ...motionEvents(useFocus),
    ...contacts,
  ]);
}

const flat = yardMix(false);
const focus = yardMix(true);
export const craftYardAudio = defineAudioProgram(focus.cues, {label:'A · естественный баланс',cues:flat.cues});

const Picture = createRemotionScene(craftYardScene);
export function CraftYardSound() {
  return <><Picture/><AudioTrack {...craftYardAudio}/></>;
}
export function CraftYardSoundFlat() {
  return <><Picture/><AudioTrack {...flat}/></>;
}
