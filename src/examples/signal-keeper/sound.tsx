import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {samples} from '../chime-bench/score';
import {signalKeeperScene} from './scene';
import {signals} from './reaction';

const Picture=createRemotionScene(signalKeeperScene);
const audioReview=compileSceneSound(signalKeeperScene.settings,signals.map((frame,i)=>({
  kind:'contact',role:'contact',id:'lamp-'+i,label:'Signal '+(i+1),frame,
  recording:samples[[0,2,4][i]],gain:.65,
})));
export const keeperSound={audioReview,Component:()=> <><Picture/><AudioTrack {...audioReview}/></>};
