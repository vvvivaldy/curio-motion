import type {Step2D} from '../core/contacts';
import {sampleFootsteps} from '../core/gait';
import type {Point2, Vec3} from '../core/spatial';
import {clamp, sampleTravel} from '../core/time';

const sides = [-1, 1] as const;
export interface FootPose {
  readonly point: Vec3;
  readonly heading: number;
  readonly planted: boolean;
}

export function standingFeet(root: Vec3, heading: number): [FootPose, FootPose] {
  const c = Math.cos(heading), s = Math.sin(heading);
  const foot = (side: -1 | 1): FootPose => {
    const stride = side * 10, width = side * 9;
    return {point: [root[0] + width * c + stride * s, root[1], root[2] - width * s + stride * c],
      heading, planted: true};
  };
  return [foot(-1), foot(1)];
}

interface Lane {
  readonly start: number;
  readonly end: number;
  readonly steps: number;
  readonly route: (progress: number) => Point2;
}

export function straightLane(from: Point2, to: Point2): Lane['route'] {
  return u => [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u];
}

export function createBackgroundWalk({start, end, steps, route}: Lane) {
  const cadence = (end - start) / steps;
  const clock = {start, end, ramp: Math.min(cadence * 1.3, (end - start) * .32)};
  const at = (progress: number) => {
    const [x, z] = route(progress);
    const before = route(clamp(progress - .0004)), after = route(clamp(progress + .0004));
    return {root: [x, 0, z] as Vec3, heading: Math.atan2(after[0] - before[0], after[1] - before[1])};
  };
  const initial = at(0), finish = at(1);
  const initialFeet = standingFeet(initial.root, initial.heading), finalFeet = standingFeet(finish.root, finish.heading);
  // Fixed world contacts are scheduled once. The pelvis has its own finite
  // travel clock and does not inherit the stops of the swinging boot.
  const tracks = sides.map((side, i) => {
    const stepsForFoot: Step2D[] = [];
    let last = initialFeet[i];
    for (let ordinal = i; ordinal < steps; ordinal += 2) {
      const begin = start + ordinal * cadence;
      const next = begin + cadence * .88;
      const forwardSample = sampleTravel(next + cadence * .44, clock).progress;
      const target = at(forwardSample);
      const foot = ordinal >= steps - 2 ? finalFeet[i] : {
        point: [target.root[0] + side * 9 * Math.cos(target.heading), 0,
          target.root[2] - side * 9 * Math.sin(target.heading)] as Vec3,
        heading: target.heading, planted: true,
      };
      stepsForFoot.push({start: begin, end: next, from: [last.point[0], last.point[2]],
        to: [foot.point[0], foot.point[2]], lift: ordinal >= steps - 2 ? 7.5 : 12.5,
        fromHeading: last.heading, toHeading: foot.heading});
      last = foot;
    }
    return stepsForFoot;
  });

  const contacts = tracks.flatMap((track, foot) => track.map(step => ({time: step.end, foot})))
    .sort((a, b) => a.time - b.time);
  const stanceAt = (time: number) => {
    const travel = sampleTravel(time, clock);
    const pose = at(travel.progress);
    const swing = Math.min(1, travel.velocity * (end - start));
    const energy = swing * Math.sin((time - start) / cadence * Math.PI);
    const bob = swing * (1 - Math.cos((time - start) / cadence * 2 * Math.PI)) * .7;
    const footAt = (i: number): FootPose => {
      const foot = sampleFootsteps(time, tracks[i], cadence * .19);
      return {point: [foot.ground[0], foot.ground[1] - foot.position[1], foot.ground[1]],
        heading: foot.heading, planted: foot.planted};
    };
    return {...pose, feet: [footAt(0), footAt(1)] as [FootPose, FootPose], energy, bob};
  };
  return Object.assign(stanceAt, {contacts});
}

export function heldStance(root: Vec3, heading: number) {
  return {root, heading, feet: standingFeet(root, heading), energy: 0, bob: 0};
}

export type BackgroundStance = ReturnType<typeof heldStance>;
