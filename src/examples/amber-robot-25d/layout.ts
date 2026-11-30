import type {PerspectiveCamera} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {benchY} from '../amber-robot/motion';
import {planter} from '../robot-drop-study/layout';

export const actionDepth = 0;
const authoredFloor = 565;
export const centre: Point2 = [480, 320];
export const benchSurface = {left: 520, right: 864, near: -60, far: 84, y: authoredFloor - benchY};
export const soil = {x: planter.x, y: authoredFloor - planter.y, z: actionDepth, radiusX: 39, radiusZ: 46};
export const potRim = {
  y: soil.y + 3, radiusX: 45, radiusZ: 53, innerRadiusX: soil.radiusX + 1.5, innerRadiusZ: soil.radiusZ + 2,
};
export const stemX = planter.stemX;

export function onActionPlane([x, y]: Point2): Vec3 {
  return [x, authoredFloor - y, actionDepth];
}

export function amberGardenCamera(time: number): PerspectiveCamera & {y: number} {
  return {x: mix(456, 501, tween(time, .35, 9.45)), y: 245, z: -900, focal: 900};
}
