import {add3,cross3,scale3,sub3,unit3} from '../../core/frame3';
import {solveTwoBone} from '../../core/kinematics';
import type {Vec3} from '../../core/spatial';
import {mix,tween} from '../../core/time';

const fingers=[
  {root:[-17,53,0],lengths:[23,15,10],radii:[7.5,6,4.9,4.15],spread:-.16},
  {root:[-5,58,0],lengths:[26,17,11],radii:[7.8,6.3,5,4.3],spread:-.025},
  {root:[8,55,0],lengths:[24,15,10],radii:[7.1,5.6,4.7,4.0],spread:.095},
  {root:[19,48,.4],lengths:[20,12,9],radii:[6.2,4.7,4.05,3.45],spread:.27},
] as const;

export interface Digit {
  readonly joints: readonly Vec3[];
  readonly radii: readonly number[];
}

const along=(a:Vec3,b:Vec3,t:number)=>add3(a,scale3(sub3(b,a),t));
const relax=[.32,.43,.54,.70] as const;
const thumbRoot:Vec3=[-19,24,4];
const thumbRadii=[9.4,6.8,5.1,4.3] as const;
const thumbLengths=[18,13.5,11.5] as const;
const pinchCurl=1.465;
const foldedFingers=[1.06,1.13,1.2] as const;
export const paperNormal:Vec3=unit3([-.79,0,.61]);
export const paperAcross:Vec3=cross3([0,1,0],paperNormal);
export const paperHalfThickness=.48;
export const tipOf=(digit:Digit):Vec3=>digit.joints[digit.joints.length-1];

function articulate(curl:readonly number[], fan:number):Digit[] {
  return fingers.map((finger,i)=>{
    const spread=finger.spread*fan;
    const flex=curl[i];
    const angles=[.59*flex,1.51*flex,1.98*flex];
    const joints:Vec3[]=[[...finger.root]];
    for(const [j,length] of finger.lengths.entries()){
      const c=Math.cos(angles[j]);
      const step:Vec3=[Math.sin(spread)*c,Math.cos(spread)*c,Math.sin(angles[j])];
      joints.push(add3(joints[j],scale3(step,length)));
    }
    return {joints,radii:finger.radii};
  });
}

function thumb(fan:number,fold:number,opposition=0,index?:Digit):Digit {
  const mcpAxis=index
    ? [-.17,.44,.882] as Vec3
    : along([-.52,.82,.16],[-.86,.48,.16],fan);
  const mcp=add3(thumbRoot,scale3(unit3(mcpAxis),thumbLengths[0]));
  let tip=add3(mcp,along([-7-3*fan,21,3.5],[5.6,15.4,11.9],fold));
  if(index){
    const gap=index.radii[3]+thumbRadii[3]+2*paperHalfThickness;
    const pressed=add3(tipOf(index),scale3(paperNormal,gap));
    const released=add3(pressed,add3(scale3(paperNormal,4.15),[0,-4,0]));
    // Open beside the edge along the pad normal, with a small downward release.
    tip=along(released,pressed,opposition);
  }
  const bend:Vec3=index?[-.1,-.63,.64]:[-.9,.22,.38];
  const ip=solveTwoBone(mcp,tip,thumbLengths[1],thumbLengths[2],bend);
  return {joints:[thumbRoot,mcp,ip,tip],radii:thumbRadii};
}

const pressContactIndex=articulate([.095,.79,.86,.94],.18)[0];
const pressRoot:Vec3=add3(tipOf(pressContactIndex),[0,13+pressContactIndex.radii[3],0]);
const pinchContactIndex=articulate([pinchCurl,...foldedFingers],.13)[0];
const pinchPaperRoot=add3(tipOf(pinchContactIndex),scale3(paperNormal,pinchContactIndex.radii[3]+paperHalfThickness));

export const studyMarks={
  pressStart:80,pressTouch:112,pressDeep:124,pressRelease:141,
  pinchStart:160,pinchTouch:196,pinchLift:201,pinchHeld:221,pinchLand:239,pinchRelease:246,
} as const;

export interface HandStudyPose {
  readonly action:'open'|'press'|'pinch';
  readonly digits:readonly Digit[];
  readonly turn:number;
  readonly wrist:Vec3;
  readonly button?:{ readonly root:Vec3; readonly travel:number };
  readonly paper?:{ readonly grip:Vec3; readonly rest:Vec3; readonly held:boolean };
}

export function handStudyPose(time:number):HandStudyPose {
  const frame=time*24;
  if(frame<studyMarks.pressStart){
    const fold=tween(frame,43,60)*(1-tween(frame,67,77));
    const curl=relax.map((value,i)=>{
      const opened=tween(frame,5+i*2,22+i*3);
      const closed=tween(frame,43+(3-i)*2,61+(3-i)*2);
      const action=mix(mix(value,.07+i*.018,opened),.96+i*.035,closed);
      return mix(action,value,tween(frame,67,77));
    });
    const fan=.85*tween(frame,5,26)*(1-tween(frame,37,51));
    const digits=articulate(curl,fan);
    const turn=-1.90*tween(frame,22,49)+1.42*tween(frame,57,77);
    return {action:'open',digits:[...digits,thumb(fan,fold)],turn,wrist:[0,0,0]};
  }
  if(frame<studyMarks.pinchStart){
    const reach=tween(frame,87,studyMarks.pressTouch)*(1-tween(frame,141,155));
    const travel=7*tween(frame,studyMarks.pressTouch,studyMarks.pressDeep)*(1-tween(frame,132,studyMarks.pressRelease));
    const digits=articulate([mix(.53,.095,reach),.79,.86,.94],.18);
    return {action:'press',digits:[...digits,thumb(.1,.24)],turn:0,
      wrist:[0,13*reach+travel,0],button:{root:pressRoot,travel}};
  }
  const close=tween(frame,167,studyMarks.pinchTouch)*(1-tween(frame,studyMarks.pinchRelease,258));
  const lift=24*tween(frame,studyMarks.pinchLift,studyMarks.pinchHeld)*(1-tween(frame,229,studyMarks.pinchLand));
  const digits=articulate([mix(1.37,pinchCurl,close),...foldedFingers],.13);
  return {action:'pinch',digits:[...digits,thumb(.12,.15,close,pinchContactIndex)],turn:0,
    wrist:add3([0,lift-4*(1-close),0],scale3(paperNormal,-2.75*(1-close))),paper:{grip:add3(pinchPaperRoot,[0,lift,0]),rest:pinchPaperRoot,held:frame>=studyMarks.pinchTouch&&frame<=studyMarks.pinchRelease}};
}
