import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {prop,takes} from '../small-hours';
import {dropEvents as e,peelDelay} from './motion';
import {raindropScene} from './scene';
import {raindropSettings as settings} from './settings';

const audioReview=compileSceneSound(settings,[
 {kind:'span',id:'music',label:'Curiosity',role:'music',from:0,to:120,recording:prop('curiosity'),gain:.69,fadeOut:4},
 {kind:'contact',id:'launch',label:'Прыжок',role:'motion',frame:e.launch,recording:prop('skip'),gain:.59},
 {kind:'contact',id:'stick',label:'Касание стекла',role:'contact',frame:e.stick,recording:prop('glass'),gain:.87},
 {kind:'span',id:'pull',label:'Натяжение',role:'motion',from:e.peel+peelDelay,to:e.snap,recording:prop('strain'),gain:.71,fadeOut:3},
 {kind:'contact',id:'snap',label:'Отрыв от стекла',role:'contact',frame:e.snap,recording:prop('pop'),gain:.91},
 {kind:'contact',id:'leaf',label:'Лист',role:'contact',frame:e.land,recording:prop('leaf'),gain:.84},
 {kind:'contact',id:'land',label:'Посадка',role:'contact',frame:e.land,recording:prop('dew'),gain:.55},
]);
const soundChoices=[
 takes(audioReview.cues,settings.fps,'stick','Стеклянный звон',[
  {label:'Густая капля',detail:'Низкая атака',recording:prop('skip')},
  {label:'Вода',detail:'Короткая нисходящая нота',recording:prop('dew')},
 ]),
 takes(audioReview.cues,settings.fps,'snap','Хлопок',[
  {label:'Жемчужина',detail:'Яркий верхний тон',recording:prop('pearl')},
  {label:'Роса',detail:'Мягкий шлепок',recording:prop('dew')},
 ]),
];
const Picture=createRemotionScene(raindropScene);
export const dropSound={audioReview,soundChoices,Component:()=> <><Picture/><AudioTrack {...audioReview} premountFor={5}/></>};
