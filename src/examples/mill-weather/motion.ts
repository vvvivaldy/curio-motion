import type {Frame3} from '../../core/frame3';
import {pointInFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {branchPoint, windAt, type CrestTrack} from '../weather-motion';

export const millAxis: Vec3 = [56, 68, 125];
export const wheelRadius = 77;
export const treeFoot: Vec3 = [-335, 0, -148];
export const mastFoot: Vec3 = [-185, 0, 231];
export const millBranchRoot: Vec3 = [-430, 235, 90];
export const millSpread: Vec3 = [185, 32, -19];
export const millFlex: Vec3 = [20, -37, 5];
export const flagRoot: Vec3 = [mastFoot[0], 300, mastFoot[2]];

const gusts = [
  {start: .60, peak: 1.58, end: 2.83, force: .78},
  {start: 3.34, peak: 4.31, end: 5.82, force: 1},
  {start: 6.00, peak: 6.93, end: 8.21, force: .43},
] as const;

export const millTracks: readonly CrestTrack[] = Array.from({length: 33}, (_, index) => {
  const lane = index % 6, group = Math.floor(index / 6);
  return {start: [-790 + (lane % 2) * 29, 0, -65 + lane * 43],
    across: [24 + (index * 13) % 41, 6 + (index * 7) % 10],
    direction: [1, 0], length: 1590, speed: 91 + (lane % 3) * 16,
    phase: (group * 297 + lane * 79 + ((index * 7) % 35)) % 1590};
});

export function millPose(time: number) {
  const angle = .24 + .87 * time;
  const c = Math.cos(angle), s = Math.sin(angle);
  const frame: Frame3 = {origin: millAxis, x: [c, s, 0], y: [-s, c, 0], z: [0, 0, 1]};
  const camera = {x: mix(-55, 45, tween(time, 2.25, 7.89)), y: 235, z: -620, focal: 740};
  return {time, angle, frame, camera, bough: windAt(gusts, time, .12), banner: windAt(gusts, time, .31)};
}
export type MillPose = ReturnType<typeof millPose>;

export function millBranchAt(pose: MillPose, u: number) {
  return branchPoint(millBranchRoot, millSpread, millFlex, pose.bough, u);
}

export function flagPoint(pose: MillPose, u: number, across: number): Vec3 {
  const [x, y, z] = flagRoot;
  const flex = pose.banner * u;
  return [x + (67 + 43 * pose.banner) * u,
    y - 32 * across + u * (16 * pose.banner - 29) + Math.sin(u * 5.1 - pose.time * 6) * flex * 12,
    z + 17 * u + Math.cos(u * 4.7 - pose.time * 6) * flex * 7];
}

export function wheelPoint(pose: MillPose, angle: number, radius: number, depth: number): Vec3 {
  return pointInFrame3(pose.frame, [radius * Math.cos(angle), radius * Math.sin(angle), depth]);
}
