import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import library from '../sound-stage-catalog.json';
import {caseSounds} from '../case-transfer/recordings';
import {windowEvents as e} from './motion';
import {windowSideScene,windowTurnScene} from './scene';
import {windowTurnSettings as settings} from './settings';

const wind={id:'coastal-wind',file:'audio/sfx/window-gust/natural-wind.wav',seconds:5,attack:0};
const sound=compileSceneSound(settings,[
 {kind:'bed',id:'air',label:'Quiet room',recording:caseSounds.room,gain:.38,fadeOut:5},
 {kind:'contact',id:'grip',label:'Wood contact',frame:e.touch,role:'contact',recording:library.recordings['wood-2'],gain:.3},
 {kind:'span',id:'open',label:'Hinge',role:'motion',from:e.turn,to:e.stop,recording:library.recordings['hinge-open'],gain:.45,fadeOut:5},
 {kind:'span',id:'gust',label:'Sea breeze',role:'motion',from:e.turn,to:settings.durationInFrames,recording:wind,gain:.72,fadeIn:31,fadeOut:10},
 {kind:'contact',id:'stop',label:'The frame comes to rest',frame:e.stop,role:'contact',recording:library.recordings['wood-3'],gain:.22},
 {kind:'contact',id:'letgo',label:'Fingers slipping off',frame:e.release,role:'motion',recording:caseSounds.grip,gain:.41},
]);
// The same quiet field recordings are used in both camera positions.
const audioReview={...sound,masterDb:12};
export function sashSound(scene:typeof windowTurnScene){
 const Picture=createRemotionScene(scene);
 return {audioReview,Component:()=> <><Picture/><AudioTrack {...audioReview}/></>};
}
export const frontSound=sashSound(windowTurnScene);
export const sideSound=sashSound(windowSideScene);
