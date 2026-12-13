import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {caseSounds} from './recordings';
import {createRemotionScene} from '../../remotion/create-scene';
import {caseTransferPose, caseTransferScene} from './scene';
import {caseTransferSettings} from './settings';

const {grip,load,carry,placement,room}=caseSounds;
const {fps,durationInFrames} = caseTransferSettings;
const poses = Array.from({length:durationInFrames},(_,frame) => caseTransferPose(frame/fps));
const initial = poses[0].object;
const settled = poses[durationInFrames-1].object;
const closedGrip = poses.findIndex(pose => pose.grip === 1);
// Start the small noises when the animated travel becomes visible, after its slow easing begins.
const takesWeight = poses.findIndex(pose => initial[1]-pose.object[1] > 1);
const travels = poses.findIndex(pose => pose.object[0]-initial[0] > 2);
const landed = poses.findIndex(pose => pose.object[0] === settled[0] && pose.object[1] === settled[1]);

export const caseTransferAudio = compileSceneSound(caseTransferSettings, [
  {kind:'bed',id:'transfer-room',label:'Тихий воздух мастерской',recording:room,gain:.62,fadeOut:3},
  {kind:'contact',id:'case-grip-close',label:'Перчатка обхватывает ручку',role:'contact',
    frame:closedGrip,recording:grip,gain:.65},
  {kind:'contact',id:'case-takes-weight',label:'Перчатка принимает вес на подъёме',role:'motion',
    frame:takesWeight,recording:load,gain:.64},
  {kind:'span',id:'case-carry-adjust',label:'Небольшой сдвиг перчатки при переносе',role:'motion',
    from:travels,to:travels+9,recording:carry,gain:.50},
  {kind:'contact',id:'case-wood-seat',label:'Металлический футляр садится на деревянную опору',role:'contact',
    frame:landed,recording:placement,gain:.78},
]);

const Picture = createRemotionScene(caseTransferScene);
export function CaseTransferSound() {
  return <><Picture/><AudioTrack {...caseTransferAudio}/></>;
}
