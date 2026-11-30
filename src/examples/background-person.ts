import type {Graphics} from 'pixi.js';
import {add3, scale3, sub3, yawFrame3, pointInFrame3, vectorFromFrame3, vectorInFrame3} from '../core/frame3';
import {fitVerticalShift, solveTwoBone} from '../core/kinematics';
import {limbShape} from '../core/limb';
import type {Point2, Vec3} from '../core/spatial';
import type {BackgroundStance, FootPose} from './background-walk';
import {face, path3, type Project3} from './rigid-study-art';

type ArmTargets = readonly [Vec3 | undefined, Vec3 | undefined];
export interface PersonStyle {
  readonly coat: number;
  readonly lining: number;
  readonly trousers: number;
  readonly skin: number;
  readonly hat: number;
  readonly scarf?: number;
  readonly apron?: number;
}

export function backgroundPerson(stance: BackgroundStance, {lean = 0, arms, look = 0}: {
  lean?: number; arms?: ArmTargets; look?: number;
} = {}) {
  const {root, heading, feet, energy, bob} = stance;
  const frame = yawFrame3(root, heading);
  const at = (x: number, y: number, z: number) => pointInFrame3(frame, [x, y, z]);
  const forward = vectorInFrame3(frame, [0, 0, 1]);
  const hipHeight = 88;
  const shift = fitVerticalShift(feet.map(({point, heading: footHeading}, i) => ({
    root: at(i === 0 ? -8 : 8, hipHeight + bob, lean * .16),
    target: pointInFrame3(yawFrame3(point, footHeading), [0, 9, -3]), reach: 81.5,
  })));
  const torso = yawFrame3(add3(root, [0, shift + bob, 0]), heading);
  const body = (x: number, y: number, z: number) =>
    pointInFrame3(torso, [x, y, z + lean * Math.max(0, (y - 75) / 53)]);
  const legs = feet.map((foot, i) => {
    const hip = body(i === 0 ? -8 : 8, hipHeight, lean * .16);
    const ankle = pointInFrame3(yawFrame3(foot.point, foot.heading), [0, 9, -3]);
    const knee = solveTwoBone(hip, ankle, 42, 42, forward);
    return {hip, knee, ankle, foot};
  });
  const limbs = ([-1, 1] as const).map((side, i) => {
    const shoulder = body(side * 12.5, 128, 1);
    const held = arms?.[i];
    if (held) {
      const [, y, z] = vectorFromFrame3(frame, sub3(held, shoulder));
      // In local sagittal space this is the down/back normal of reach.
      // It keeps a single bend branch as the grip crosses the shoulder line.
      const elbow = solveTwoBone(shoulder, held, 33, 33, vectorInFrame3(frame, [0, -z, y]));
      return {shoulder, elbow, hand: held};
    }
    const pitch = -.09 + side * .43 * energy;
    const reach = (angle: number, lateral: number): Vec3 => {
      const length = Math.sqrt(33 ** 2 - lateral ** 2);
      return vectorInFrame3(frame, [lateral, -length * Math.cos(angle), length * Math.sin(angle)]);
    };
    const elbow = add3(shoulder, reach(pitch, side * 3.3));
    const hand = add3(elbow, reach(pitch + .29, side * 1.1));
    return {shoulder, elbow, hand};
  });
  return {stance, body, legs, limbs, look};
}
export type BackgroundPerson = ReturnType<typeof backgroundPerson>;

const ink = 0x403a35;
const shoeColor = 0x564c42;

function limb(g: Graphics, p: Project3, points: Vec3[], color: number, width: number, contrast = ink) {
  path3(g, p, points, {color: contrast, width: width + 2.35});
  path3(g, p, points, {color, width});
}

export function floorMark(g: Graphics, p: Project3, [x,,z]: Vec3, width: number, depth: number, color: number, alpha: number) {
  const points: Vec3[] = Array.from({length: 26}, (_, i) => {
    const angle = i * Math.PI / 13;
    return [x + width * Math.cos(angle), .12, z + depth * Math.sin(angle)];
  });
  face(g, p, points, {color, alpha});
}

function paintBoot(g: Graphics, p: Project3, foot: FootPose) {
  const shape = yawFrame3(foot.point, foot.heading);
  const at = (y: number, z: number) => pointInFrame3(shape, [4, y, z]);
  const contour = [[0, -11], [0, 18], [3, 20], [7, 17], [9, 7], [14, -2], [13, -10], [5, -12]];
  face(g, p, contour.map(([y, z]) => at(y, z)), shoeColor, {color: ink, width: 1.15});
  path3(g, p, [at(6, 6), at(5, 16)], {color: 0xa48a70, width: 1.1, alpha: .69});
}

function personScale(p: Project3, {stance}: BackgroundPerson) {
  return p(stance.root)[1] - p(add3(stance.root, [0, 1, 0]))[1];
}

export function paintPersonHand(g: Graphics, p: Project3, pose: BackgroundPerson, style: PersonStyle, index: 0 | 1) {
  const {elbow, hand} = pose.limbs[index];
  const [x, y] = p(hand);
  const [ex, ey] = p(elbow);
  const angle = Math.atan2(y - ey, x - ex);
  const scale = personScale(p, pose);
  g.save().scaleTransform(scale, scale).rotateTransform(angle).translateTransform(x, y);
  g.moveTo(-5.3, -3.6).quadraticCurveTo(-1.3, -5.1, 2.6, -4.4)
    .quadraticCurveTo(7.3, -4.1, 7.2, .3).quadraticCurveTo(6.9, 4.6, 3.1, 4.8)
    .quadraticCurveTo(-1.4, 4.7, -5.3, 3.5).closePath()
    .fill(style.skin).stroke({color: ink, width: 1.12});
  g.moveTo(3, -2.3).quadraticCurveTo(4.8, -.6, 4, 1.3).stroke({color: ink, width: .8, alpha: .66});
  g.restore();
}

