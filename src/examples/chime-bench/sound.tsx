import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {chimeBenchScene} from './scene';
import {samples, strikes} from './score';

const Picture = createRemotionScene(chimeBenchScene);
const audioReview = compileSceneSound(chimeBenchScene.settings, strikes.map((frame,i)=>{
  const recording=samples[i];
  const note={id:recording.id, label:'Chime '+(i+1), recording, gain:.78, role:'contact' as const};
  return i===3 ? {...note,kind:'span',from:frame,to:frame+6,fadeOut:3} : {...note,kind:'contact',frame};
}));
export const chimeSound={audioReview,Component:()=> <><Picture/><AudioTrack {...audioReview}/></>};
