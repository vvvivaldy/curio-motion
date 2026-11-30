import type {Graphics} from 'pixi.js';
import {yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';

type Material = readonly [front: number, side: number, top: number];
type Point = readonly [x: number, y: number];

const world = yawFrame3([0, 0, 0], 0);
const wallZ = 430;
const stone: Material = [0xb9ac92, 0xa99b83, 0xd6c6a9];
const frame: Material = [0x738779, 0x647568, 0xa6b19a];
const oak: Material = [0xa38b68, 0x88775e, 0xc6ac80];
const shelfUpright: Material = [0x7e856a, 0x6b745d, 0x9a9d80];

function plane(g: Graphics, p: Project3, z: number, points: readonly Point[], color: number, alpha = 1) {
  face(g, p, points.map(([x, y]) => [x, y, z]), {color, alpha});
}

function wallRectangle(g: Graphics, p: Project3, z: number, left: number, bottom: number,
  right: number, top: number, color: number) {
  plane(g, p, z, [[left, bottom], [right, bottom], [right, top], [left, top]], color);
}

function hill(g: Graphics, p: Project3, z: number, ridge: readonly Point[], color: number) {
  const [start, ...points] = ridge;
  const [last] = points.slice(-1);
  g.moveTo(...p([start[0], -700, z])).lineTo(...p([start[0], start[1], z]));
  points.slice(0, -1).forEach(([x, y], index) => {
    const [nextX, nextY] = points[index + 1];
    g.quadraticCurveTo(...p([x, y, z]), ...p([(x + nextX) / 2, (y + nextY) / 2, z]));
  });
  g.lineTo(...p([last[0], last[1], z])).lineTo(...p([last[0], -700, z])).closePath().fill(color);
}

function crown(g: Graphics, p: Project3, z: number, [x, y]: Point, rx: number, ry: number, color: number) {
  g.moveTo(...p([x - rx, y - ry * .11, z]))
    .bezierCurveTo(...p([x - rx, y + ry * .5, z]), ...p([x - rx * .44, y + ry, z]), ...p([x, y + ry, z]))
    .bezierCurveTo(...p([x + rx * .7, y + ry * 1.05, z]), ...p([x + rx, y + ry * .36, z]), ...p([x + rx, y, z]))
    .bezierCurveTo(...p([x + rx, y - ry * .58, z]), ...p([x + rx * .52, y - ry, z]), ...p([x - rx * .09, y - ry, z]))
    .bezierCurveTo(...p([x - rx * .72, y - ry, z]), ...p([x - rx, y - ry * .55, z]), ...p([x - rx, y - ry * .11, z]))
    .closePath().fill(color);
}

function paintGarden(g: Graphics, p: Project3) {
  wallRectangle(g, p, 1710, -1900, -750, 2600, 1300, 0xdfe8d7);
  hill(g, p, 1540, [[-1700, 256], [-620, 305], [-193, 366], [227, 272], [689, 305],
    [1230, 268], [1615, 287], [2560, 260]], 0xcad8bd);
  hill(g, p, 1330, [[-1600, 218], [-640, 227], [-275, 267], [139, 208], [520, 212],
    [1015, 226], [1545, 255], [2520, 212]], 0xbccdb0);
  hill(g, p, 1080, [[-1510, 151], [-600, 165], [-52, 172], [241, 121], [748, 117],
    [1082, 133], [1518, 151], [2280, 129]], 0xaebfa3);

  // The open centre of the orchard stays behind the pouring lane.
  for (const [x, y, rx, ry] of [[-397, 197, 131, 132], [-258, 228, 135, 150], [-115, 189, 111, 117]]) {
    crown(g, p, 960, [x, y], rx, ry, 0xa5bb9b);
  }
  plane(g, p, 904, [[-258, -55], [-232, -55], [-222, 204], [-234, 255], [-246, 184]], 0x98a78b);
  plane(g, p, 904, [[-229, 134], [-231, 169], [-122, 214], [-127, 200]], 0x98a78b);
  crown(g, p, 897, [-320, 244], 108, 91, 0x9cb490);
  crown(g, p, 897, [-192, 292], 124, 113, 0xa2ba95);
  crown(g, p, 896, [-103, 221], 103, 99, 0x9bb491);
  crown(g, p, 895, [-252, 195], 93, 72, 0xa5bd98);

  crown(g, p, 913, [1400, 182], 201, 122, 0xa8bc9d);
  crown(g, p, 900, [1550, 278], 152, 173, 0x9eb795);
  crown(g, p, 890, [1469, 216], 113, 139, 0xa7bf9b);
  hill(g, p, 861, [[-1210, 91], [-398, 101], [-163, 87], [112, 41], [749, 49],
    [1100, 60], [1390, 112], [1600, 107], [2240, 95]], 0xa4b99b);
}

// Each point belongs to the same chamfered opening and its splayed stone surround.
function windowOutline(left: number, right: number, bottom: number, top: number, bevel: number): Point[] {
  return [
    [left + bevel, bottom], [right - bevel, bottom],
    [right, bottom + bevel], [right, top - bevel],
    [right - bevel, top], [left + bevel, top],
    [left, top - bevel], [left, bottom + bevel],
  ];
}

function paintTransom(g: Graphics, p: Project3, eye: Vec3) {
  const left = 743;
  const right = 1019;
  const hingeY = 557;
  const hingeZ = 422;
  const sillY = 490;
  const sillZ = 397;
  const seat: Material = [0x9aa58e, 0x82917c, 0xb1baa2];
  const fitting: Material = [0xa9a183, 0x8c896f, 0xc1b697];
  const box = (lo: Vec3, hi: Vec3, material: Material) => solidBox(g, p, eye, world, lo, hi, material);

  // The fixed seat sits in the glazing. The lower rail of the hinged sash tips into the room.
  box([left - 8, hingeY - 4, 422], [right + 8, hingeY + 8, 430], seat);
  for (const x of [left - 6, right]) {
    box([x, 483, 422], [x + 6, hingeY, 430], seat);
  }
  box([left - 6, 481, 419], [right + 6, 487, 430], seat);
  path3(g, p, [[right - 5, 485, 418], [right - 5, 508, 412], [right - 5, 501, 401]],
    {color: 0x818b75, width: 2.1});

  const sash = (x: number, fraction: number): Vec3 =>
    [x, hingeY + (sillY - hingeY) * fraction, hingeZ + (sillZ - hingeZ) * fraction];
  const glass = [sash(left, 0), sash(right, 0), sash(right, 1), sash(left, 1)];
  face(g, p, glass, {color: 0xdce7d2, alpha: .43});
  face(g, p, [sash(left + 22, .06), sash(left + 45, .06), sash(left + 134, .87),
    sash(left + 120, .87)], {color: 0xf3efdb, alpha: .31});
  path3(g, p, [...glass, glass[0]], {color: 0x788d79, width: 3.25});
  path3(g, p, [sash(left + 2, .92), sash(right - 2, .92)], {color: 0xa9b59a, width: 1.1});
  for (const x of [left + 27, right - 27]) {
    box([x - 7, hingeY - 4, 417], [x + 7, hingeY + 4, 425], fitting);
    g.circle(...p([x, hingeY, 416.8]), 1.05).fill(0x777a67);
  }
  const pull = (left + right) / 2;
  path3(g, p, [[pull - 8, sillY + 6, sillZ - 1], [pull - 6, sillY + 1, sillZ - 4],
    [pull + 6, sillY + 1, sillZ - 4], [pull + 8, sillY + 6, sillZ - 1]], {color: 0x849078, width: 2});
}

function paintArchitecture(g: Graphics, p: Project3, eye: Vec3) {
  const outer = windowOutline(-179, 1176, 57, 612, 66);
  const inner = windowOutline(-151, 1148, 83, 581, 50);
  const plaster = 0xe6d7bc;
  const box = (lo: Vec3, hi: Vec3, color: Material) => solidBox(g, p, eye, world, lo, hi, color);
  // Mask the exterior with opaque architecture and finish the actual reveal.
  wallRectangle(g, p, wallZ, -1300, 0, 2200, 83, 0xbdb198);
  wallRectangle(g, p, wallZ, -1300, 83, -151, 581, plaster);
  wallRectangle(g, p, wallZ, 1148, 83, 2200, 581, plaster);
  wallRectangle(g, p, wallZ, -1300, 581, 2200, 1050, plaster);
  for (const [a, b, c] of [[0, 7, [-151, 83]], [1, 2, [1148, 83]], [3, 4, [1148, 581]],
    [5, 6, [-151, 581]]] as const) {
    plane(g, p, wallZ, [inner[a], inner[b], c], c[1] === 83 ? stone[0] : plaster);
  }

  // Thin tint and shaped reflections live on the window depth with the glass.
  plane(g, p, wallZ - 1, inner, 0xe8eee3, .12);
  plane(g, p, wallZ - 2, [[-121, 520], [-70, 552], [254, 207], [224, 190]], 0xf1efda, .20);
  plane(g, p, wallZ - 2, [[-82, 572], [-58, 572], [267, 217], [256, 213]], 0xf1efda, .23);
  plane(g, p, wallZ - 2, [[936, 580], [970, 580], [1138, 413], [1138, 390]], 0xf0efdc, .18);

  const trim = [0xa7a58b, 0xc3bca0, 0xbcb394, 0xb1ab91, 0xd0c3a6, 0xdbccae, 0xb7af93, 0xb9b196];
  outer.forEach((start, index) => {
    const next = (index + 1) % outer.length;
    face(g, p, [[...start, 412], [...outer[next], 412], [...inner[next], wallZ - 3],
      [...inner[index], wallZ - 3]], trim[index]);
  });
  inner.forEach((start, index) => {
    const next = inner[(index + 1) % inner.length];
    path3(g, p, [[...start, wallZ - 4], [...next, wallZ - 4]], {color: 0x748675, width: 2.1});
  });

  // Recessed crosspiece and substantial mullions are clear of the spout-to-soil view.
  paintTransom(g, p, eye);
  box([-151, 466, 413], [1148, 476, 429], [0x929f8b, 0x83927f, 0xb3bdab]);
  for (const x of [124, 1051]) {
    box([x, 81, 403], [x + 9, 582, 430], frame);
    path3(g, p, [[x + 2, 90, 402.8], [x + 2, 576, 402.8]], {color: 0xa7b39d, width: 1.2});
    box([x - 3, 456, 398], [x + 15, 481, 404], [0xb2a380, 0x8a866e, 0xc7b894]);
    for (const y of [461, 476]) g.circle(...p([x + 6, y, 397.7]), 1.1).fill(0x777867);
    box([x - 7, 86, 397], [x + 18, 96, 403], [0xa49f7f, 0x8c896e, 0xc0b28e]);
  }
  box([-200, 62, 388], [1194, 77, 431], stone);
  path3(g, p, [[-188, 70, 387.8], [1187, 70, 387.8]], {color: 0xd2c4a6, width: 1.6});

  // Staggered limestone courses join the slab at the room's floor level.
  for (const [index, y] of [6, 34, 60].entries()) {
    path3(g, p, [[-1250, y, 429.7], [2130, y, 429.7]], {color: 0xa79c85, width: 1.2});
    if (index === 2) continue;
    for (let x = -1420 + index * 118; x < 2150; x += 225) {
      path3(g, p, [[x, y, 429.5], [x, y + 26, 429.5]], {color: 0xa89d88, width: 1.1});
      path3(g, p, [[x + 10, y + 22, 429.3], [x + 124, y + 22, 429.3]], {color: 0xcbbfa5, width: 1.05});
    }
  }
}

function paintFloor(g: Graphics, p: Project3) {
  const slab = (points: readonly Point[], color: number, alpha = 1) =>
    face(g, p, points.map(([x, z]) => [x, 0, z]), {color, alpha});
  slab([[-1450, -675], [2100, -675], [2100, wallZ], [-1450, wallZ]], 0xd6c1a0);
  slab([[-167, 417], [685, 417], [954, -375], [-379, -375]], 0xe6cfaa, .57);
  slab([[-240, 428], [1230, 428], [1255, 388], [-255, 388]], 0x9c9078, .20);
  const seams = [-540, -305, -124, 22, 152, 287, wallZ];
  for (const [index, z] of seams.slice(1).entries()) {
    path3(g, p, [[-1450, 0, z], [2100, 0, z]], {color: 0xae9c81, width: 1, alpha: .59});
    for (let x = -1340 + (index % 2) * 91; x < 2100; x += 182) {
      path3(g, p, [[x, 0, seams[index]], [x, 0, z]], {color: 0xae9c81, width: .9, alpha: .54});
    }
  }
}

function paintShelf(g: Graphics, p: Project3, eye: Vec3) {
  const box = (lo: Vec3, hi: Vec3, color: Material) => solidBox(g, p, eye, world, lo, hi, color);
  face(g, p, [[-45, 0, 227], [198, 0, 227], [218, 0, 314], [-41, 0, 314]],
    {color: 0x877b64, alpha: .18});
  for (const x of [-31, 170]) {
    box([x, 0, 300], [x + 10, 202, 313], shelfUpright);
  }
  for (const y of [33, 110, 194]) {
    box([-39, y - 10, 237], [190, y, 316], oak);
    path3(g, p, [[-34, y - 3, 236.9], [185, y - 3, 236.9]], {color: 0xd2ba8f, width: 1.35});
  }
  box([-16, 33, 261], [77, 62, 309], [0xa99878, 0x948665, 0xb7aa89]);
  box([-21, 61, 258], [81, 66, 310], [0xb5a280, 0xa59775, 0xc8b993]);
  box([106, 33, 270], [164, 54, 307], [0x939d83, 0x7d896e, 0xaab498]);
  box([112, 54, 271], [161, 70, 307], [0xa6aa8e, 0x8b977e, 0xb8b99d]);
  box([56, 110, 261], [154, 130, 301], oak);
  path3(g, p, [[94, 123, 260.8], [117, 123, 260.8]], {color: 0x89785d, width: 2.25});
  path3(g, p, [[96, 124, 260.7], [115, 124, 260.7]], {color: 0xc2a97e, width: 1});
  path3(g, p, [[61, 119, 260.9], [149, 119, 260.9]], {color: 0x836f55, width: 1.05});
  const jar = (x: number, y: number, z: number, radius: number, height: number, front: number, lip: number) => {
    const top = y + height;
    const ellipse = (cy: number, r: number) => Array.from({length: 16}, (_, i): Vec3 => {
      const angle = i * Math.PI / 8;
      return [x + r * Math.cos(angle), cy, z + r * Math.sin(angle)];
    });
    const lower = ellipse(y, radius * .74);
    const upper = ellipse(top, radius);
    const angle = Math.atan2(eye[2] - z, eye[0] - x);
    upper.forEach((point, i) => {
      if (Math.cos((i + .5) * Math.PI / 8 - angle) <= .03) return;
      const j = (i + 1) % upper.length;
      face(g, p, [lower[i], lower[j], upper[j], point], front);
    });
    face(g, p, upper, lip);
    face(g, p, ellipse(top + .05, radius * .77), 0x7d6b54);
  };
  jar(21, 110, 273, 19, 22, 0x9aa58d, 0xb2bba3);
  jar(136, 194, 288, 16, 24, 0xb78d6e, 0xc79f7a);
  jar(43, 194, 266, 26, 30, 0xaf8a6c, 0xcdab85);
  const plantZ = 266;
  path3(g, p, [[43, 223, plantZ], [41, 250, plantZ], [48, 278, plantZ]], {color: 0x75896b, width: 1.6});
  path3(g, p, [[42, 227, plantZ], [26, 245, plantZ], [7, 255, plantZ]], {color: 0x75896b, width: 1.3});
  const leaf = ([x, y]: Point, [tipX, tipY]: Point, color: number) => {
    const dx = tipX - x;
    const dy = tipY - y;
    g.moveTo(...p([x, y, plantZ]))
      .bezierCurveTo(...p([x + dx * .3, y + dy * .35 + 12, plantZ + 6]),
        ...p([tipX - dx * .25, tipY + 7, plantZ + 4]), ...p([tipX, tipY, plantZ + 2]))
      .quadraticCurveTo(...p([x + dx * .58, y + dy * .4 - 7, plantZ - 4]), ...p([x, y, plantZ]))
      .closePath().fill(color);
  };
  leaf([26, 245], [-5, 259], 0x7f9670);
  leaf([47, 273], [73, 289], 0x738b67);
  leaf([41, 242], [75, 252], 0x8fa47a);
  leaf([43, 259], [23, 277], 0x889e76);
  for (const x of [-35, 174]) box([x, 0, 235], [x + 12, 195, 247], shelfUpright);
  for (const y of [27, 104, 188]) {
    for (const x of [-29, 180]) g.circle(...p([x, y, 234.8]), 1.1).fill(0xc7b78c);
  }
}

export function paintAmberGarden(exterior: Graphics, room: Graphics, p: Project3, eye: Vec3): void {
  exterior.clear();
  room.clear();
  paintGarden(exterior, p);
  paintFloor(room, p);
  paintArchitecture(room, p, eye);
  paintShelf(room, p, eye);
}
