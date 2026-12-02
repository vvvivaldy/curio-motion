import {backgroundPerson} from '../background-person';
import {createBackgroundWalk, straightLane} from '../background-walk';
import {mix, tween} from '../../core/time';
import type {Vec3} from '../../core/spatial';
import {riverSamplingSettings} from './settings';

export const lens = {y: 265, z: -800, focal: 730};
export const centre = [480, 215] as const;
export const workerScale = 1.26;
export const seat: Vec3 = [199, 105, 78];
export const cylinderHeight = 42;
export const cylinderRadius = 13;
const {fps} = riverSamplingSettings;

export const riverBeats = {
  approach: 5, stop: 63, lower: 73, contact: 82, release: 88, signal: 90, wait: 105,
} as const;
const {approach, stop, lower, contact, release, wait} = riverBeats;
const stanceAt = createBackgroundWalk({
  start: approach / fps,
  end: stop / fps,
  steps: 7,
  route: straightLane([-260 / workerScale, 89 / workerScale], [122 / workerScale, 89 / workerScale]),
});

export const riverFootfalls = stanceAt.contacts.map(({time, foot}) => ({
  frame: Math.ceil(time * fps - 1e-8), foot,
}));

export const toWorld = ([x, y, z]: Vec3): Vec3 => [x * workerScale, y * workerScale, z * workerScale];
const toModel = ([x, y, z]: Vec3): Vec3 => [x / workerScale, y / workerScale, z / workerScale];
const blend = (from: Vec3, to: Vec3, t: number): Vec3 =>
  [mix(from[0], to[0], t), mix(from[1], to[1], t), mix(from[2], to[2], t)];

export function riverSamplingPose(time: number) {
  const frame = time * fps;
  const stance = stanceAt(Math.min(frame, stop) / fps);
  const x = stance.root[0] * workerScale;
  const reach = tween(frame, stop, lower);
  const down = tween(frame, lower, contact);
  const cylinder: Vec3 = [mix(x + 43, seat[0], reach), mix(118 + stance.bob * .7 + reach * 9, seat[1], down),
    mix(71, seat[2], reach)];

  const freePose = backgroundPerson(stance);
  const grip: Vec3 = [cylinder[0] - 8, cylinder[1] + 25, cylinder[2] - 10];
  const exit = tween(frame, release, release + 7);
  const clear: Vec3 = [grip[0] - 13 * exit, grip[1] + 7 * exit, grip[2] - 6 * exit];
  const away = tween(frame, release + 7, wait);
  const hand = blend(clear, toWorld(freePose.limbs[1].hand), away);
  const person = backgroundPerson(stance, {arms: [undefined, toModel(hand)]});

  return {
    cameraX: 96 * tween(frame, 3, 112),
    person,
    cylinder,
    grip,
    closed: 1 - exit,
    accepted: frame >= riverBeats.signal,
  };
}

export type RiverSamplingPose = ReturnType<typeof riverSamplingPose>;
