import {checkContact, type AnchorRef} from '../../core/relations';
import {inspectMotion, type MotionFrame} from '../../core/motion-inspection';
import {chimePose, strikes} from './score';
import {chimeBenchSettings as settings} from './settings';

function pad(id:string,x:number,y:number):AnchorRef {
  return {anchor:'pad',object:{id,frame:{origin:[x,y],scale:1,angle:0},anchors:{pad:[0,0]},regions:{}}};
}
export function recordChimeFrame(frame:number):MotionFrame {
  const {x,y}=chimePose(frame);
  const index=strikes.findIndex(n=>n===frame);
  // Contact is expected only on authored impacts. A flight is not a missing support.
  const constraints=index<0 ? [] : [checkContact('ball/key-'+index,pad('ball',x,y+26),pad('key',150+110*index,268),.01)];
  return {frame,constraints,objects:[{
    id:'ball',visible:true,bounds:{x:x-26,y:y-26,width:52,height:52},
    transform:{origin:[x,y],angle:0,scale:1},edgeX:x-26,
  }]};
}
export function inspectChimes() {
  return inspectMotion(Array.from({length:settings.durationInFrames},(_,f)=>recordChimeFrame(f)),
    {width:settings.width,height:settings.height,maxTravel:36,maxSizeRatio:1.01});
}
export function diagnoseFrames(frames:number[]) {
  return frames.flatMap(frame=>recordChimeFrame(frame).constraints!.map(check=>({frame,...check})));
}
