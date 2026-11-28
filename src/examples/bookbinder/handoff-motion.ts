import {cubicPoint} from '../../core/contour';
import {createGripTrack, handFrameForGrip} from '../../core/grip';
import {solvePlanarLimb} from '../../core/kinematics';
import {localPoint,transformPoint,type LocalFrame2D,type Point2} from '../../core/spatial';
import {mix,tween} from '../../core/time';
import {artistNearEye,artistShoulder,type ArtistPose} from './artist';
import {atlasGripGeometry, gripPads, projectAtlas} from './grip-art';
import {leftSupportArt, leftSupportBookPads, leftSupportBookPalm} from './handoff-hand';
import type {BookbinderExpression} from './face-acting';

export const handoffFrames={
  rightContact:46,pickup:50,hold:78,leftContact:98,transfer:103,
  rightOpens:108,rightClear:120,lower:128,land:163,leftOpens:172,leftClear:184,
} as const;
const f=handoffFrames;
const at=(frame:number)=>frame/24;
const blend=(a:Point2,b:Point2,t:number):Point2=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const ease=(time:number,first:number,last:number)=>tween(time,at(first),at(last));

export const handoffArtist={origin:[383,447] as Point2, scale:1.34};
const tableStart:LocalFrame2D={origin:[501,310],angle:0,scale:1};
const handoff:LocalFrame2D={origin:[490,284],angle:-.13,scale:1};
const tableEnd:LocalFrame2D={origin:[482,310],angle:0,scale:1};
const objectInRight:LocalFrame2D={origin:[-atlasGripGeometry.wrist[0],-atlasGripGeometry.wrist[1]],angle:0,scale:1};
const objectInLeft:LocalFrame2D={origin:[39,2],angle:0,scale:1};

// Free palm orientation blends into the forearm. The contact angle still comes from the atlas.
const rightRest:LocalFrame2D={origin:[371,320],angle:1.37,scale:1};
const leftRest:LocalFrame2D={origin:[421,322],angle:1.47,scale:1};
const atRest=(frame:LocalFrame2D,dx:number,dy:number,angle=frame.angle):LocalFrame2D=>
  ({...frame,origin:[frame.origin[0]+dx,frame.origin[1]+dy],angle});
const interpolate=(a:LocalFrame2D,b:LocalFrame2D,t:number):LocalFrame2D=>
  ({origin:blend(a.origin,b.origin,t),angle:mix(a.angle,b.angle,t),scale:1});

function rightAt(time:number) {
  const object=interpolate(tableStart,handoff,ease(time,f.pickup,f.hold));
  const closed=handFrameForGrip(object,objectInRight);
  const ready=atRest(closed,-20,10,.23);
  const reach=interpolate(rightRest,ready,ease(time,10,30));
  const meet=interpolate(reach,closed,ease(time,31,f.rightContact));
  if(time<=at(f.rightOpens)) return meet;
  const [x,y]=closed.origin;
  const origin=cubicPoint(closed.origin,{
    key:'retreat',c1:[x-54,y+10],c2:[rightRest.origin[0]+17,rightRest.origin[1]-40],to:rightRest.origin,
  },ease(time,f.rightOpens,144));
  return {...meet,origin};
}
function leftAt(time:number) {
  const object=interpolate(handoff,tableEnd,ease(time,f.lower,f.land));
  const closed=handFrameForGrip(object,objectInLeft);
  const ready=atRest(closed,-13,22,.19);
  const reach=interpolate(leftRest,ready,ease(time,65,88));
  const meet=interpolate(reach,closed,ease(time,89,f.leftContact));
  return interpolate(interpolate(meet,atRest(closed,-20,14,.17),ease(time,f.leftOpens,f.leftClear)),
    leftRest,ease(time,f.leftClear,198));
}
const rightTrack=createGripTrack({
  initial:tableStart,final:handoff,objectInHand:objectInRight,
  pickup:at(f.pickup),release:at(f.transfer),handAt:rightAt,
});
const leftTrack=createGripTrack({
  initial:handoff,final:tableEnd,objectInHand:objectInLeft,
  pickup:at(f.transfer),release:at(f.land),handAt:leftAt,
});

export const handoffFaceFrames={
  spine:9,palm:64,table:126,blinkClosed:169,blinkOpens:170,blinkOpen:176,settled:202,
} as const;