export function paintBackgroundPerson(g: Graphics, p: Project3, pose: BackgroundPerson, style: PersonStyle) {
  const {body, legs, limbs} = pose;
  const scale = personScale(p, pose);
  const leg = (i: number) => {
    const {hip, knee, ankle, foot} = legs[i];
    limb(g, p, [hip, knee, ankle], style.trousers, (i === 0 ? 13.8 : 16.1) * scale);
    if (i === 1) path3(g, p, [add3(knee, [0, 3, -3]), add3(ankle, [0, 7, -2])],
      {color: style.lining, width: 1.25, alpha: .45});
    paintBoot(g, p, foot);
  };
  const arm = (i: 0 | 1, near: boolean) => {
    const {shoulder, elbow, hand} = limbs[i];
    const cuff = add3(hand, scale3(sub3(elbow, hand), .16));
    const widths: [number, number, number] = near ? [17 * scale, 13.3 * scale, 9.6 * scale] :
      [14.2 * scale, 11.8 * scale, 8.8 * scale];
    const {contour} = limbShape(p(shoulder), p(elbow), p(cuff), widths, {jointSmoothing: .64});
    g.moveTo(...contour.start);
    for (const curve of contour.curves) g.bezierCurveTo(...curve.c1, ...curve.c2, ...curve.to);
    g.closePath().fill(near ? style.coat : style.lining).stroke({color: ink, width: 1.35, join: 'round'});
    path3(g, p, [cuff, hand], {color: style.skin, width: 7.6 * scale});
    paintPersonHand(g, p, pose, style, i);
  };
  const near = limbs[0].shoulder[2] < limbs[1].shoulder[2] ? 0 : 1;
  const far = near === 0 ? 1 : 0;
  leg(far);
  leg(near);
  arm(far, false);
  const outline = (points: number[][], color: number, width = 1.55) =>
    face(g, p, points.map(([z, y]) => body(3, y, z)), color, {color: ink, width});
  outline([[-16, 75], [-20, 97], [-18, 118], [-12, 131], [-2, 138], [14, 136],
    [21, 126], [19, 106], [18, 75], [4, 69], [-9, 70]], style.coat);
  outline([[-13, 78], [-16, 98], [-15, 115], [-9, 129], [-4, 132], [-7, 117], [-5, 95], [-6, 74]],
    style.lining, .85);
  if (style.apron) {
    outline([[6, 132], [11, 132], [13, 113], [18, 112], [21, 97], [24, 62], [8, 58], [-11, 63], [-10, 96], [6, 101]], style.apron, 1.15);
    path3(g, p, [body(4, 83, -3), body(4, 79, 8), body(4, 88, 12)], {color: style.lining, width: 1.1});
  }
  const neck = body(0, 140, 6);
  const chin = body(0, 150, 8);
  limb(g, p, [neck, chin], style.skin, 11 * scale);
  const head = (x: number, y: number): Point2 => p(body(5.3, 158 + y, 4 + x + pose.look * y * .2));
  g.moveTo(...head(-18, -10)).bezierCurveTo(...head(-23, 3), ...head(-19, 17), ...head(-6, 21))
    .bezierCurveTo(...head(9, 25), ...head(17, 17), ...head(17, 7))
    .quadraticCurveTo(...head(17, 2), ...head(22, -3)).quadraticCurveTo(...head(22, -7), ...head(17, -7))
    .quadraticCurveTo(...head(18, -18), ...head(8, -20))
    .quadraticCurveTo(...head(-7, -20), ...head(-18, -10)).closePath().fill(style.skin)
    .stroke({color: ink, width: 1.55, join: 'round'});
  g.ellipse(...head(-8, -3), 3.8, 4.6).fill(style.skin).stroke({color: ink, width: .85});
  g.moveTo(...head(-22, 5)).quadraticCurveTo(...head(-22, 25), ...head(-4, 25))
    .quadraticCurveTo(...head(14, 26), ...head(20, 12))
    .quadraticCurveTo(...head(23, 10), ...head(18, 8))
    .quadraticCurveTo(...head(8, 13), ...head(-10, 3)).lineTo(...head(-22, 5))
    .closePath().fill(style.hat).stroke({color: ink, width: 1.45, join: 'round'});
  g.moveTo(...head(-16, 12)).quadraticCurveTo(...head(-7, 17), ...head(8, 17))
    .stroke({color: style.lining, width: 1.3, alpha: .75});
  g.circle(...head(12.4, .5), 1.20).fill(ink);
  g.moveTo(...head(11, -11)).lineTo(...head(16, -11)).stroke({color: ink, width: .86, alpha: .64});
  if (style.scarf) {
    outline([[-9, 139], [12, 137], [19, 131], [12, 126], [-11, 132]], style.scarf, 1.05);
    outline([[-7, 133], [-20, 108], [-25, 116], [-14, 135]], style.scarf, .8);
  }
  arm(near, true);
}
