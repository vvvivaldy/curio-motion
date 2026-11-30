import { affineProject, type AffineView } from '../../core/frame3';

export const studioCamera:AffineView = {yaw:0, elevation:.63, scale:1.44, origin:[285,418]};
export const benchDepth = {front:8, back:-10} as const;
const nearLane = 31, farLane = -30;
export function laneAt(heading:number) {
  // The centre of the turn is beyond the right end of the bench. Each foot
  // advances along the arc only while its own heading changes in swing.
  return {x:12*Math.abs(Math.sin(heading)), z:(nearLane+farLane)/2+(nearLane-farLane)/2*Math.cos(heading)};
}
export function floorPoint(x:number,z:number) {
  return affineProject([x,0,z],studioCamera);
}
