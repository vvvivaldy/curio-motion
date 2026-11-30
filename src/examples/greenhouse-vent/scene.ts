import {Graphics} from 'pixi.js';
import {pointInFrame3, yawFrame3} from '../../core/frame3';
import {projectPerspective} from '../../core/perspective';
import type {Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {floorMark, paintBackgroundPerson, paintPersonHand, type PersonStyle} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {bench, centre, greenhousePose, traySize, vent, type GreenhousePose} from './motion';
import {greenhouseVentSettings} from './settings';

type Material = readonly [front: number, side: number, top: number];
const world = yawFrame3([0, 0, 0], 0);
const iron: Material = [0x738c72, 0x566f60, 0xa9b391];
const timber: Material = [0xb4885e, 0x8d6b52, 0xd9b47d];
const clay: Material = [0xa06b4c, 0x86583f, 0xc18f63];
const trim = {color: 0x655747, width: 1.45};
const gardenerStyle: PersonStyle = {
  coat: 0xbe8859, lining: 0x8b6048, apron: 0x647d65,
  skin: 0xd49b73, trousers: 0x625447, hat: 0x526a5a, scarf: 0xb96c53,
};

function paintRoom(g: Graphics, p: Project3, eye: Vec3, {opening}: GreenhousePose) {
  const fill = (pts: Vec3[], color: number, alpha = 1) => face(g, p, pts, {color, alpha});
  const line = (pts: Vec3[], color: number, width: number) => path3(g, p, pts, {color, width});
  const wall = (z: number, pts: [number, number][], color: number) =>
    fill(pts.map(([x, y]) => [x, y, z]), color);
  const ground = (pts: [number, number][], color: number) => fill(pts.map(([x, z]) => [x, 0, z]), color);
  const box = (lo: Vec3, hi: Vec3, m: Material) => solidBox(g, p, eye, world, lo, hi, m);

  g.rect(0, 0, 960, 540).fill(0xe0dfc4);
  wall(940, [[-1400, 0], [-1400, 192], [-880, 251], [-624, 216], [-372, 270],
    [-53, 218], [236, 252], [508, 202], [840, 262], [1400, 238], [1400, 0]], 0xb7c4a2);
  wall(755, [[-1300, 0], [-1300, 152], [-852, 197], [-620, 163], [-441, 185],
    [-202, 139], [51, 172], [218, 142], [471, 172], [738, 160], [1150, 197], [1300, 177],
    [1300, 0]], 0x9cac8b);
  const {hinge: [left, top, depth], width, depth: drop} = vent;
  const right = left + width;
  const bottom = top - drop;
  const z = 431;
  // Exterior shade is beyond the end of the sash sweep. The rear glazing has a real cut-out.
  const shadeZ = 551;
  const shadeScale = (shadeZ - eye[2]) / (z - eye[2]);
  const shade = (x: number, y: number): [number, number] =>
    [eye[0] + (x - eye[0]) * shadeScale, eye[1] + (y - eye[1]) * shadeScale];
  wall(shadeZ, [shade(left - 5, bottom - 5), shade(right + 5, bottom - 5),
    shade(right + 5, top + 5), shade(left - 5, top + 5)], 0x688a79);
  wall(shadeZ - 1, [shade(left - 5, bottom - 4), shade(right + 5, bottom - 4),
    shade(right + 5, bottom + 20), shade(left - 5, bottom + 20)], 0x8fa68b);
  const gable = (x: number) => 375 - x * 118 / 407;
  wall(z, [[-735, 0], [left, 0], [left, gable(left)], [0, 375], [-407, 257], [-735, 257]], 0xb8c8a9);
  wall(z, [[right, 0], [735, 0], [735, 257], [407, 257], [right, gable(right)]], 0xb8c8a9);
  wall(z, [[left, 0], [right, 0], [right, bottom], [left, bottom]], 0xb8c8a9);
  wall(z, [[left, top], [right, top], [right, gable(right)], [left, gable(left)]], 0xb8c8a9);
  const hill = (x: number) => 149 + (x - 77) * 18 / 386;
  const hillAtSill = 77 + (bottom - 149) * 386 / 18;
  wall(z - 1, [[-735, 79], [left, 79], [left, hill(left)], [77, 149],
    [-157, 174], [-386, 144], [-735, 157]], 0xa8bb9d);
  wall(z - 1, [[right, 79], [735, 79], [735, 147], [463, 167], [right, hill(right)]], 0xa8bb9d);
  wall(z - 1, [[left, 79], [right, 79], [right, bottom], [hillAtSill, bottom],
    [left, hill(left)]], 0xa8bb9d);
  wall(z - 1, [[-735, 107], [-735, 134], [735, 134], [735, 107]], 0x9bae91);
  wall(z - 2, [[-735, 0], [735, 0], [735, 65], [-735, 65]], 0xa5a38a);
  for (const x of [-385, -191, 2, 183, 410, 595]) box([x - 3, 0, 424], [x + 5, 255, 433], iron);
  box([-735, 58, 423], [735, 70, 436], iron);
  box([-694, 244, 419], [left - 7, 256, 435], iron);
  box([right + 7, 244, 419], [694, 256, 435], iron);

  // Outer side panes and roof converge on the rear wall; all beams use the same camera.
  fill([[-533, 0, -145], [-393, 0, 422], [-393, 255, 422], [-533, 288, -145]], 0x7e9b85, .65);
  fill([[533, 0, -145], [413, 0, 422], [413, 255, 422], [533, 288, -145]], 0x88a28b, .66);
  fill([[-533, 288, -145], [-393, 254, 422], [0, 372, 429], [0, 418, -195]], 0xd8dcc0, .74);
  fill([[0, 418, -195], [0, 372, 429], [413, 254, 422], [533, 288, -145]], 0xd0d9ba, .76);
  for (const rz of [418, 258, 84]) {
    const eave = 254 + (418 - rz) * .058;
    const ridgeline = 372 + (418 - rz) * .076;
    const x = 394 + (418 - rz) * .246;
    line([[-x, eave, rz], [0, ridgeline, rz], [x, eave, rz]], 0x748b73, 5);
    line([[-x, eave + 4, rz], [0, ridgeline + 4, rz], [x, eave + 4, rz]], 0xc3c9a7, 1.7);
  }
  line([[-393, 253, 424], [-540, 291, -162]], 0x638174, 6);
  line([[413, 253, 424], [540, 291, -162]], 0x617b6c, 6);
  line([[0, 371, 424], [0, 417, -185]], 0x708a70, 6);
  line([[-188, 309, 423], [-280, 354, -170]], 0x9caa87, 3);
  line([[205, 313, 423], [284, 353, -170]], 0x99aa87, 3);

  ground([[-1100, -343], [1100, -343], [1100, 431], [-1100, 431]], 0xc5b28a);
  ground([[-205, -340], [143, -340], [272, 203], [104, 432], [-87, 432], [-315, 158]], 0xd0bb91);
  ground([[-1100, 353], [1100, 353], [1100, 431], [-1100, 431]], 0xb0a688);
  const rows = [-328, -219, -128, -46, 42, 149, 245, 346, 431];
  rows.slice(0, -1).forEach((near, i) => {
    const far = rows[i + 1];
    line([[-1100, .2, far], [1100, .2, far]], 0xb4a380, .95);
    for (let x = -980 + (i % 2) * 71; x < 1000; x += 152) {
      line([[x, .2, near], [x, .2, far]], 0xb5a482, .9);
    }
  });

  const local: Project3 = point => p(pointInFrame3(opening.leaf, point));
  const sash = (lo: Vec3, hi: Vec3) => solidBox(g, p, eye, opening.leaf, lo, hi, iron);
  face(g, local, [[3, -drop + 4, 1], [width - 3, -drop + 4, 1], [width - 3, -3, 1], [3, -3, 1]],
    0xc5d2ad);
  face(g, local, [[16, -13, 0], [74, -13, 0], [125, -drop + 12, 0], [99, -drop + 12, 0]],
    0xdce5c4);
  sash([0, -drop, -2], [width, -drop + 5, 3]);
  sash([0, -drop, -2], [6, -6, 3]);
  sash([width - 6, -drop, -2], [width, -6, 3]);
  for (const x of [width / 3, width * 2 / 3]) sash([x - 2, -drop, -1], [x + 2, -6, 3]);
  for (const x of [15, width - 15]) sash([x - 4, -7, -1], [x + 4, 0, 1]);
  sash([width * .51 - 9, -drop + 3, -5], [width * .51 + 9, -drop + 7, -1]);
  // Jambs and stops are in front of the moving sash, with the stops solely on the room side.
  box([left - 8, bottom - 7, depth - 4], [left - 2, top + 7, depth + 4], iron);
  box([right + 2, bottom - 7, depth - 4], [right + 8, top + 7, depth + 4], iron);
  box([left - 9, bottom - 8, depth - 6], [right + 9, bottom - 1, depth + 3], iron);
  box([left - 8, top + 3, depth - 5], [right + 8, top + 12, depth + 5], iron);
  wall(depth - 5, [[left - 4, top - 2], [right + 4, top - 2], [right + 4, top + 5],
    [left - 4, top + 5]], 0x687f6a);
  wall(depth - 5, [[left - 4, bottom - 1], [left + 1, bottom - 1], [left + 1, top + 3],
    [left - 4, top + 3]], 0x687f6a);
  wall(depth - 5, [[right - 1, bottom - 1], [right + 4, bottom - 1], [right + 4, top + 3],
    [right - 1, top + 3]], 0x687f6a);
  for (const [x, y, zPin] of opening.pins) line([[x - 4, y, zPin - 5], [x + 4, y, zPin - 5]], 0xc4aa76, 3);

  // Side benches and propagation pots establish the middle depth.
  for (const [x0, x1, z0, z1] of [[-451, -287, 138, 343], [287, 479, 131, 338]]) {
    box([x0, 65, z0], [x1, 75, z1], timber);
    for (const x of [x0 + 11, x1 - 19]) for (const zz of [z0 + 10, z1 - 16]) {
      box([x, 0, zz], [x + 9, 65, zz + 9], iron);
    }
    for (const [i, offset] of [37, 78, 121, 153].entries()) {
      const x = x0 + offset;
      const zz = z1 - 22 - i * 16;
      box([x - 8, 75, zz - 9], [x + 10, 91, zz + 9], clay);
      paintSprout(g, p, [x + 1, 90, zz], 24 + i * 3, i % 2 === 0);
    }
  }
  box([-469, 0, 65], [-457, 283, 77], iron);
  box([464, 0, 67], [476, 283, 79], iron);
}

function paintSprout(g: Graphics, p: Project3, [x, y, z]: Vec3, h: number, pale: boolean) {
  path3(g, p, [[x, y, z], [x - 1, y + h * .54, z], [x + 3, y + h, z]],
    {color: 0x687b4b, width: 1.35});
  for (const [side, level] of [[-1, .35], [1, .58], [-1, .79]]) {
    const a = y + h * level;
    g.moveTo(...p([x, a, z]))
      .quadraticCurveTo(...p([x + side * 13, a + 2, z]), ...p([x + side * 10, a + 8, z]))
      .quadraticCurveTo(...p([x + side * 2, a + 8, z]), ...p([x, a, z])).closePath()
      .fill(pale ? 0x9aa857 : 0x718d49);
  }
}

function paintBench(g: Graphics, p: Project3, eye: Vec3) {
  const {left, right, near, far, top} = bench;
  const box = (lo: Vec3, hi: Vec3) => solidBox(g, p, eye, world, lo, hi, timber, trim);
  floorMark(g, p, [32, 0, -75], 124, 50, 0x827352, .23);
  for (const x of [left + 11, right - 25]) for (const z of [far - 15, near + 9]) {
    box([x, 0, z], [x + 14, top - 11, z + 12]);
  }
  box([left + 9, 22, -94], [right - 10, 31, -54]);
  box([left, top - 12, near], [right, top, far]);
  for (const z of [near + 16, near + 40, far - 11]) {
    path3(g, p, [[left + 1, top, z], [right - 2, top, z]],
      {color: 0xad8b61, width: .95, alpha: .78});
  }
}

function paintTray(g: Graphics, p: Project3, eye: Vec3, [x, y, z]: Vec3) {
  const {halfWidth: w, halfDepth: d, height: h} = traySize;
  solidBox(g, p, eye, world, [x - w, y, z - d], [x + w, y + h, z + d], clay, trim);
  face(g, p, [[x - w + 3, y + h, z - d + 3], [x + w - 3, y + h, z - d + 3],
    [x + w - 3, y + h, z + d - 3], [x - w + 3, y + h, z + d - 3]], 0x655241);
  for (const zz of [z + 10, z - 7]) for (const [i, offset] of [-15, 0, 15].entries()) {
    paintSprout(g, p, [x + offset, y + h - 1, zz], 12 + (i * 3 + (zz > z ? 7 : 1)) % 9, zz > z);
  }
  path3(g, p, [[x - w + 2, y + h - 2, z - d - .1], [x + w - 2, y + h - 2, z - d - .1]],
    {color: 0xe2a675, width: 1.3});
}

export const greenhouseVentScene: SceneDefinition<GreenhousePose, Graphics> = {
  settings: greenhouseVentSettings,
  pose: greenhousePose,
  createDrawing: root => root.addChild(new Graphics()),
  draw(g, pose) {
    g.clear();
    const {camera, gardener, tray, withdraw} = pose;
    const p: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintRoom(g, p, eye, pose);
    paintBench(g, p, eye);
    for (const foot of gardener.stance.feet) floorMark(g, p, foot.point, 21, 9, 0x756347, .31);
    paintBackgroundPerson(g, p, gardener, gardenerStyle);
    paintTray(g, p, eye, tray);
    if (withdraw < 1) paintPersonHand(g, p, gardener, gardenerStyle, 1);
  },
};
