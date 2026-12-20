import {compileSceneSound} from '../../audio/scene-sound';
import {findFoleyRecordings} from '../../audio/foley';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import library from '../sound-mix-catalog.json';
import {prop,takes} from '../small-hours';
import {pageEvents,pageMarkers,pageMotion,handoverDelay} from './motion';
import {lastPageScene} from './scene';
import {lastPageSettings as settings} from './settings';

const find=(action:string,material:string)=>findFoleyRecordings({action,material,strict:true})[0];
const fly=find('fly','wings');
const cloth=find('rustle','cloth');
const wood=find('tap','wood');
const pickup=library.designed['atlas-pickup'],closed=library.designed['atlas-to-table'];

export function pageMix(delay=handoverDelay){
 const e=pageEvents(delay),pose=pageMotion(delay);
 // A quiet bed survives the cuts. The insect flies in the room so a punch-in
 // to the sleeve does not jerk the direction of the sound.
 return compileSceneSound(settings,[
  {kind:'bed',id:'air',label:'Night room',recording:library.designed.air,gain:.39,loop:true,fadeOut:16},
  {kind:'span',id:'score',label:'Last Light',role:'music',from:0,to:settings.durationInFrames,recording:prop('last-light'),gain:.8,fadeOut:8},
  {kind:'contact',id:'touch',label:'Sleeve on leather',role:'contact',frame:e.touch,recording:cloth,gain:.37},
  {kind:'contact',id:'lift',label:'Lift the board',role:'motion',frame:e.lift,recording:pickup,gain:.76},
  {kind:'contact',id:'pass',label:'Handover',role:'contact',frame:pageMarkers(delay).frames.tap,recording:wood,gain:.46},
  {kind:'contact',id:'release',label:'First hand clears',role:'motion',frame:e.release,recording:cloth,gain:.32},
  {kind:'contact',id:'drop',label:'Falling cover',role:'motion',frame:e.fall,recording:prop('rush'),gain:.73},
  {kind:'contact',id:'warn',label:'First light',role:'motion',frame:e.glow,recording:prop('spark'),gain:.72},
  {kind:'contact',id:'brake',label:'Brake',role:'motion',frame:e.brake,recording:pickup,gain:.51},
  {kind:'contact',id:'reopen',label:'The gap opens',role:'motion',frame:e.raise,recording:prop('leaf'),gain:.42},
  {kind:'contact',id:'takeoff',label:'Through the gap',role:'motion',frame:e.launch,recording:prop('pearl'),gain:.37},
  {kind:'span',id:'wings',label:'Firefly',role:'motion',from:e.launch+3,to:e.land-7,recording:fly,gain:.22,
   fadeIn:5,fadeOut:6,spatial:{space:'room',panAtFrame:frame=>pose(frame/settings.fps).fly[0]/640-1},
   gainEnvelope:[{frame:0,gain:.66},{frame:28,gain:.4},{frame:63,gain:.84},{frame:82,gain:.54}]},
  {kind:'contact',id:'land',label:'Embroidery',role:'contact',frame:e.land,recording:cloth,gain:.53},
  {kind:'contact',id:'gentle',label:'The board settles',role:'motion',frame:e.lower+10,recording:prop('leaf'),gain:.43},
  {kind:'contact',id:'seat',label:'Close the atlas',role:'contact',frame:e.seat,recording:closed,gain:.64},
  {kind:'contact',id:'off',label:'Fingertips leave',role:'motion',frame:e.off,recording:cloth,gain:.28},
 ]);
}
const audioReview=pageMix();
const soundChoices=[
 takes(audioReview.cues,settings.fps,'pass','Wood',[
  {label:'Board',detail:'A closer, harder attack',recording:pickup,gain:.48},
  {label:'Cloth',detail:'Let the sleeve do the work',recording:cloth,gain:.64},
 ]),
 takes(audioReview.cues,settings.fps,'seat','Book',[
  {label:'Oak',detail:'A longer wooden resonance',recording:prop('oak'),gain:.54},
  {label:'Felt',detail:'A quiet fabric landing',recording:cloth,gain:.8},
 ]),
];
const Picture=createRemotionScene(lastPageScene);
export const lastPageSound={audioReview,soundChoices,Component:()=> <><Picture/><AudioTrack {...audioReview} premountFor={8}/></>};
