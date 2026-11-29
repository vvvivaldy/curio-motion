import type {Vec3} from '../core/spatial';

// The event captures these world-space values once. Sampling never depends on
// the current emitter pose, the camera, or the order of requested frames.
export interface FlightStart {
  readonly time: number;
  readonly origin: Vec3;
  readonly velocity: Vec3;
  readonly gravity: number;
}

export function flightPosition(start: FlightStart, time: number): Vec3 {
  const age = time - start.time;
  return [
    start.origin[0] + start.velocity[0] * age,
    start.origin[1] + start.velocity[1] * age - start.gravity * age * age / 2,
    start.origin[2] + start.velocity[2] * age,
  ];
}

// For positive gravity and a horizontal plane at or below the origin, the
// positive root is the descending contact (even for a launch from the plane).
export function descendingPlaneTime(start: FlightStart, height: number) {
  const vy = start.velocity[1];
  return start.time + (vy + Math.sqrt(vy * vy + 2 * start.gravity * (start.origin[1] - height))) / start.gravity;
}
