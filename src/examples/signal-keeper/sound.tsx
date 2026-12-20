import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {samples} from '../chime-bench/score';
import {sharpScene,focusScene} from './lens';
import {signalKeeperScene} from './scene';
import {signals} from './reaction';


const audioReview=compileSceneSound(signalKeeperScene.settings,signals.map((frame,i)=>({
  kind:'contact',role:'contact',id:'lamp-'+i,label:'Signal '+(i+1),frame,
  recording:samples[[0,2,4][i]],gain:.65,
})));
function scored(Picture:ReturnType<typeof createRemotionScene>){
  return {audioReview,Component:()=> <><Picture/><AudioTrack {...audioReview}/></>};
}
export const keeperSound=scored(createRemotionScene(signalKeeperScene));
export const sharpSound=scored(createRemotionScene(sharpScene));
export const focusSound=scored(createRemotionScene(focusScene));
