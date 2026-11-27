import {createGripTrack, handFrameForGrip} from '../../core/grip';
import {solvePlanarLimb} from '../../core/kinematics';
import {localPoint, type LocalFrame2D, type Point2} from '../../core/spatial';
import {mix,tween} from '../../core/time';
import {artistShoulder, type ArtistPose} from './artist';
import {atlasGripGeometry, gripPads, projectAtlas} from './grip-art';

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
const handoff:LocalFrame2D={origin:[477,275],angle:-.13,scale:1};
const tableEnd:LocalFrame2D={origin:[482,310],angle:0,scale:1};
const objectInRight:LocalFrame2D={origin:[-atlasGripGeometry.wrist[0],-atlasGripGeometry.wrist[1]],angle:0,scale:1};
const objectInLeft:LocalFrame2D={origin:[39,-8],angle:0,scale:1};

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
  return interpolate(interpolate(meet,atRest(closed,-16,35,1.28),ease(time,f.rightOpens,f.rightClear)),
    rightRest,ease(time,f.rightClear,138));
}
function leftAt(time:number) {
  const object=interpolate(handoff,tableEnd,ease(time,f.lower,f.land));
  const closed=handFrameForGrip(object,objectInLeft);
  const ready=atRest(closed,-11,20,.19);
  const reach=interpolate(leftRest,ready,ease(time,65,88));
  const meet=interpolate(reach,closed,ease(time,89,f.leftContact));
  return interpolate(interpolate(meet,atRest(closed,-17,2,.56),ease(time,f.leftOpens,f.leftClear)),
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

const leftTipsOnBook:readonly Point2[]=[[-17,-3.8],[-9,-6.2],[-1,-5.8],[7,-3.6]];
const openLeftTips:readonly Point2[]=[[20,-4],[27,-4.5],[34,-2.5],[39,.7]];

export function supportTips(closure:number) {
  return leftTipsOnBook.map(([x,y],i)=>blend(openLeftTips[i],[x+objectInLeft.origin[0],y+objectInLeft.origin[1]],closure));
}

export const sleeveCompression=(flexion:number)=>tween(flexion,.52,1.75);

export function handoffPose(time:number) {
  const after=time>=at(f.transfer);
  const sampled=(after?leftTrack:rightTrack).sample(time);
  const owner=sampled.owner==='hand'?(after?'left':'right'):'table';
  const atlas=sampled.frame;
  const right=rightAt(time),left=leftAt(time);
  const rightClosed=ease(time,35,f.rightContact)*(1-ease(time,f.rightOpens,f.rightClear));
  const leftClosed=ease(time,91,f.leftContact)*(1-ease(time,f.leftOpens,f.leftClear));
  const aperture=ease(time,15,32)*(1-ease(time,f.rightClear,138));
  const approach=ease(time,11,36)*(1-ease(time,178,200));
  const actor:ArtistPose={facing:1,view:'threeQuarter',yaw:.47,headYaw:.42-.11*approach,walking:false,phase:0,
    torsoPitch:.185*approach};
  function arm(side:'right'|'left',hand:LocalFrame2D) {
    const shoulder=artistShoulder(actor,side);
    const wrist:Point2=[(hand.origin[0]-handoffArtist.origin[0])/handoffArtist.scale,
      (hand.origin[1]-handoffArtist.origin[1])/handoffArtist.scale];
    const {joint:elbow,flexion}=solvePlanarLimb(shoulder,wrist,35,26,
      {bendSide:1,endAngle:hand.angle,wristRange:[-Math.PI,Math.PI],minFlexion:.1,maxFlexion:2.69});
    return {shoulder,wrist,elbow,flexion,sleeveCompression:sleeveCompression(flexion)};
  }
  const rightArm=arm('right',right),leftArm=arm('left',left);
  const rightPads=gripPads(aperture,rightClosed);
  const leftPads=supportTips(leftClosed);
  const rightExpected=[...atlasGripGeometry.fingers.map(projectAtlas),projectAtlas(atlasGripGeometry.thumb)].map(point=>localPoint(point,atlas));
  const rightActual=[...rightPads.fingers,rightPads.thumb].map(point=>localPoint(point,right));
  const leftExpected=leftTipsOnBook.map(point=>localPoint(point,atlas));
  const leftActual=leftPads.map(point=>localPoint(point,left));
  return {atlas,owner,right,left,rightArm,leftArm,rightClosed,leftClosed,rightPads,leftPads,
    artist:{...actor,rightArm:{...rightArm,externalForearm:true},leftArm:{...leftArm,externalHand:true}},
    contact:{right:{expected:rightExpected,actual:rightActual},left:{expected:leftExpected,actual:leftActual}}};
}
