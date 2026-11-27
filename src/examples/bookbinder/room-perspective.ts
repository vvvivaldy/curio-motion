import type {Point2, Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';

export const roomDepths = {
  2:[620,620,620,620,620,620,620,0,0,0],
  3:[1400,1400,1400,510,510,510,510,0,0,0],
  4:[1400,1400,1400,510,510,510,510,0,-183,-183],
  5:[1630,1630,900,510,510,510,510,0,-183,-183],
  6:[1630,1630,900,650,340,340,340,0,-183,-183],
  10:[1850,1210,900,650,475,340,165,0,-112,-225],
} as const;

export type RoomPlanCount = keyof typeof roomDepths;
export const roomPlanCounts = [2,3,4,5,6,10] as const;
export const roomEye = [480,205] as const;
export const ground = -242;
export const worktop = -105;
export const roomFocal = 880;

export function roomCamera(time:number) {
  return {x:mix(-87,87,tween(time,.18,5.76))};
}

export function roomProject([x,y,z]:Vec3,cameraX:number):Point2 {
  const scale=roomFocal/(roomFocal+z);
  return [roomEye[0]+(x-cameraX)*scale,roomEye[1]-y*scale];
}

export function roomUnproject([x,y]:Point2,z:number):Vec3 {
  const distance=(roomFocal+z)/roomFocal;
  return [(x-roomEye[0])*distance,(roomEye[1]-y)*distance,z];
}

export function roomOffset(z:number,cameraX:number) {
  return roomProject([0,0,z],cameraX)[0]-roomEye[0];
}
