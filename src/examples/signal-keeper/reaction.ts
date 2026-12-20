import {pierResponse} from './secondary';
import {createLook,eyelidOpen,type LookCue} from '../../core/attention';
import {tween} from '../../core/time';
import {createTrajectory} from '../../core/trajectory';
import type {Point2} from '../../core/spatial';

/** Personal acting choices stay here. The same ordering also works in profile. */
export const takes=['curious','cautious','startled'] as const;
export type Take=typeof takes[number];
export const signals=[12,84,156] as const;
const tuning={
  curious:{duration:.54,eyeLead:.04,headDelay:.09,bodyDelay:.22,prepare:.1,settle:.43},
  cautious:{duration:.85,eyeLead:.13,headDelay:.23,bodyDelay:.42,prepare:.24,settle:0},
  startled:{duration:.32,eyeLead:.015,headDelay:.12,bodyDelay:.26,prepare:.13,settle:.9},
};
export function keeperLook(take:Take,origin:Point2,target:LookCue['target']){
  const cautious=take==='cautious';
  return createLook({...tuning[take],origin,target,distance:395,start:.63,
    release:{at:1.97,duration:.5},
    limits:{eyes:[.61,.32],head:[cautious?.31:.58,.24],body:[cautious?.115:.24,.09]}});
}
const flashTarget=createTrajectory([
  {time:.24,position:[1008,245]},{time:.9,position:[1008,181]},{time:1.64,position:[1008,223]},
]);
const aim=takes.map(take=>keeperLook(take,[486,268],time=>flashTarget.sample(time).position));
export function keeperReaction(time:number){
  const index=Math.max(0,Math.min(2,Math.floor(time/3)));
  const t=time-3*index,take=takes[index],look=aim[index](t);
  const startled=take==='startled',cautious=take==='cautious';
  const s=(a:number,b:number)=>tween(t,a,b);
  const flash=s(.47,.57)-s(1.44,1.86);
  const blink=eyelidOpen(t,{start:startled?.65:cautious?.85:2.03,close:.066,hold:cautious?.1:.03,open:.115});
  const interest=s(.52,.84)-s(1.9,2.47);
  const shock=startled?s(.66,.89)-s(1.08,1.75):0;
  const focus=cautious?s(.76,1.24)-s(1.8,2.28):0;
  const open=blink*(.88+.12*interest-.32*focus);
  const tilt=look.head[1]+look.head[0]*(cautious?.32:-.16)-.075*shock;
  const movement=pierResponse(t,index);
  const lean=69*look.body[0]-13*shock+movement.shift;
  const lift=-7*interest-16*shock+8*focus+movement.chest;
  const head:Point2=[477+lean+24*look.head[0],260+lift+23*look.head[1]];
  const collar:Point2=[477+lean,385+lift*.58];
  return {time,t,take,index,movement,look,blink,open,flash,shock,focus,tilt,lean,lift,interest,head,collar,
    beam:flashTarget.sample(t).position[1],feet:[[419,619],[553,619]] as const};
}
export type KeeperPose=ReturnType<typeof keeperReaction>;
