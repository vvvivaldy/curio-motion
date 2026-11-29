import {add3, scale3, sub3} from '../../core/frame3';
import {solveTwoBone} from '../../core/kinematics';
import type {PerspectiveCamera} from '../../core/perspective';
import type {Vec3} from '../../core/spatial';
import {mix, clamp, tween} from '../../core/time';
import {descendingPlaneTime, flightPosition, type FlightStart} from '../event-flight';
import {stoneYardSettings as settings} from './settings';

export const stoneBounds = {lo: [-2, 94, -8], hi: [134, 118, 91]} satisfies {lo: Vec3; hi: Vec3};
export const stoneTop = stoneBounds.hi[1];
export const hammerHalfSize: Vec3 = [10, 13, 13];
export const impactPoint: Vec3 = [39, stoneTop, 18];
const down: Vec3 = [.32, -Math.sqrt(1 - .32 ** 2), 0];
export const chiselHead = add3(impactPoint, scale3(down, -52));
const chiselGrip = add3(impactPoint, scale3(down, -34));
export const chiselAcross: Vec3 = [-down[1], down[0], 0];
const strikeAngle = Math.asin(.32);

export const impactFrames = [58, 122] as const;
export const impacts = impactFrames.map(frame => frame / settings.fps);
const swings = [
  {lift: .77, poised: 2.04, dive: 2.18, bounce: 2.66, settle: 3.18, height: 143, angle: 1.07},
  {lift: 3.44, poised: 4.66, dive: 4.86, bounce: 5.34, settle: 5.94, height: 134, angle: 1.12},
] as const;

const soleCenters: readonly Vec3[] = [[-143, 0, 37], [-82, 0, -10]];
const upperArm = 58;
const forearm = 60;

export function stoneCamera(time: number): PerspectiveCamera {
  return {x: mix(-26, 42, tween(time, 0, 7.95)), y: 213, z: -675, focal: 790};
}

function traceMallet(time: number) {
  let lift = 0, approach = 0, angle = .70;
  for (const [i, swing] of swings.entries()) {
    if (time < swing.lift || time >= swing.settle) continue;
    const hit = impacts[i];
    if (time < swing.dive) {
      const raise = tween(time, swing.lift, swing.poised);
      lift = swing.height * raise;
      approach = -110 * raise;
      angle = mix(.70, swing.angle, raise);
    } else if (time < hit) {
      const strike = ((time - swing.dive) / (hit - swing.dive)) ** 2;
      lift = mix(swing.height, -9, strike);
      approach = mix(-110, 0, strike);
      angle = mix(swing.angle, strikeAngle, strike);
    } else {
      const kick = tween(time, hit, swing.bounce);
      const rest = tween(time, swing.bounce, swing.settle);
      lift = mix(mix(-9, 27, kick), 0, rest);
      approach = mix(mix(0, -13, kick), 0, rest);
      angle = mix(mix(strikeAngle, .89, kick), .70, rest);
    }
  }
  const contact = add3(chiselHead, [approach, 9 + lift, 0]);
  const along: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
  const normal: Vec3 = [along[1], -along[0], 0];
  const centre = add3(contact, scale3(normal, -hammerHalfSize[1]));
  const grip = add3(centre, scale3(along, -61));
  return {contact, along, normal, centre, grip};
}

