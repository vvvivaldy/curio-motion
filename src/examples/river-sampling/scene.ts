import {Graphics, type Container} from 'pixi.js';
import {yawFrame3, pointInFrame3} from '../../core/frame3';
import {limbShape} from '../../core/limb';
import {projectPerspective} from '../../core/perspective';
import type {Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {floorMark} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {centre, cylinderHeight, cylinderRadius, lens, riverSamplingPose, seat, toWorld,
  workerScale, type RiverSamplingPose} from './motion';
import {riverSamplingSettings} from './settings';

type Material = readonly [front: number, side: number, top: number];
const world = yawFrame3([0, 0, 0], 0);
const trim = 0x334946;
const ink = {color: trim, width: 1.35};
const beam: Material = [0x537671, 0x355452, 0x79918a];
const oak: Material = [0xac8159, 0x815e49, 0xd5ac79];
const masonry: Material = [0xb4a68d, 0x928870, 0xcdbc99];
const darkSteel: Material = [0x506660, 0x3e5554, 0x6a8076];
const tin: Material = [0x7d9486, 0x56746c, 0xb7bc9b];
const postX = 25;
const glazingZ = 405;
export const riverLandmarks: readonly Vec3[] = [
  [postX, 171, -120], [294, 72, 90], [438, 160, 520],
];

function horizontalRing(x: number, y: number, z: number, rx: number, rz = rx) {
  return Array.from({length: 24}, (_, i): Vec3 => {
    const angle = i * Math.PI / 12;
    return [x + rx * Math.cos(angle), y, z + rz * Math.sin(angle)];
  });
}

function stationPainter(g: Graphics, p: Project3, eye: Vec3) {
  return {
    box: (lo: Vec3, hi: Vec3, material: Material, outlined = false) =>
      solidBox(g, p, eye, world, lo, hi, material, outlined ? ink : undefined),
    fill: (vertices: Vec3[], color: number, alpha = 1) => face(g, p, vertices, {color, alpha}),
    line: (vertices: Vec3[], color: number, width: number, alpha = 1) =>
      path3(g, p, vertices, {color, width, alpha}),
  };
}

function paintRiver(g: Graphics, p: Project3, eye: Vec3) {
  const {box, fill, line} = stationPainter(g, p, eye);
  g.rect(0, 0, 960, 540).fill(0xd7dcd0);
  const relief = (z: number, points: [number, number][], color: number) =>
    fill([...points.map(([x, y]): Vec3 => [x, y, z]), [points.at(-1)![0], 8, z], [points[0][0], 8, z]], color);
  relief(1210, [[-1730, 196], [-1300, 201], [-968, 223], [-745, 215], [-388, 245],
    [-64, 227], [247, 234], [630, 202], [1030, 227], [1720, 210]], 0xa2b4a1);
  relief(960, [[-1640, 147], [-1140, 166], [-823, 153], [-527, 194], [-304, 181], [-22, 185],
    [274, 177], [650, 191], [1140, 151], [1530, 172]], 0x7f9e92);
  fill([[-1800, 42, 995], [1810, 42, 995], [1620, 42, 319], [-1640, 42, 319]], 0x83a6a2);
  for (const [x, z, width] of [[-586, 549, 144], [-362, 598, 99], [-688, 629, 161], [-218, 685, 138],
    [51, 604, 102], [289, 712, 160], [-561, 739, 104], [-66, 458, 153], [-455, 494, 182]]) {
    line([[x, 43, z], [x + width * .58, 43, z - 2], [x + width, 43, z]], 0xc4d2ba, 1.4, .58);
  }
  box([406, 31, 518], [476, 160, 545], [0x8c9c8b, 0x728a80, 0xa4ad93]);
  box([399, 156, 520], [481, 164, 548], [0x688577, 0x567769, 0xa2b298]);
  line([[402, 162, 519.8], [477, 162, 519.8]], 0xb9c0a3, 1.15);
  line([[437, 67, 517.8], [437, 148, 517.8]], 0x738b80, 1);
  for (const x of [-747, -628]) box([x, 41, 472], [x + 12, 118, 489], darkSteel);
  line([[-746, 100, 476], [-694, 90, 490], [-617, 100, 477]], 0x708d81, 2);
}

function paintStation(g: Graphics, p: Project3, eye: Vec3) {
  const {box, fill, line} = stationPainter(g, p, eye);
  // Fixed glazing is tinted over the river. Each reflection ends inside one pane.
  const posts = [-114, 142, 402, 664];
  for (const [i, x] of posts.slice(0, -1).entries()) {
    const r = posts[i + 1];
    fill([[x, 85, glazingZ], [r, 85, glazingZ], [r, 313, glazingZ], [x, 313, glazingZ]], 0xc3d5c7, .37);
    fill([[x + 34, 305, 404], [x + 55, 305, 404], [x + 170, 179, 404], [x + 160, 171, 404]],
      0xe9e9cf, .35);
    box([x + 11, 90, 395], [r - 8, 96, 404], tin);
  }
  box([-122, 0, 391], [760, 86, 421], masonry);
  for (const [i, y] of [15, 44, 71].entries()) {
    line([[-121, y, 390.8], [759, y, 390.8]], 0x8f8e79, 1.1, .66);
    for (let x = -46 + i * 41; x < 760; x += 133) {
      line([[x, y, 390.7], [x, y + 15, 390.7]], 0x8f8e79, 1, .65);
    }
  }
  box([-130, 80, 373], [768, 89, 428], masonry);
  box([-122, 308, 392], [767, 324, 420], beam);
  for (const x of posts) {
    box([x - 5, 85, 390], [x + 8, 320, 415], beam);
    box([x - 9, 91, 386], [x + 12, 110, 391], tin);
    box([x - 9, 287, 386], [x + 12, 301, 391], tin);
    for (const y of [96, 105, 294]) g.circle(...p([x + 1, y, 385.8]), 1.25).fill(trim);
  }
  box([-728, 57, 354], [-129, 68, 366], beam);
  for (const x of [-702, -528, -352, -172]) box([x, 0, 352], [x + 9, 68, 367], beam);

  fill([[-1360, 0, -500], [1670, 0, -500], [1580, 0, 370], [-1450, 0, 370]], 0xc7b99b);
  fill([[-1100, 0, -350], [72, 0, -350], [-151, 0, 369], [-819, 0, 369]], 0xd7c8a9, .8);
  fill([[-1400, 0, 369], [1580, 0, 369], [1530, 0, 322], [-1400, 0, 322]], 0x998e77, .23);
  const rows = [-445, -240, -100, 35, 155, 267, 367];
  for (const [i, z] of rows.slice(1).entries()) {
    line([[-1300, .1, z], [1520, .1, z]], 0x9e967f, 1.05, .72);
    for (let x = -1170 + i % 2 * 87; x < 1460; x += 166) {
      line([[x, .1, rows[i]], [x, .1, z]], 0x9e967f, .9, .63);
    }
  }

  fill([[-322, 317, 412], [931, 317, 412], [945, 365, -155], [-452, 365, -155]], 0x959b8a);
  fill([[-322, 317, 411], [-85, 317, 411], [-178, 365, -154], [-451, 365, -154]], 0xa9aa93);
  for (const x of [-314, -67, 180, 427, 674]) {
    line([[x, 317, 407], [x - 118, 362, -147]], 0x5e7972, 4.5);
    line([[x + 4, 319, 407], [x - 113, 365, -147]], 0xaeb4a0, 1.2);
  }
  box([-462, 363, -129], [985, 407, -117], [0xa1a48e, 0x7d8a7e, 0xb9baa0]);
  for (let x = -410; x < 980; x += 167) {
    line([[x, 367, -129.2], [x, 405, -129.2]], 0x788a7b, 1.15, .81);
  }
  box([-470, 403, -133], [995, 409, -116], [0x839183, 0x607a72, 0xbfc2a8]);
  box([-476, 338, -135], [1000, 365, -115], beam, true);
  line([[-476, 363, -135.2], [1000, 363, -135.2]], 0xa5ad91, 1.5);
}

function paintCounter(g: Graphics, p: Project3, eye: Vec3, accepted: boolean) {
  const {box, line} = stationPainter(g, p, eye);
  floorMark(g, p, [267, 0, 97], 114, 66, 0x736d59, .25);
  for (const x of [180, 347]) for (const z of [38, 135]) {
    box([x, 0, z], [x + 16, 95, z + 12], darkSteel, true);
    box([x - 2, 0, z - 2], [x + 18, 5, z + 14], tin);
  }
  box([184, 20, 52], [361, 81, 142], [0x9c7657, 0x715747, 0xbd956d], true);
  box([181, 56, 49], [360, 77, 54], oak, true);
  box([181, 27, 49], [360, 52, 54], oak, true);
  for (const y of [38, 65]) {
    box([252, y, 44], [289, y + 4, 52], darkSteel);
    for (const x of [249, 292]) g.circle(...p([x, y + 2, 48.8]), 1.5).fill(0x5f5a46);
  }
  box([165, 88, 30], [381, seat[1], 154], oak, true);
  for (const z of [46, 75, 120, 146]) line([[171, 105.05, z], [375, 105.05, z]], 0xa17e58, .92, .74);
  line([[168, 101, 29.8], [376, 101, 29.8]], 0xefc99b, 1.6);
  line([[178, 105.1, 119], [247, 105.1, 117], [280, 105.1, 118]], 0xe9cb9b, 1.35);
  box([290, 67, 88], [299, 74, 91], tin);
  g.circle(...p(riverLandmarks[1]), 1.6).fill(0xdbc38d);
  box([312, 105, 115], [354, 124, 146], darkSteel, true);
  box([319, 124, 120], [350, 147, 144], beam, true);
  const [x, y] = p([334, 136, 119.8]);
  g.roundRect(x - 9, y - 5, 18, 10, 2).fill(0x263e3a);
  g.circle(x + 4, y, 2.7).fill(accepted ? 0xe2d684 : 0x827b62);
  if (accepted) g.circle(x + 4, y, 4.2).stroke({color: 0xe8dc8e, alpha: .36, width: 1});
  const [sx, sy, sz] = seat;
  face(g, p, horizontalRing(sx, sy + .1, sz, 20, 17), 0x758377);
  face(g, p, horizontalRing(sx, sy + .2, sz, 16, 13.5), 0x364e48);
  for (const dx of [-17, 17]) g.circle(...p([sx + dx, sy + .3, sz]), 1.2).fill(0xd2c39a);
}

function paintCylinder(g: Graphics, p: Project3, eye: Vec3, [x, y, z]: Vec3) {
  const walls = (bottom: number, top: number, radius: number, colors: readonly number[]) => {
    const lo = horizontalRing(x, y + bottom, z, radius);
    const hi = horizontalRing(x, y + top, z, radius);
    const camera = Math.atan2(eye[2] - z, eye[0] - x);
    hi.forEach((point, i) => {
      const angle = (i + .5) * Math.PI / 12;
      if (Math.cos(angle - camera) <= .03) return;
      const next = (i + 1) % hi.length;
      const index = Math.min(2, Math.floor((1 - Math.cos(angle + 1.99)) * 1.5));
      face(g, p, [lo[i], lo[next], hi[next], point], colors[index]);
    });
  };
  walls(0, 6, cylinderRadius, [0x37534f, 0x49625c, 0x3a504b]);
  walls(5, cylinderHeight - 6, cylinderRadius, [0x59857e, 0x48736d, 0x39635e]);
  walls(cylinderHeight - 7, cylinderHeight, cylinderRadius + 1.2, [0xd4ad62, 0xb59256, 0x9b7d4d]);
  face(g, p, horizontalRing(x, y + cylinderHeight, z, cylinderRadius + 1.2), 0xdac486, ink);
  face(g, p, horizontalRing(x, y + cylinderHeight + .1, z, 7.3), 0x8d8259);
  face(g, p, [[x - 7, y + 12, z - 11.3], [x + 6, y + 12, z - 11.8],
    [x + 6, y + 24, z - 11.8], [x - 7, y + 24, z - 11.3]], 0xd3cda9);
  path3(g, p, [[x - 4, y + 16, z - 12.6], [x + 3, y + 16, z - 12.6]], {color: 0x788575, width: 1});
}

const worker = {coat: 0xae724d, far: 0x845d4c, cloth: 0x45675f, dark: 0x3b5551,
  light: 0xe3aa6a, trousers: 0x59645b, boots: 0x485655, skin: 0xba8867, hood: 0x666d4e, glove: 0xe5bd81};

function paintWorker(g: Graphics, p: Project3, {person}: RiverSamplingPose) {
  const point = (v: Vec3) => p(toWorld(v));
  const size = workerScale * (point(person.stance.root)[1] -
    point([person.stance.root[0], person.stance.root[1] + 1 / workerScale, person.stance.root[2]])[1]);
  const limb = (a: Vec3, b: Vec3, c: Vec3, widths: readonly [number, number, number], color: number) => {
    const {contour} = limbShape(point(a), point(b), point(c),
      [widths[0] * size, widths[1] * size, widths[2] * size], {jointSmoothing: .63});
    g.moveTo(...contour.start);
    for (const curve of contour.curves) g.bezierCurveTo(...curve.c1, ...curve.c2, ...curve.to);
    g.closePath().fill(color).stroke({...ink, join: 'round'});
  };
  const at = (u: number, y: number): Vec3 => person.body(9.2, y, u);
  const flat = (points: [number, number][], color: number, outlined = false) =>
    face(g, point, points.map(([u, y]) => at(u, y)), color, outlined ? ink : undefined);
  const seam = (points: [number, number][], color: number, width: number) =>
    path3(g, point, points.map(([u, y]) => at(u, y)), {color, width});

  for (const i of [0, 1]) {
    const {foot, hip, knee, ankle} = person.legs[i];
    limb(hip, knee, ankle, [18.5, 15, 11], i ? worker.trousers : 0x475953);
    const boot = yawFrame3(foot.point, foot.heading);
    const outline: [number, number][] = [[-11, 0], [17, 0], [21, 3], [19, 7], [10, 9], [5, 16], [-9, 16], [-13, 7]];
    face(g, point, outline.map(([x, y]) => pointInFrame3(boot, [4.5, y, x])), worker.boots, ink);
    if (i) path3(g, point, [pointInFrame3(boot, [4.6, 4, -10]), pointInFrame3(boot, [4.6, 4, 18])],
      {color: 0xa1a188, width: 1.25});
  }

  const farArm = person.limbs[0];
  limb(farArm.shoulder, farArm.elbow, farArm.hand, [14, 11.8, 9], worker.far);
  g.circle(...point(farArm.hand), 4.5 * size).fill(worker.glove).stroke(ink);

  flat([[-21, 75], [-23, 106], [-20, 124], [-14, 137], [0, 139], [16, 133], [20, 113],
    [20, 90], [14, 71], [-8, 68]], worker.coat, true);
  flat([[-22, 106], [-21, 122], [-12, 136], [-3, 137], [-7, 117], [-9, 101], [-7, 76], [-20, 76]], worker.far);
  flat([[-20, 84], [18, 87], [17, 81], [-20, 78]], worker.light);
  seam([[-10, 130], [-6, 118], [-8, 93]], 0xe5a26c, 1.25);
  flat([[2, 111], [15, 111], [13, 99], [2, 98]], worker.cloth, true);
  seam([[3, 108], [13, 108]], 0xa1a489, 1.1);

  flat([[-9, 130], [-7, 145], [8, 152], [14, 146], [10, 132]], worker.cloth, true);
  flat([[-15, 151], [-18, 167], [-12, 177], [1, 182], [13, 176], [15, 165],
    [22, 159], [17, 155], [16, 148], [8, 143], [-4, 144]], worker.skin, true);
  flat([[-19, 154], [-22, 166], [-17, 181], [-7, 187], [4, 189], [13, 184],
    [17, 177], [24, 173], [23, 169], [3, 170], [-5, 163], [-10, 155]], worker.hood, true);
  seam([[-17, 169], [-11, 179], [0, 184], [11, 181]], 0xa6a374, 1.15);
  g.circle(...point(at(12.5, 162)), 1.28).fill(trim);
  g.moveTo(...point(at(15, 151))).lineTo(...point(at(10, 150))).stroke({color: trim, width: .9});

  const nearArm = person.limbs[1];
  limb(nearArm.shoulder, nearArm.elbow, nearArm.hand, [18.3, 15, 10.4], worker.coat);
  const seamAt = (t: number): Vec3 => [
    nearArm.elbow[0] + (nearArm.hand[0] - nearArm.elbow[0]) * t,
    nearArm.elbow[1] + (nearArm.hand[1] - nearArm.elbow[1]) * t,
    nearArm.elbow[2] + (nearArm.hand[2] - nearArm.elbow[2]) * t,
  ];
  path3(g, point, [seamAt(.42), seamAt(.81)], {color: worker.light, width: 2.1, alpha: .8});
}

function paintGrip(g: Graphics, p: Project3, {person, closed}: RiverSamplingPose) {
  const [x, y, z] = toWorld(person.limbs[1].hand);
  const spread = (1 - closed) * 3;
  const near: Vec3[] = [[x - 5, y + 6, z - 3], [x + 4, y + 7, z - 4], [x + 11, y + 3 + spread, z - 4],
    [x + 11, y - 2 - spread, z - 4], [x + 5, y - 6, z - 4], [x - 5, y - 5, z - 3]];
  face(g, p, near, worker.glove, ink);
  path3(g, p, [[x + 2, y + 2, z - 4.1], [x + 8, y + 1, z - 4.1]], {color: 0xa17851, width: 1.05});
}

function paintForeground(g: Graphics, p: Project3, eye: Vec3) {
  const {box, line} = stationPainter(g, p, eye);
  box([postX - 18, 0, -141], [postX + 18, 9, -98], darkSteel, true);
  box([postX - 12, 7, -128], [postX + 12, 352, -108], beam, true);
  box([postX - 15, 149, -132], [postX + 15, 184, -121], tin, true);
  box([postX - 14, 324, -131], [postX + 15, 338, -110], tin, true);
  for (const y of [155, 178, 331]) g.circle(...p([postX + 7, y, -132.2]), 1.55).fill(0xd6c493);
  line([[postX - 8, 13, -128.3], [postX - 8, 322, -128.3]], 0x83a094, 1.35);
  // Survey plate retained as a fixed near-depth proof point during the drive.
  g.circle(...p(riverLandmarks[0]), 1.1).fill(0xcbbd8c);
}

function createDrawing(root: Container) {
  const art = new Graphics();
  root.addChild(art);
  return art;
}

export const riverSamplingScene: SceneDefinition<RiverSamplingPose, Graphics> = {
  settings: riverSamplingSettings,
  pose: riverSamplingPose,
  createDrawing,
  draw(g, pose) {
    g.clear();
    const camera = {...lens, x: pose.cameraX};
    const p: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintRiver(g, p, eye);
    paintStation(g, p, eye);
    for (const leg of pose.person.legs) {
      floorMark(g, p, toWorld(leg.foot.point), 17, 10, 0x5a5d51, leg.foot.planted ? .28 : .13);
    }
    floorMark(g, p, toWorld(pose.person.stance.root), 30, 18, 0x727060, .19);
    paintCounter(g, p, eye, pose.accepted);
    paintWorker(g, p, pose);
    paintCylinder(g, p, eye, pose.cylinder);
    paintGrip(g, p, pose);
    paintForeground(g, p, eye);
  },
};

export function riverLandmarkPixels(cameraX: number) {
  const camera = {...lens, x: cameraX};
  return riverLandmarks.map(point => projectPerspective(point, camera, centre));
}
