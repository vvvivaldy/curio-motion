import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {heavyCase,lightCase} from './weight-scene';
import {transferEvents,hesitation,type Load} from './weight-motion';
import {caseSounds} from './recordings';
import {caseTransferSettings} from './settings';

export function transferSound(load:Load,delay=0){
 const e=transferEvents(load,delay),heavy=load==='heavy';
 return compileSceneSound(caseTransferSettings,[
  {kind:'bed',id:'air',label:'Workshop air',recording:caseSounds.room,gain:.48,fadeOut:4},
  {kind:'contact',id:'grip',label:'Fingers close',role:'contact',frame:e.grip,recording:caseSounds.grip,gain:.62},
  {kind:'contact',id:'load',label:'Take the load',role:'motion',frame:e.lift,recording:caseSounds.load,gain:heavy?.95:.39},
  {kind:'span',id:'transfer',label:'Leather under tension',role:'motion',from:e.pass,to:e.pass+9,
   recording:caseSounds.carry,gain:heavy?.78:.32},
  {kind:'contact',id:'seat',label:'Brass on wood',role:'contact',frame:e.seat,recording:caseSounds.placement,gain:heavy?.94:.43},
 ]);
}
function study(load:Load){
 const Picture=createRemotionScene(load==='heavy'?heavyCase:lightCase);
 // Same trim leaves the empty and loaded impacts at different levels.
 const audioReview={...transferSound(load,load==='heavy'?hesitation:0),masterDb:15};
 return {audioReview,Component:()=> <><Picture/><AudioTrack {...audioReview}/></>};
}
export const lightStudy=study('light');
export const heavyStudy=study('heavy');
