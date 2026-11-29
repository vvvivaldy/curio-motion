import {projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {roomEye, roomFocal} from './room-perspective';

export interface RoomLens {
  readonly x:number;
  readonly z:number;
  readonly focal:number;
  readonly yaw:number;
}

export const lensTrials=['dolly','zoom','dolly-zoom'] as const;
export type LensTrial=typeof lensTrials[number];
const frontDistance=934;
const nearDistance=720;

export function cameraForGrip(time:number):RoomLens {
  const move=tween(time,.37,5.69);
  return {x:mix(-74,-24,move),z:-mix(954,731,move),focal:roomFocal,yaw:mix(-.015,.047,move)};
}

export function cameraForWorkshop(time:number):RoomLens {
  const move=tween(time,.32,4.75);
  return {x:mix(-76,-45,move),z:-mix(1190,574,move),focal:1220,yaw:mix(-.015,.027,move)};
}

export function cameraForTrial(time:number,trial:LensTrial):RoomLens {
  const move=tween(time,.35,3.55);
  const distance=trial==='zoom'?frontDistance:mix(frontDistance,nearDistance,move);
  const focal=trial==='dolly'?roomFocal:trial==='zoom'
    ?roomFocal*frontDistance/mix(frontDistance,nearDistance,move)
    :roomFocal*distance/frontDistance;
  return {x:-52,z:-distance,focal,yaw:0};
}

export function cameraForWalk(time:number):RoomLens {
  const move=tween(time,.25,11.3);
  return {x:mix(-54,43,move),z:-978,focal:roomFocal,yaw:mix(-.028,.022,move)};
}

export function projectAligned(point:Vec3,camera:RoomLens):Point2 {
  return projectPerspective(point,camera,roomEye);
}

export function projectThroughLens([x,y,z]:Vec3,camera:RoomLens):Point2 {
  const dx=x-camera.x,dz=z-camera.z;
  const c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);
  const scale=camera.focal/(s*dx+c*dz);
  return [roomEye[0]+(c*dx-s*dz)*scale,roomEye[1]-y*scale];
}

export function inversePan([x,y]:Point2,camera:RoomLens):Point2 {
  const dx=x-roomEye[0],dy=y-roomEye[1],c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);
  const w=c-s*dx/camera.focal;
  return [roomEye[0]+(c*dx+s*camera.focal)/w,roomEye[1]+dy/w];
}
