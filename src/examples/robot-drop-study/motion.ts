import {localPoint, type Point2, type Vec3} from '../../core/spatial';
import {clamp, tween} from '../../core/time';
import {canAt, soil} from '../amber-robot/motion';
import {canAnchors, canSpout} from '../amber-robot/model';
import {descendingPlaneTime, flightPosition, type FlightStart} from '../event-flight';
import {robotDropStudySettings as settings} from './settings';

const gravity = 490;
const derivativeStep = .0001;
const lead = 2 / settings.fps;
const mouth = canSpout.curves[1];
const mouthStart = canSpout.curves[0].to;
// The derivative of the drawn cubic at its midpoint, ignoring a common factor.
const tangent: Point2 = [
  mouth.c2[0] + mouth.to[0] - mouth.c1[0] - mouthStart[0],
  mouth.c2[1] + mouth.to[1] - mouth.c1[1] - mouthStart[1],
];
const length = Math.hypot(...tangent);
const outward: Point2 = [tangent[1] / length, -tangent[0] / length];

// The source drawing uses Y down. The shared flight recipe uses Y up.
export function spoutWorld(time: number, offset = 0): Vec3 {
  const [x, y] = localPoint([
    canAnchors.spout[0] + outward[0] * offset,
    canAnchors.spout[1] + outward[1] * offset,
  ], canAt(time));
  return [x, -y, 0];
}

function spoutVelocity(time: number): Vec3 {
  const before = spoutWorld(time - derivativeStep);
  const after = spoutWorld(time + derivativeStep);
  return [(after[0] - before[0]) / (2 * derivativeStep),
    (after[1] - before[1]) / (2 * derivativeStep), 0];
}

interface DropCue {
  readonly flight: FlightStart;
  readonly speed: number;
  readonly contact: number;
}

function makeDrop(frame: number, speed: number): DropCue {
  const time = frame / settings.fps;
  const origin = spoutWorld(time);
  const outwardPoint = spoutWorld(time, speed);
  const carried = spoutVelocity(time);
  const flight: FlightStart = {
    time, origin,
    velocity: [carried[0] + outwardPoint[0] - origin[0], carried[1] + outwardPoint[1] - origin[1], 0],
    gravity,
  };
  return {flight, speed, contact: descendingPlaneTime(flight, -soil[1])};
}

export const dropCues = [
  makeDrop(88.5, 220),
  makeDrop(103, 178),
  makeDrop(104, 0),
  makeDrop(122, 212),
  makeDrop(137, 94),
];

export function attachedBead(cue: DropCue, time: number): Vec3 {
  const elapsed = clamp(1 + (time - cue.flight.time) / lead);
  // The bead starts inside the nozzle at rest relative to the can. At the
  // lip its local derivative is exactly the authored outgoing speed.
  return spoutWorld(time, cue.speed * lead * (elapsed ** 3 - 1) / 3);
}

function screen([x, y]: Vec3): Point2 {
  return [x, -y];
}

type DropDrawing = {point: Point2; age: number; alpha: number} & (
  {kind: 'soil'} | {kind: 'feed' | 'flight'; angle: number}
);

export function dropsAt(time: number): DropDrawing[] {
  return dropCues.flatMap<DropDrawing>(cue => {
    const {flight, contact} = cue;
    if (time < flight.time - lead || time >= contact + .26) return [];
    if (time >= contact) {
      return [{kind: 'soil', point: screen(flightPosition(flight, contact)),
        age: time - contact, alpha: 1 - tween(time, contact, contact + .26)}];
    }
    if (time < flight.time) {
      const progress = clamp(1 + (time - flight.time) / lead);
      const [x, y] = attachedBead(cue, time);
      const [prevX, prevY] = attachedBead(cue, time - derivativeStep);
      return [{kind: 'feed', point: [x, -y], angle: Math.atan2(prevY - y, x - prevX),
        age: progress, alpha: tween(progress, .3, .99)}];
    }
    const velocityY = flight.velocity[1] - flight.gravity * (time - flight.time);
    return [{kind: 'flight', point: screen(flightPosition(flight, time)),
      angle: Math.atan2(-velocityY, flight.velocity[0]), age: time - flight.time, alpha: 1}];
  });
}