function expressionAt(time:number,actor:ArtistPose,atlas:LocalFrame2D,left:LocalFrame2D):BookbinderExpression {
  const f=handoffFaceFrames;
  const spine=localPoint([-25,-39],atlas);
  const receiving=blend(localPoint([25,0],left),localPoint([-13,1],atlas),ease(time,77,99));
  const table=localPoint([-8,-1],tableEnd);
  const target=blend(blend(spine,receiving,ease(time,58,f.palm)),table,ease(time,119,f.table));
  const [x,y]=transformPoint(artistNearEye(actor),handoffArtist);
  const distance=Math.max(20,Math.hypot(target[0]-x,target[1]-y));
  const direction:Point2=[(target[0]-x)/distance,(target[1]-y)/distance];
  const gaze=blend(blend([.12,.015],direction,ease(time,4,f.spine)),[.26,-.10],ease(time,179,195));
  const focus=.51*ease(time,12,36)*(1-ease(time,163,176))
    +.43*ease(time,67,91)*(1-ease(time,108,124));
  const blink=ease(time,166,f.blinkClosed)*(1-ease(time,f.blinkOpens,f.blinkOpen));
  const smile=.07+.76*ease(time,175,191)-.15*ease(time,194,f.settled);
  return {gaze,focus,blink,smile};
}

export const sleeveCompression=(flexion:number)=>tween(flexion,.52,1.75);

export function handoffPose(time:number) {
  const after=time>=at(f.transfer);
  const sampled=(after?leftTrack:rightTrack).sample(time);
  const owner=sampled.owner==='hand'?(after?'left':'right'):'table';
  const atlas=sampled.frame;
  const rightTarget=rightAt(time),leftTarget=leftAt(time);
  const rightClosed=ease(time,35,f.rightContact)*(1-ease(time,f.rightOpens,f.rightClear-3));
  const leftClosed=ease(time,91,f.leftContact)*(1-ease(time,f.leftOpens,f.leftClear));
  // Let the fingertips clear the spine as the wrist starts retreating.
  const aperture=ease(time,15,32)*(1-.62*ease(time,108,117))*(1-ease(time,122,144));
  const palmOpens=ease(time,68,88)*(1-ease(time,182,198));
  const fingersOpen=ease(time,72,89)*(1-ease(time,181,196));
  const palmTurns=ease(time,81,96)*(1-ease(time,180,195));
  const thumbOpens=ease(time,68,84)*(1-ease(time,178,196));
  const approach=ease(time,11,36)*(1-ease(time,178,200));
  const relief=ease(time,174,196);
  const nod=.103*ease(time,10,27)*(1-ease(time,50,84))
    +.016*ease(time,67,90)+.129*ease(time,122,157)-.155*relief;
  const body:ArtistPose={facing:1,view:'threeQuarter',yaw:.47,
    headYaw:.42-.11*approach+.238*relief,headPitch:nod,walking:false,phase:0,torsoPitch:.185*approach};
  const actor={...body,face:expressionAt(time,body,atlas,leftTarget)};
  function arm(side:'right'|'left',hand:LocalFrame2D) {
    const shoulder=artistShoulder(actor,side);
    const wrist:Point2=[(hand.origin[0]-handoffArtist.origin[0])/handoffArtist.scale,
      (hand.origin[1]-handoffArtist.origin[1])/handoffArtist.scale];
    const {joint:elbow,flexion}=solvePlanarLimb(shoulder,wrist,35,26,
      {bendSide:1,endAngle:hand.angle,wristRange:[-Math.PI,Math.PI],minFlexion:.1,maxFlexion:2.69});
    return {shoulder,wrist,elbow,flexion,sleeveCompression:sleeveCompression(flexion)};
  }
  const rightArm=arm('right',rightTarget),leftArm=arm('left',leftTarget);
  function followForearm(target:LocalFrame2D,limb:ReturnType<typeof arm>,weight:number,offset:number) {
    const angle=Math.atan2(limb.wrist[1]-limb.elbow[1],limb.wrist[0]-limb.elbow[0]);
    return {...target,angle:mix(target.angle,angle+offset,weight)};
  }
  const right=followForearm(rightTarget,rightArm,1-ease(time,12,39)+ease(time,110,132),.21);
  const left=followForearm(leftTarget,leftArm,1-ease(time,68,88)+ease(time,181,197),.09);
  const rightPads=gripPads(aperture,rightClosed);
  const leftHand=leftSupportArt(objectInLeft.origin,palmOpens,fingersOpen,thumbOpens,palmTurns,leftClosed);
  const rightExpected=[...atlasGripGeometry.fingers.map(projectAtlas),projectAtlas(atlasGripGeometry.thumb)].map(point=>localPoint(point,atlas));
  const rightActual=[...rightPads.fingers,rightPads.thumb].map(point=>localPoint(point,right));
  const leftExpected=leftSupportBookPads.map(point=>localPoint(point,atlas));
  const leftActual=leftHand.fingers.map(point=>localPoint(point,left));
  const leftPalm={expected:localPoint(leftSupportBookPalm,atlas),actual:localPoint(leftHand.palmSupport,left)};
  return {atlas,owner,right,left,rightArm,leftArm,rightClosed,leftClosed,rightPads,leftHand,
    artist:{...actor,rightArm:{...rightArm,externalForearm:true},leftArm:{...leftArm,externalForearm:true}},
    contact:{right:{expected:rightExpected,actual:rightActual},left:{expected:leftExpected,actual:leftActual,palm:leftPalm}}};
}
