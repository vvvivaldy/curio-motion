import {Graphics} from 'pixi.js';
import {add3, pointInFrame3, yawFrame3} from '../../core/frame3';
import {perspectiveScale, projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {tween} from '../../core/time';
import {floorMark, paintBackgroundPerson, type PersonStyle} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {canopyHalfSpan, gateBeats, gateBounds, rainStationPose, reader, receiverCentre, receiverFrame, trolley, type RainStationPose} from './motion';
import {paintRainStation} from './site';
import {drawDispatcher} from './dispatch';
import {rainStationSettings} from './settings';

const centre: Point2 = [480, 177];
const fixed = yawFrame3([0, 0, 0], 0);
const metal = {color: 0x3b5156, width: 1.25};
const amber: PersonStyle = {coat: 0xc58e57, lining: 0x8d684b, trousers: 0x544c4b, skin: 0xd19a75, hat: 0x715a4b, scarf: 0x8d5d4b};
const green: PersonStyle = {coat: 0x7a8973, lining: 0x5f7063, trousers: 0x4d5955, skin: 0xc08d6f, hat: 0x52665c, scarf: 0xc2a576};
const plum: PersonStyle = {coat: 0x887780, lining: 0x685c67, trousers: 0x535461, skin: 0xb68169, hat: 0x635b65, scarf: 0x99845f};

function drawRain(g: Graphics, p: Project3, time: number) {
  for (let i = 0; i < 71; i++) {
    const depth = 408 + (i % 7) * 29;
    const phase = ((i * 61) % 247 + time * (276 + (i % 4) * 40)) % 248;
    const y = 240 - phase;
    if (y < 0) continue;
    const x = -550 + (i * 179) % 1090 + phase * .13;
    const length = 12 + (i % 4) * 4;
    const alpha = (.29 + (i % 5) * .075) *
      tween(phase, 0, 28) * (1 - tween(phase, 209, 247));
    path3(g, p, [[x - 3.1, y + length, depth], [x, y, depth]],
      {color: 0xc2d3d1, width: .8 + (i % 3) * .18, alpha});
  }
}

function drawTrolley(g: Graphics, p: Project3, eye: Vec3, camera: RainStationPose['camera']) {
  const {left, right, near, far} = trolley;
  floorMark(g, p, [(left + right) / 2, 0, (near + far) / 2], 61, 31, 0x3f5c5f, .23);
  for (const z of [far - 5, near + 4]) for (const x of [left + 13, right - 13]) {
    const [sx, sy] = p([x, 8, z]);
    const scale = perspectiveScale(z, camera);
    g.circle(sx, sy, 8 * scale).fill(0x405356).stroke({color: 0x3a4a4a, width: 1.15});
    g.circle(sx, sy, 3 * scale).fill(0x6d7972);
  }
  solidBox(g, p, eye, fixed, [left, 15, near], [right, 23, far], [0x658080, 0x465f65, 0x91a192], metal);
  const load = (lo: Vec3, hi: Vec3, tint: number) =>
    solidBox(g, p, eye, fixed, lo, hi, [tint, 0x645e50, 0xaf9b78], {color: 0x565850, width: 1.22});
  load([left + 6, 23, near + 5], [left + 50, 56, far - 4], 0x8f8168);
  load([left + 51, 23, near + 9], [right - 9, 48, far - 6], 0x8c8b6d);
  load([left + 15, 56, near + 9], [left + 41, 68, near + 28], 0xa69576);
  path3(g, p, [[right - 6, 21, near + 4], [right - 5, 71, near + 4], [right - 5, 72, far - 3], [right - 6, 21, far - 3]],
    {color: 0x4c666b, width: 4.7});
  path3(g, p, [[right - 5, 72, near + 5], [right - 5, 72, far - 4]], {color: 0x9aa399, width: 1.3});
  path3(g, p, [[left + 30, 23, near + 4], [left + 30, 56, near + 4]], {color: 0xc8b28d, width: 2.1});
}

function drawHinge(g: Graphics, p: Project3, eye: Vec3, pose: RainStationPose) {
  const at: Project3 = point => p(pointInFrame3(pose.gate, point));
  solidBox(g, p, eye, pose.gate, gateBounds.bar.lo, gateBounds.bar.hi,
    [0xb69262, 0x9c7457, 0xd2b385], metal);
  path3(g, at, [[0, 5, 18], [0, 5, reader.width - 6]], {color: 0xe8c797, width: 1.2});
  path3(g, at, [[0, 4.5, reader.width - 13], [0, 4.5, reader.width - 3]],
    {color: 0xa75e50, width: 2.45});
  solidBox(g, p, eye, pose.gate, gateBounds.coupling.lo, gateBounds.coupling.hi,
    [0x74908f, 0x526f74, 0x9daea0], metal);

  solidBox(g, p, eye, fixed, gateBounds.mount.lo, gateBounds.mount.hi,
    [0x60797b, 0x4e676a, 0x8b9f92], metal);
  const ring = (i: number, height: number, radius = 9.5): Vec3 => {
    const angle = i * Math.PI / 12;
    return add3(pose.gate.origin, [Math.cos(angle) * radius, height, Math.sin(angle) * radius]);
  };
  for (let i = 0; i < 24; i++) {
    const a = ring(i, 0), b = ring(i + 1, 0);
    const [x,,z] = pose.gate.origin;
    if ((a[0] + b[0] - 2 * x) * (eye[0] - x) + (a[2] + b[2] - 2 * z) * (eye[2] - z) <= 0) continue;
    face(g, p, [ring(i, -9), ring(i + 1, -9), ring(i + 1, 7), ring(i, 7)], i < 12 ? 0x50686e : 0x476368);
  }
  face(g, p, Array.from({length: 24}, (_, i) => ring(i, 7)), 0x9dab9d, metal);
  face(g, p, Array.from({length: 24}, (_, i) => ring(i, 7.25, 4.5)), 0x5d7779);
  g.circle(...p(add3(pose.gate.origin, [0, 7.35, 0])), 1.65).fill(0xc4ccae);
}

function drawGate(g: Graphics, p: Project3, eye: Vec3, pose: RainStationPose) {
  const [x, y, z] = reader.tap;
  floorMark(g, p, [x + 10, 0, z - 11], 42, 22, 0x405a5d, .27);
  drawHinge(g, p, eye, pose);
  drawCard(g, p, pose.card);
  solidBox(g, p, eye, fixed, gateBounds.body.lo, gateBounds.body.hi,
    [0x6f8583, 0x567078, 0x8e9c90], metal);
  solidBox(g, p, eye, fixed, gateBounds.cap.lo, gateBounds.cap.hi,
    [0x425d64, 0x526970, 0x78908a], metal);
  const base: Vec3[] = [[x - 10, y + .16, z - 7], [x + 10, y + .16, z - 7],
    [x + 10, y + .16, z + 3], [x - 10, y + .16, z + 3]];
  face(g, p, base, pose.approved ? 0x91c48d : 0xd3aa6b);
  const [sx, sy] = p([x, 94, z - 24]);
  g.roundRect(sx - 8, sy - 4.1, 16, 8.2, 2).fill(0x395961);
  g.circle(sx, sy, 3.15).fill(pose.approved ? 0xc0e499 : 0xefb766);
  if (pose.approved) {
    const alpha = 1 - tween(pose.time, gateBeats.tap + .1, gateBeats.tap + .67);
    g.circle(sx, sy, 5.8).fill({color: 0xc8e5a5, alpha: alpha * .34});
  }
  path3(g, p, [[x - 8, 19, z - 23], [x - 8, 75, z - 23]], {color: 0xa6b6a5, width: 1.3, alpha: .7});
}

function drawReceiverPost(g: Graphics, p: Project3, eye: Vec3) {
  const [x,,z] = receiverCentre;
  floorMark(g, p, [x, 0, z], 16, 14, 0x4c6466, .20);
  solidBox(g, p, eye, receiverFrame, gateBounds.receiver.lo, gateBounds.receiver.hi,
    [0x839590, 0x6b8585, 0x9aa99c], metal);
}

function drawUmbrella(g: Graphics, p: Project3, {hand, crown, left}: RainStationPose['umbrella'], pole: boolean) {
  if (pole) {
    path3(g, p, [add3(hand, [-3, -5, 0]), add3(hand, [-4, -11, 0]), add3(hand, [0, -11, 0]), hand, crown],
      {color: 0x344b51, width: 2.4});
    return;
  }
  const at = (u: number, y: number, z = 0): Point2 => p(add3(crown, [u * canopyHalfSpan, y, z]));
  const endpoint = p(left);
  g.moveTo(...endpoint).bezierCurveTo(...at(-.94, -6), ...at(-.61, 0), ...at(-.04, 4))
    .bezierCurveTo(...at(.56, 6), ...at(.94, -5), ...at(1, -17))
    .quadraticCurveTo(...at(.76, -12), ...at(.54, -17))
    .quadraticCurveTo(...at(.28, -11), ...at(.02, -16))
    .quadraticCurveTo(...at(-.22, -11), ...at(-.48, -17))
    .quadraticCurveTo(...at(-.75, -11), ...endpoint).closePath().fill(0x4d8588)
    .stroke({color: 0x324e57, width: 1.6, join: 'round'});
  g.moveTo(...at(-.04, 3)).quadraticCurveTo(...at(-.52, -3), ...at(-.49, -16))
    .moveTo(...at(-.04, 3)).quadraticCurveTo(...at(.21, -6), ...at(.02, -16))
    .moveTo(...at(0, 4)).quadraticCurveTo(...at(.57, -4), ...at(.54, -17))
    .stroke({color: 0x88aaab, width: 1.15, alpha: .75});
  g.circle(...at(0, 5), 1.8).fill(0x415d64);
}

function drawCard(g: Graphics, p: Project3, card: RainStationPose['card']) {
  if (card.active < .08) return;
  const tip = card.tip;
  const points: Vec3[] = [tip, add3(tip, [0, 9.6, 2.3]), add3(tip, [-18, 12.1, 5.3]), add3(tip, [-18, 2.5, 3])];
  face(g, p, points, 0xf2d5a6, {color: 0x415056, width: 1.2});
  path3(g, p, [add3(tip, [-15, 8, 4.8]), add3(tip, [-3, 6.3, 2.6])],
    {color: 0x548484, width: 1.65});
}

function drawDrops(g: Graphics, p: Project3, drops: RainStationPose['drops']) {
  for (const {point, land, age} of drops) {
    if (land) {
      floorMark(g, p, point, 3 + age * 28, 2 + age * 15, 0xaed5d3, .59 * (1 - age / .31));
    } else {
      path3(g, p, [point, add3(point, [-1.1, 4.8 + age * 7, 0])], {color: 0xc1e7e2, width: 1.45, alpha: .88});
    }
  }
}

export const rainStationScene: SceneDefinition<RainStationPose, Graphics> = {
  settings: rainStationSettings,
  pose: rainStationPose,
  createDrawing: root => root.addChild(new Graphics()),
  draw(g, pose) {
    g.clear();
    const {camera, detour, follower, main} = pose;
    const p: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintRainStation(g, p, eye, 'far', pose.dispatch.train);
    drawRain(g, p, pose.time);
    for (const person of [detour, follower, main]) {
      floorMark(g, p, person.stance.root, 41, 15, 0x4b6568, .24);
      for (const foot of person.stance.feet) if (foot.planted) floorMark(g, p, foot.point, 17, 7, 0x415c5c, .27);
    }
    paintBackgroundPerson(g, p, detour, plum);
    drawTrolley(g, p, eye, camera);
    drawReceiverPost(g, p, eye);
    paintBackgroundPerson(g, p, follower, green);
    drawUmbrella(g, p, pose.umbrella, true);
    paintBackgroundPerson(g, p, main, amber);
    drawUmbrella(g, p, pose.umbrella, false);
    drawGate(g, p, eye, pose);
    drawDrops(g, p, pose.drops);
    drawDispatcher(g, p, camera, pose.dispatch);
    paintRainStation(g, p, eye, 'near');
  },
};
