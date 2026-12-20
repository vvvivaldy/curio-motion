import type {Point2} from './spatial';
import {tween} from './time';
import {eyeShape} from './eye';
import {sampleDampedSpring} from './spring';

export interface Blink {
  readonly start:number;
  readonly close:number;
  readonly hold?:number;
  readonly open:number;
}

/** Seconds throughout. A closed hold can have zero length. */
export function eyelidOpen(time:number,{start,close,hold=0,open}:Blink){
  const shut=start+close,up=shut+hold,end=up+open;
  if(![time,start,shut,up,end].every(Number.isFinite)||!(start<shut&&shut<=up&&up<end))
    throw new RangeError('Expected a finite blink with positive closing and opening times');
  return 1-tween(time,start,shut)+tween(time,up,end);
}

export type AimPoint=Readonly<Point2>|((time:number)=>Readonly<Point2>);
export interface LookCue {
  readonly origin:AimPoint;
  readonly target:AimPoint;
  /** Positive distance from the eye to the target plane, same units as origin. */
  readonly distance:number;
  readonly start:number;
  readonly duration:number;
  readonly eyeLead?:number;
  readonly headDelay?:number;
  readonly bodyDelay?:number;
  readonly prepare?:number;
  readonly release?:{readonly at:number;readonly duration:number};
  /** Positive absolute yaw/pitch caps in radians. Positive y points down. */
  readonly limits:{readonly eyes:Readonly<Point2>;readonly head:Readonly<Point2>;readonly body:Readonly<Point2>};
  /** Fraction of a damped correction on approach. Zero gives an exact eased move. */
  readonly settle?:number;
}
const limit=(angle:number,cap:number)=>Math.max(-cap,Math.min(cap,angle));
const sample=(at:AimPoint,t:number)=>typeof at==='function'?at(t):at;

/** Sample target history directly, including on reverse seek. Head and body
 * are absolute orientations. Use neck only when parenting head to torso. */
export function createLook(cue:LookCue){
  const {origin,target,start,duration,distance,limits,release,eyeLead=0,headDelay=0,bodyDelay=headDelay,
    prepare=0,settle=0}=cue;
  const finish=start+duration;
  if(![start,duration,finish,distance,eyeLead,headDelay,bodyDelay,prepare,settle,start-eyeLead,start-prepare,
        finish+bodyDelay].every(Number.isFinite) || distance<=0 || !(start<finish) ||
      Math.min(eyeLead,headDelay,bodyDelay,prepare,settle)<0||bodyDelay<headDelay||settle>1 ||
      release&&(!Number.isFinite(release.at+release.duration)||release.at<finish||release.at+release.duration<=release.at) ||
      [limits.eyes,limits.head,limits.body].some(p=>p.length!==2||p.some(n=>!Number.isFinite(n)||n<=0||n>Math.PI/2)))
    throw new RangeError('Invalid look timing, distance or limits');
  const aim=(t:number):Point2=>{
    const [x,y]=sample(origin,t),[u,v]=sample(target,t),dx=u-x,dy=v-y;
    if(!Number.isFinite(dx)||!Number.isFinite(dy))throw new RangeError('Invalid aim point');
    return [Math.atan2(dx,distance),Math.atan2(dy,Math.hypot(dx,distance))];
  };
  const envelope=(t:number,span:number)=>tween(t,start,start+span)*
    (release?1-tween(t,release.at,release.at+release.duration):1);
  const turn=(t:number,amount:number,caps:Readonly<Point2>):Point2=>{
    const a=aim(t);
    let k=envelope(t,duration);
    if(prepare&&t<start)k-=.12*tween(t,start-prepare,start-prepare*.4)*(1-tween(t,start-prepare*.4,start));
    if(settle&&t>start&&t<finish){
      const u=(t-start)/duration;
      const tail=sampleDampedSpring(u,{offset:-1,velocity:0},{frequencyHz:1.22,dampingRatio:.48});
      k+=settle*(1+tail.offset-k)*tween(u,0,.28)*(1-tween(u,.72,1));
    }
    return [limit(a[0]*amount*k,caps[0]),limit(a[1]*amount*k,caps[1])];
  };
  return (time:number)=>{
    if(!Number.isFinite(time))throw new RangeError('Expected finite time');
    const head=turn(time-headDelay,.68,limits.head);
    const body=turn(time-bodyDelay,.29,limits.body);
    // The eyes start earlier, but do not look up a future position of a moving target.
    const point=aim(time),factor=envelope(time+eyeLead,duration*.34);
    const eyes:Point2=[limit(point[0]*factor-head[0],limits.eyes[0]),limit(point[1]*factor-head[1],limits.eyes[1])];
    const direction:Point2=[eyes[0]/limits.eyes[0],eyes[1]/limits.eyes[1]];
    const neck:Point2=[head[0]-body[0],head[1]-body[1]];
    return {eyes,direction,head,neck,body};
  };
}

/** Fit a pupil to the visible aperture. The iris is not scaled down during a blink. */
export function gazeEye(center:Point2,radius:Point2,pupilRadius:Point2,direction:Point2,openness:number){
  const [x,y]=center,[rx,ry]=radius;
  if(direction.length!==2||!direction.every(Number.isFinite)||direction.some(n=>Math.abs(n)>1))
    throw new RangeError('Expected normalized eye direction');
  const pupil:Point2=[x+rx*.53*direction[0],y+ry*(.33+.36*direction[1])];
  return {...eyeShape({center,radius,openness,pupil:{center:pupil,radius:pupilRadius}}),center:pupil};
}
