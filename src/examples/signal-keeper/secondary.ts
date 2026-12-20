import {followThrough,settle,windResponse} from '../../core/secondary';
import {sampleSpringImpulse} from '../../core/spring';
import {placeOnPivot,type Point2} from '../../core/spatial';
import {tween} from '../../core/time';

// One held inhale, a transfer to the right boot, a short recoil. These timings
// belong to this character. No clock keeps the clothes or case moving at rest.
const breathe=(t:number)=>tween(t,.02,.48)-tween(t,.88,1.72);
const anticipate=(t:number)=>tween(t,.43,.57)-tween(t,.57,.78);
const shiftWeight=(t:number)=>tween(t,.83,1.24)-tween(t,1.84,2.43);
const recoil=(t:number)=>sampleSpringImpulse(t,{
  start:.69,velocity:-255,duration:.84,fade:.24,frequencyHz:2.6,dampingRatio:.48,
}).offset;
const gust=(t:number)=>-48*(tween(t,.57,.96)-tween(t,1.1,1.79))
  +18*(tween(t,1.17,1.43)-tween(t,1.43,1.98));
const heave=(t:number)=>tween(t,.8,1.15)-tween(t,1.37,1.74);
export const caseFoot:Point2=[-91,210];
export const caseRest:Point2=[736,409];

export function pierResponse(t:number,index:number){
  const strength=[.68,.43,1.14][index];
  const shift=strength*(12*shiftWeight(t)-6*anticipate(t)+recoil(t));
  const chest=-5*breathe(t)+strength*3*anticipate(t);
  // The cap follows the recoil and settles independently of the heavier case.
  const nudge=followThrough(t,recoil,.055,.42);
  const brim=strength*(.005*nudge+settle(t,{start:.79,duration:.83,offset:0,
    velocity:.85,dampingRatio:.46,frequencyHz:2.1}));
  const swing=followThrough(t,heave,.072,.4);
  const stop=settle(t,{start:1.75,duration:.76,offset:0,velocity:.52,
    frequencyHz:3.1,dampingRatio:.32});
  const angle=-strength*Math.max(0,.083*swing+stop);
  const {origin:grip,contact}=placeOnPivot(caseRest,[0,0],caseFoot,angle);
  const cloth=(d:number)=>strength*windResponse(t,d,gust,.4);
  const pennants=[0,1,2,3].map(i=>strength*.24*windResponse(t+.04*i,1,gust,.12));
  return {chest,shift,brim,angle,grip,contact,
    cloth:[cloth(0),cloth(.36),cloth(.78),cloth(1)] as const,pennants};
}
