import type {Point2, Vec3} from '../core/spatial';
import {clamp, tween} from '../core/time';

export interface Gust {
  readonly start: number;
  readonly peak: number;
  readonly end: number;
  readonly force: number;
}

// Each object chooses its own delay and deformation. All sample the same gust.
export function windAt(gusts: readonly Gust[], time: number, delay = 0) {
  const t = time - delay;
  return gusts.reduce((force, cue) => force + cue.force *
    tween(t, cue.start, cue.peak) * (1 - tween(t, cue.peak, cue.end)), 0);
}

export function branchPoint(root: Vec3, spread: Vec3, response: Vec3, force: number, u: number): Vec3 {
  const bend = force * u * u;
  return [root[0] + spread[0] * u + response[0] * bend,
    root[1] + spread[1] * u + response[1] * bend,
    root[2] + spread[2] * u + response[2] * bend];
}

export interface CrestTrack {
  readonly start: Vec3;
  readonly across: Point2;
  readonly direction: Point2;
  readonly length: number;
  readonly speed: number;
  readonly phase: number;
}

export function crestAt(track: CrestTrack, time: number) {
  const {start, across, direction, length, speed, phase} = track;
  const progress = ((time * speed + phase) % length + length) % length;
  const strength = tween(progress, 0, length * .16) * (1 - tween(progress, length * .8, length));
  const points: Vec3[] = Array.from({length: 7}, (_, i) => {
    const u = (i - 3) / 3;
    const advance = progress - u * u * 9;
    return [start[0] + direction[0] * advance + across[0] * u,
      start[1] + 1.6 * strength * (1 - u * u),
      start[2] + direction[1] * advance + across[1] * u];
  });
  return {progress, strength, points,
    glint: strength * (.25 + .75 * clamp(.5 + .56 * Math.sin(progress / length * 5.4 + phase * .07)))};
}
