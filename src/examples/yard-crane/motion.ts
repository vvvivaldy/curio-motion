import {composeFrame3,pointInFrame3,yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {mix,tween} from '../../core/time';

export const tower:Vec3=[-228,0,135];
export const slewPivot:Vec3=[tower[0],340,tower[2]];
export const cargoSize={halfWidth:36,halfDepth:27,height:52,eyeHeight:61};
const firstYaw=.56,lastYaw=-.41,firstTravel=226,lastTravel=488;
const cartDrop=9,hookDrop=13;
export const craneBeats={hookApproach:11,pickup:39,lift:44,raised:73,travel:76,arrive:157,lower:166,
  planted:198,release:211,cartBackoff:223,parked:246} as const;

function pad(yaw:number,travel:number,top:number) {
  const [x,,z]=pointInFrame3(yawFrame3(slewPivot,yaw),[travel,0,0]);
  return {centre:[x,0,z] as Vec3,top,yaw};
}

export const pads=[pad(firstYaw,firstTravel,18),pad(lastYaw,lastTravel,25)] as const;

export function cranePose(time:number) {
  const f=time*24;
  const track=tween(f,craneBeats.travel,craneBeats.arrive);
  const slew=mix(firstYaw,lastYaw,track);
  const backoff=tween(f,craneBeats.cartBackoff,craneBeats.parked);
  const travel=mix(firstTravel,lastTravel,track)-36*backoff;
  const boom=yawFrame3(slewPivot,slew);
  const trolley=composeFrame3(boom,yawFrame3([travel,0,0],0));
  const ropeStart=pointInFrame3(trolley,[0,-cartDrop,0]);

  const [source,destination]=pads;
  const pickupY=source.top+cargoSize.eyeHeight,placedY=destination.top+cargoSize.eyeHeight;
  const raisedY=184;
  const attach=tween(f,craneBeats.hookApproach,craneBeats.pickup);
  const lift=tween(f,craneBeats.lift,craneBeats.raised);
  const lower=tween(f,craneBeats.lower,craneBeats.planted);
  const retreat=tween(f,craneBeats.release,craneBeats.parked);
  const hookHeight=mix(183,pickupY,attach)+(raisedY-pickupY)*lift+(placedY-raisedY)*lower
    +(184-placedY)*retreat;
  const ropeLength=ropeStart[1]-hookHeight-hookDrop;
  const swayEnvelope=tween(f,80,94)*(1-tween(f,139,153));
  const sway=.075*Math.sin((f-88)*.103)*swayEnvelope;
  const ropeEnd=pointInFrame3(trolley,[ropeLength*Math.sin(sway),-cartDrop-ropeLength*Math.cos(sway),0]);
  const hook:Vec3=[ropeEnd[0],ropeEnd[1]-hookDrop,ropeEnd[2]];
  const support=f<craneBeats.pickup?'source':f<craneBeats.planted?'hook':'destination';
  const attached=f>=craneBeats.pickup&&f<=craneBeats.release;
  const cargo=support==='hook'?yawFrame3([hook[0],hook[1]-cargoSize.eyeHeight,hook[2]],slew)
    :yawFrame3(support==='source'?[source.centre[0],source.top,source.centre[2]]
      :[destination.centre[0],destination.top,destination.centre[2]],support==='source'?source.yaw:destination.yaw);
  const eye=pointInFrame3(cargo,[0,cargoSize.eyeHeight,0]);
  const camera={x:mix(-45,20,tween(time,.55,10.4)),y:168,z:-865,focal:835};
  return {camera,boom,trolley,travel,ropeStart,ropeEnd,hook,ropeLength,cargo,eye,support,attached};
}
