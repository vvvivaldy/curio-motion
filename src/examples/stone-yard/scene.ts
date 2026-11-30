import {Graphics} from 'pixi.js';
import {add3, scale3, yawFrame3, type Frame3} from '../../core/frame3';
import {perspectiveScale, projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {chiselHead, chiselAcross, hammerHalfSize, impactPoint, stoneBounds, stoneYardPose, type StoneYardPose} from './motion';
import {paintStoneYard} from './site';
import {stoneYardSettings} from './settings';

const outline = 0x504638;
const shirt = 0xd9a66a, shirtShadow = 0xb07e52;
const apron = 0x567767, apronShade = 0x39594e;
const skin = 0xc78c67, skinLight = 0xe0a379, skinShadow = 0x9b6146;
const boot = 0x594333;

const centre: Point2 = [480, 198];
const stoneFrame = yawFrame3([0, 0, 0], 0);

function groundMark(g: Graphics, project: Project3, x: number, z: number, rx: number, rz: number, color: number, alpha: number) {
  const points: Vec3[] = Array.from({length: 32}, (_, i) => {
    const angle = i * Math.PI / 16;
    return [x + Math.cos(angle) * rx, .13, z + Math.sin(angle) * rz];
  });
  face(g, project, points, {color, alpha});
}

function paintStone(g: Graphics, project: Project3, eye: Vec3) {
  const ink = {color: 0x817462, width: 1.4};
  solidBox(g, project, eye, stoneFrame, [9, 0, -7], [129, 22, 90], [0x937b5f, 0xa48968, 0xbca282], ink);
  solidBox(g, project, eye, stoneFrame, [3, 21, -11], [132, 94, 93], [0x9e886a, 0xa58f70, 0xc4ad8b], ink);
  solidBox(g, project, eye, stoneFrame, stoneBounds.lo, stoneBounds.hi, [0xbaaa89, 0xb3a283, 0xdaceaa], ink);
  for (const pts of [
    [[1, 99, -8.1], [35, 101, -8.1], [52, 97, -8.1], [125, 99, -8.1]],
    [[9, 36, -11.1], [34, 42, -11.1], [63, 42, -11.1], [81, 48, -11.1]],
    [[101, 66, -11.1], [109, 63, -11.1], [128, 65, -11.1]],
    [[15, 118.1, 69], [42, 118.1, 64], [62, 118.1, 67]],
    [[98, 118.1, 9], [108, 118.1, 14], [125, 118.1, 13]],
  ] satisfies Vec3[][]) path3(g, project, pts, {color: 0x8a806b, width: 1, alpha: .5});
  face(g, project, [[20, 118.15, 52], [56, 118.15, 62], [73, 118.15, 40], [49, 118.15, 23], [24, 118.15, 31]], 0xd6c49c);
  for (const pts of [
    [[32, 118.25, 20], [39, 118.25, 18], [49, 118.25, 20]],
    [[43, 118.25, 15], [39, 118.25, 18], [36, 118.25, 25]],
  ] satisfies Vec3[][]) path3(g, project, pts, {color: 0x9b886e, width: .95, alpha: .72});
}

function paintWorker(g: Graphics, project: Project3, pose: StoneYardPose) {
  const {legs, arms, torso, shoulder, head} = pose;
  const px = (point: Vec3) => perspectiveScale(point[2], pose.camera);
  const limb = (points: Vec3[], width: number, main: number, edge = outline) => {
    const scale = px(points[0]);
    path3(g, project, points, {color: edge, width: scale * (width + 3)});
    path3(g, project, points, {color: main, width: scale * width});
  };
  for (const [index, leg] of legs.entries()) {
    const near = index === 1;
    limb([leg.hip, leg.knee, leg.ankle], 26, near ? 0x756252 : 0x635647);
    const kink = add3(leg.knee, [-3, 3, near ? -9 : -2]);
    path3(g, project, [kink, add3(leg.ankle, [-3, 12, near ? -9 : -2])],
      {color: near ? 0x8c725b : 0x78604e, width: 1.7});
    const [x,,z] = leg.sole;
    face(g, project, [
      [x - 19, 0, z - 7], [x + 27, 0, z - 7], [x + 30, 4, z - 7], [x + 26, 11, z - 7],
      [x + 9, 15, z - 7], [x - 7, 23, z - 7], [x - 19, 17, z - 7],
    ], near ? boot : 0x695342, {color: outline, width: 1.75});
    path3(g, project, [[x + 7, 10, z - 7.1], [x + 21, 8, z - 7.1]], {color: 0x95765a, width: 1.45});
  }

  const [far, near] = arms;
  const sleeve = (arm: typeof near, length: number): Vec3 => [
    arm.shoulder[0] + (arm.elbow[0] - arm.shoulder[0]) * length,
    arm.shoulder[1] + (arm.elbow[1] - arm.shoulder[1]) * length,
    arm.shoulder[2] + (arm.elbow[2] - arm.shoulder[2]) * length,
  ];
  const arm = (a: typeof near, close: boolean) => {
    const cuff = sleeve(a, .46);
    limb([cuff, a.elbow, a.wrist], close ? 18 : 16, close ? skin : skinShadow);
    limb([a.shoulder, cuff], close ? 27 : 25, close ? shirt : shirtShadow);
    const highlight = [a.elbow, a.wrist].map(p => add3(p, [-1, 3, -5]));
    path3(g, project, highlight, {color: close ? skinLight : skin, width: close ? 2.3 : 1.7});
  };
  arm(far, false);

  const body = (x: number, y: number, dx: number, dy: number): Vec3 => [
    torso[0] + (shoulder[0] - torso[0]) * y + x,
    torso[1] + (shoulder[1] - torso[1]) * y + dy,
    torso[2] + dx,
  ];
  const bodyFace = (points: number[][], color: number, weight = 2.1) =>
    face(g, project, points.map(([x, y, dy = 0]) => body(x, y, -7, dy)), color, {color: outline, width: weight});
  bodyFace([[-24, -.03], [-33, .25], [-31, .73], [-20, .97], [-4, 1.11], [14, 1.08],
    [26, .87], [25, .49], [21, .08], [12, -.10]], shirt);
  bodyFace([[7, 1.06], [13, .96], [5, .70], [19, .72], [23, .45], [22, .21], [24, 0, -39],
    [3, 0, -49], [-35, 0, -36], [-29, .21], [-14, .23], [-7, .64], [0, .82]], apron);
  path3(g, project, [body(-28, .235, -7.2, 0), body(-12, .25, -7.2, 0), body(16, .27, -7.2, 0)],
    {color: apronShade, width: 3});
  bodyFace([[-7, .055], [11, .075], [10, 0, -19], [1, 0, -26], [-10, 0, -20]], 0x638878, 1.4);
  path3(g, project, [body(-27, .46, -8, 0), body(-24, .68, -8, 0), body(-21, .82, -8, 0)], {color: 0xb97e50, width: 2});
  g.circle(...project(body(7, .81, -7.3, 0)), 2.65).fill(0xc79a5e);

  // The neck and profile are authored as continuous contours in the head plane.
  limb([add3(shoulder, [4, 1, -1]), add3(head, [-3, -15, 0])], 21, skinShadow);
  const h = (x: number, y: number): Point2 => project(add3(head, [x, y, -8]));
  g.moveTo(...h(-23, -16)).bezierCurveTo(...h(-32, -2), ...h(-33, 14), ...h(-22, 25))
    .bezierCurveTo(...h(-14, 34), ...h(14, 33), ...h(24, 22))
    .bezierCurveTo(...h(27, 12), ...h(23, 9), ...h(29, 1))
    .quadraticCurveTo(...h(37, -8), ...h(24, -9))
    .bezierCurveTo(...h(23, -16), ...h(22, -26), ...h(13, -30))
    .quadraticCurveTo(...h(-8, -30), ...h(-23, -16)).closePath().fill(skin)
    .stroke({color: outline, width: 2.4, join: 'round'});
  g.moveTo(...h(23, -15)).quadraticCurveTo(...h(13, -15), ...h(9, -20))
    .quadraticCurveTo(...h(7, -16), ...h(0, -9)).quadraticCurveTo(...h(-8, -7), ...h(-13, -10))
    .quadraticCurveTo(...h(-10, -24), ...h(0, -30)).quadraticCurveTo(...h(16, -35), ...h(23, -22))
    .closePath().fill(0x695040);
  g.moveTo(...h(-25, -14)).quadraticCurveTo(...h(-28, 5), ...h(-11, 9))
    .quadraticCurveTo(...h(-2, 8), ...h(-7, -4)).lineTo(...h(-15, -17)).closePath().fill(0x655040);
  g.ellipse(...h(-9, -2), 5.3, 7.1).fill(skin).stroke({color: outline, width: 1.35});
  g.moveTo(...h(-10, 1)).quadraticCurveTo(...h(-4, 1), ...h(-8, -4)).stroke({color: skinShadow, width: 1.45});
  g.moveTo(...h(-34, 9)).quadraticCurveTo(...h(-35, 31), ...h(-15, 36))
    .quadraticCurveTo(...h(11, 43), ...h(27, 24)).lineTo(...h(29, 15))
    .quadraticCurveTo(...h(8, 19), ...h(-3, 14)).quadraticCurveTo(...h(-18, 7), ...h(-34, 9)).closePath()
    .fill(0x76806d).stroke({color: outline, width: 2, join: 'round'});
  g.moveTo(...h(-26, 19)).quadraticCurveTo(...h(-13, 29), ...h(10, 28))
    .stroke({color: 0x9ca28a, width: 2.8, cap: 'round'});
  g.moveTo(...h(9, 9)).quadraticCurveTo(...h(18, 11), ...h(22, 7)).stroke({color: outline, width: 1.6});
  g.moveTo(...h(12, 3)).quadraticCurveTo(...h(17, 2), ...h(22, 3)).stroke({color: outline, width: 1.6});
  g.circle(...h(19, 2), 1.7).fill(outline);
  g.moveTo(...h(16, -17)).lineTo(...h(22, -17)).stroke({color: 0x8b624b, width: 1.4});

  arm(near, true);
}

function paintTools(g: Graphics, project: Project3, eye: Vec3, pose: StoneYardPose) {
  const hammer = pose.hammer;
  const top = [-4, 4].map(offset => add3(chiselHead, scale3(chiselAcross, offset)));
  face(g, project, [top[0], top[1], add3(impactPoint, [1.6, 0, 0]), add3(impactPoint, [-1.2, 1.8, 0])],
    0x6c7974, {color: 0x46504a, width: 1.3});
  path3(g, project, [add3(chiselHead, [1.2, -.6, -.2]), add3(impactPoint, [.6, 2, -.2])], {color: 0xa2a59a, width: 1.4});

  const handleStart = add3(hammer.grip, scale3(hammer.along, -14));
  path3(g, project, [handleStart, hammer.centre], {color: outline, width: 11});
  path3(g, project, [handleStart, hammer.centre], {color: 0xa5754e, width: 7.8});
  path3(g, project, [add3(handleStart, scale3(hammer.normal, -1.5)), add3(hammer.centre, scale3(hammer.normal, -1.5))],
    {color: 0xcd9d61, width: 1.35});
  const headFrame: Frame3 = {
    origin: hammer.centre, x: hammer.along, y: scale3(hammer.normal, -1), z: [0, 0, 1],
  };
  solidBox(g, project, eye, headFrame, scale3(hammerHalfSize, -1), hammerHalfSize,
    [0x6b5141, 0x59483c, 0x9e7b57], {color: outline, width: 1.5});
  for (const offset of [-8.5, 8.5]) {
    const band = scale3(hammer.normal, offset);
    const facePoint = (x: number) => add3(add3(hammer.centre, scale3(hammer.along, x)), add3(band, [0, 0, -13.1]));
    path3(g, project, [facePoint(-9), facePoint(9)], {color: 0xb29971, width: 1.4, alpha: .8});
  }

  for (const [i, arm] of pose.arms.entries()) {
    const [x, y] = project(arm.hand);
    const handTone = i === 0 ? 0xb9805e : skinLight;
    g.roundRect(x - 9, y - 7, 18, 14.5, 5.5).fill(handTone)
      .stroke({color: outline, width: 1.55, join: 'round'});
    g.moveTo(x + 1.3, y - 5).quadraticCurveTo(x + 6, y - 4, x + 6.4, y + 2)
      .moveTo(x + 1.3, y + 1).lineTo(x + 5.6, y + 3.8).stroke({color: skinShadow, width: 1.05, cap: 'round'});
  }
}

function paintDebris(g: Graphics, project: Project3, pose: StoneYardPose) {
  // Visible dust rolls out from the tip. Smaller chips stay visible on the
  // work face after the lighter material has dispersed.
  for (const puff of [...pose.dust].sort((a, b) => b.point[2] - a.point[2])) {
    const radius = puff.radius * perspectiveScale(puff.point[2], pose.camera);
    const [x, y] = project(puff.point);
    g.ellipse(x, y, radius * 1.22, radius * .62).fill({color: 0xd7c1a2, alpha: puff.alpha});
    g.ellipse(x - radius * .23, y + radius * .15, radius * .83, radius * .47)
      .fill({color: 0xf4dfb9, alpha: puff.alpha * .61});
  }
  for (const chip of [...pose.chips].sort((a, b) => b.point[2] - a.point[2])) {
    const [x, y] = project(chip.point);
    const radius = chip.size * perspectiveScale(chip.point[2], pose.camera);
    const aspect = chip.landed ? .38 : .68;
    const polygon: Point2[] = [[-1, .12], [-.15, -.8], [.84, -.5], [.62, .64], [-.36, .71]];
    const c = Math.cos(chip.angle), s = Math.sin(chip.angle);
    g.poly(polygon.flatMap(([u, v]) => [x + (c * u - s * v) * radius, y + (s * u + c * v) * radius * aspect]))
      .fill(chip.landed ? 0xc3ae89 : 0xdcba80).stroke({color: 0x82654c, width: .82});
  }
}

export const stoneYardScene: SceneDefinition<StoneYardPose, Graphics> = {
  settings: stoneYardSettings,
  pose: stoneYardPose,
  createDrawing(root) {
    const g = new Graphics();
    root.addChild(g);
    return g;
  },
  draw(g, pose) {
    const {camera} = pose;
    const project: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y ?? 0, camera.z];
    g.clear();
    paintStoneYard(g, project);
    groundMark(g, project, -37, 44, 194, 54, 0x705e4a, .16);
    groundMark(g, project, 57, 22, 86, 43, 0x655545, .15);
    for (const {sole} of pose.legs) groundMark(g, project, sole[0] + 3, sole[2], 29, 14, 0x685543, .3);
    paintStone(g, project, eye);
    paintWorker(g, project, pose);
    paintTools(g, project, eye, pose);
    paintDebris(g, project, pose);
  },
};