function stepPose(time: number) {
  const hammer = traceMallet(time);
  const press = impacts.reduce((max, at) => Math.max(max, tween(time, at - .28, at) * (1 - tween(time, at, at + .48))), 0);
  const brace = tween(time, .30, .75) * (1 - tween(time, 6.08, 6.98));
  const torso: Vec3 = [-109 + 5 * brace, 113 - 5 * press, 18];
  const shoulder: Vec3 = [torso[0] + 21 + 9 * brace + 12 * press, torso[1] + 103 - 10 * press, 18];
  const farShoulder = add3(shoulder, [10, -7, 18]);
  const nearShoulder = add3(shoulder, [-6, -6, -13]);
  const nearWrist = add3(hammer.grip, [-7, -2, -4]);
  const farWrist = add3(chiselGrip, [-9, 1, 5]);
  const arms = [
    {shoulder: farShoulder, wrist: farWrist, hand: chiselGrip, elbow: solveTwoBone(farShoulder, farWrist, upperArm, forearm, [-.1, -1, .12])},
    {shoulder: nearShoulder, wrist: nearWrist, hand: hammer.grip, elbow: solveTwoBone(nearShoulder, nearWrist, upperArm, forearm, [-.62, -1, -.36])},
  ];
  const legs = soleCenters.map((sole, i) => {
    const hip: Vec3 = [torso[0] + 8 * i, torso[1], i === 0 ? 30 : 1];
    const ankle = add3(sole, [-6, 12, 0]);
    const knee = solveTwoBone(hip, ankle, 55, 56, [1, .08, i === 0 ? .08 : -.05]);
    return {hip, knee, ankle, sole};
  });
  const head = add3(shoulder, [13 + 4 * press, 42 - 7 * press, 0]);
  return {hammer, legs, arms, torso, shoulder, head, press};
}

function chipFor(time: number, [vx, vy, vz]: Vec3, twist: number, size: number) {
  const flight: FlightStart = {time, origin: impactPoint, velocity: [vx, vy, vz], gravity: 460};
  return {flight, land: descendingPlaneTime(flight, stoneTop), twist, size};
}

// Authored spread, distinct for the two hits. Each chip travels on a true
// world-space arc and comes to rest on the same face used by the drawing.
const chips = impacts.flatMap((time, i) => [
  chipFor(time, [53 + i * 7, 83, -36], 9.6, 4.2),
  chipFor(time, [-65, 92 - i * 4, -34], -8.2, 3.9),
  chipFor(time, [87, 102, 32 - i * 12], 6.6, 3.25),
  chipFor(time, [26, 65 + i * 10, 55], -12.4, 2.9),
  chipFor(time, [-31 - i * 13, 72, 74], 10.2, 2.2),
  chipFor(time, [110, 116 - i * 17, -12], -11, 3.4),
]);
const dustOffsets = [
  [-29, 36, -13, 14], [19, 44, -26, 13], [47, 31, -5, 16], [-47, 20, -19, 10],
  [37, 52, 17, 11], [-6, 54, 20, 17], [71, 18, 9, 12],
] as const;

function dustAt(time: number) {
  return impacts.flatMap((start, event) => dustOffsets.flatMap(([x, y, z, size], i) => {
    const birth = start + i * .009;
    const age = time - birth;
    const life = .56 + i * .034;
    if (age < 0 || age >= life) return [];
    const drift = 1 - (1 - clamp(age / life)) ** 2;
    const point = add3(impactPoint, [(x + 8 * event) * drift, y * drift, z * drift]);
    return [{point, radius: mix(3, size, drift), alpha: .44 * tween(age, 0, .069) * (1 - tween(age, .11, life))}];
  }));
}

export function stoneYardPose(time: number) {
  return {
    time, camera: stoneCamera(time), ...stepPose(time), dust: dustAt(time),
    chips: chips.flatMap(({flight, land, twist, size}) => {
      if (time < flight.time) return [];
      const sampleTime = Math.min(time, land);
      return [{point: flightPosition(flight, sampleTime), angle: twist * (sampleTime - flight.time),
        size, landed: time >= land}];
    }),
  };
}

export type StoneYardPose = ReturnType<typeof stoneYardPose>;
export function toolFaceCorners({hammer}: StoneYardPose): Vec3[] {
  const side: Vec3 = [0, 0, 1];
  return [-1, 1].flatMap(x => [-1, 1].map(z =>
    add3(add3(hammer.contact, scale3(hammer.along, x * hammerHalfSize[0])), scale3(side, z * hammerHalfSize[2])),
  ));
}

export function signedHeadClearance(point: Vec3) {
  // Projection onto the stationary chisel's shaft (normal of its top face).
  const delta = sub3(point, chiselHead);
  return -(delta[0] * down[0] + delta[1] * down[1]);
}
