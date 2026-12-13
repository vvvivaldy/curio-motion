import {solvePlanarLimb} from '../../core/kinematics';
import type {Point2} from '../../core/spatial';
import {mix, tween, clamp} from '../../core/time';
import {caseTransferSettings as settings} from './settings';
import {eventFrames,contactFrames} from '../event-frames';

export type Load='light'|'heavy';
export const hesitation=0;
export function transferEvents(load:Load,delay=0){
  if(!Number.isInteger(delay)||delay<0||delay>5)throw new RangeError('Delay must be 0–5 frames');
  const heavy=load==='heavy';
  const lift=(heavy?46:32)+delay, pass=lift+(heavy?18:19),seat=pass+25;
  return eventFrames(settings,{look:4,reach:9,touch:23,grip:28,brace:lift-(heavy?14:3),lift,
    glance:pass-5,pass,lower:seat-(heavy?13:17),seat,relief:seat+2,release:seat+(heavy?10:7),rest:116});
}
export const transferChecks=(load:Load,delay=load==='heavy'?hesitation:0)=>{
  const e=transferEvents(load,delay);
  return contactFrames(settings,e.touch,e.grip,e.lift,e.pass,e.seat,e.release);
};
const between=(a:Point2,b:Point2,w:number):Point2=>[mix(a[0],b[0],w),mix(a[1],b[1],w)];
const limb=(root:Point2,target:Point2,a:number,b:number,bendSide:-1|1)=>
  solvePlanarLimb(root,target,a,b,{bendSide,endAngle:0,wristRange:[-Math.PI,Math.PI],minFlexion:.02});
const point=(x:number,y:number):Point2=>[x,y];
export type TransferPose=ReturnType<ReturnType<typeof transferMotion>>;

export function transferMotion(load:Load,delay=0){
  const e=transferEvents(load,delay),heavy=load==='heavy';
  return (time:number)=>{
    const f=time*settings.fps;
    const ease=(a:number,b:number)=>tween(f,a,b);
    const reach=ease(e.reach,e.touch),grip=ease(e.touch,e.grip)*(1-ease(e.relief+1,e.release));
    const withdraw=ease(e.release+3,e.rest);
    const rise=ease(e.lift,e.pass-(heavy?2:6)), move=ease(e.pass-2,e.seat-4);
    // The full case accelerates into the support, the empty one is set down at walking pace.
    const u=clamp((f-e.lower)/(e.seat-e.lower));
    const descend=heavy ? u*u*(1.34-.34*u) : ease(e.lower,e.seat);
    const height=heavy?46:84;
    const sag=heavy?7*Math.sin(Math.PI*move):0;
    const object=point(405+120*move,374-height*rise+(height+36)*descend+sag);
    const handle=point(object[0],object[1]-69);
    const tilt=(heavy?.04:.105)*Math.sin(2*Math.PI*move);
    const pull=ease(e.brace,e.lift-1)*(1-ease(e.lift,e.pass-2));
    const strained=heavy?ease(e.brace-2,e.lift-3)*(1-ease(e.seat,e.release)):0;
    const impact=heavy?ease(e.seat-4,e.relief+1)*(1-ease(e.relief+1,e.release+6)):0;
    const advance=ease(e.pass-6,e.seat-4),carry=advance*(1-withdraw);
    const crouch=(heavy?30*pull+15*strained+19*impact:2*pull)+7*reach*(1-withdraw);
    const hip=point(276+12*reach-9*pull+25*carry-9*withdraw,343+crouch*.68+8*carry);
    const shoulder=point(301+21*reach+11*pull-9*strained+72*carry-16*withdraw,
      232+crouch+24*carry-9*rise*(1-descend));
    const left=point(237,457),right=point(333,457);
    const backHip=point(hip[0]-19,hip[1]),frontHip=point(hip[0]+16,hip[1]);
    const backKnee=limb(backHip,left,63,62,-1).joint;
    const frontKnee=limb(frontHip,right,65,61,-1).joint;
    const hold=point(handle[0]-17,handle[1]-4);
    const above=point(374,277);
    const incoming=between(between([315,339],above,ease(e.reach-3,e.touch-6)),hold,ease(e.touch-6,e.touch));
    const retreat=ease(e.release-2,e.release+5);
    const wrist=between(point(incoming[0]-13*retreat,incoming[1]-39*retreat),[335,335],withdraw);
    const arm=limb(shoulder,wrist,82,69,1);
    const counter=point(231-16*strained-3*carry+7*reach,367+pull*4-41*strained-28*carry+2*withdraw);
    const backShoulder=point(shoulder[0]-49,shoulder[1]+4);
    const counterElbow=limb(backShoulder,counter,78,74,1).joint;
    const focus=.19+.81*(ease(e.look,e.reach)-ease(e.glance,e.pass)+ease(e.lower,e.seat)-ease(e.release,e.rest));
    const eye=1-(ease(e.brace-1,e.brace+1)-ease(e.brace+1,e.brace+4))
      -(ease(e.seat-2,e.seat)-ease(e.seat,e.seat+4));
    const head=point(shoulder[0]-9+13*focus+8*pull,shoulder[1]-69+7*focus+6*impact);
    const nod=.07+.17*focus+.14*pull-.21*strained+.1*impact;
    return {f,hip,shoulder,backShoulder,backHip,frontHip,left,right,backKnee,frontKnee,elbow:arm.joint,
      wrist,handle,object,counter,counterElbow,grip,tilt,eye,focus,head,nod,strained,impact,move};
  };
}
