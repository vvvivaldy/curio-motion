import {contourAnchor, type CubicContour} from '../../core/contour';
import type {Point2} from '../../core/spatial';

export const planter = {x: 796, y: 450, radiusX: 44, radiusY: 10, stemX: 821};
export const wateringSpout: CubicContour = {
  start: [30, -9],
  curves: [
    {key: 'upper', c1: [51, -10], c2: [78, -31], to: [106, -28]},
    {key: 'mouth', c1: [105.7, -23], c2: [102.3, -17], to: [102, -12]},
    {key: 'lower', c1: [74, -16], c2: [51, 16], to: [32, 20]},
    {key: 'root', c1: [29, 11], c2: [29, 0], to: [30, -9]},
  ],
};
export const lip = contourAnchor(wateringSpout, 'mouth', .5);
const lastUpper = wateringSpout.curves[0].to;
const mouth = wateringSpout.curves[1];
// Direction normal to the drawn edge at the centre of the opening.
const tx = mouth.c2[0] + mouth.to[0] - mouth.c1[0] - lastUpper[0];
const ty = mouth.c2[1] + mouth.to[1] - mouth.c1[1] - lastUpper[1];
const tangentLength = Math.hypot(tx, ty);
export const nozzleOut: Point2 = [ty / tangentLength, -tx / tangentLength];
