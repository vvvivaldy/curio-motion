import {tween} from './time';
import {sampleDampedSpring,type SpringParameters,type SpringState} from './spring';

/** Scalar signals, sampled in seconds. A fixed history makes any seek independent. */
export type Signal=(seconds:number)=>number;

export function followThrough(t:number,driver:Signal,delay:number,carry:number){
  if(![t,delay,carry,t-2*delay].every(Number.isFinite)||delay<0||carry<0)
    throw new RangeError('Expected a finite sample time, nonnegative delay and carry');
  const delayed=driver(t-delay);
  const result=delayed+carry*(delayed-driver(t-2*delay));
  if(!Number.isFinite(result))throw new RangeError('Invalid follow-through signal');
  return result;
}

/** Hold the entry displacement up to the stop. Taper the last quarter to absolute rest.
 * Velocity is in units/s AT the stop. Splice this into the incoming path at start. */
export function settle(t:number,cue:SpringParameters & SpringState & {start:number;duration:number}){
  const {start,duration,dampingRatio}=cue;
  if(![t,start,duration,start+duration].every(Number.isFinite)||!(start+duration>start)||!(dampingRatio>0))
    throw new RangeError('Expected a finite damped interval');
  const elapsed=Math.max(0,Math.min(duration,t-start));
  const {offset}=sampleDampedSpring(elapsed,cue,cue);
  return t>=start+duration?0:offset*(1-tween(elapsed,duration*.75,duration));
}

/** Displacement at a point on a tethered edge, with a travelling gust.
 * along = 0 is always the anchor, 1 is the tip. travel is the delay at the tip. */
export function windResponse(t:number,along:number,gust:Signal,travel:number){
  if(![t,along,travel,t-travel].every(Number.isFinite)||along<0||along>1||travel<0)
    throw new RangeError('Expected a fraction along the edge and nonnegative travel time');
  if(along===0)return 0;
  const y=gust(t-travel*along)*along;
  if(!Number.isFinite(y))throw new RangeError('Invalid gust');
  return y;
}
