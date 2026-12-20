import {createPixiStage,type SceneDefinition} from 'curio-motion/pixi';
import {createRemotionScene} from 'curio-motion/remotion';
import {northStarScene} from './examples/north-star/scene';
import {tideMarkScene} from './examples/tide-mark/scene';
import {tideMarkSound} from './examples/tide-mark/sound';
import {portTicketScene} from './examples/port-ticket/scene';

function film<P,D>(id:string,title:string,scene:SceneDefinition<P,D>,sound?:{Component:()=>React.JSX.Element}){
  return {id,title,settings:scene.settings,audio:!!sound,
    Component:sound?.Component??createRemotionScene(scene),
    stage:(host:HTMLElement)=>createPixiStage(host,scene)};
}
export const films=[
  film('NorthStar','Полярная звезда',northStarScene),
  film('TideMark','Прилив',tideMarkScene,tideMarkSound),
  film('PortTicket','До маяка',portTicketScene),
];
