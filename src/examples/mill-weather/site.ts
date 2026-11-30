import type { Graphics } from 'pixi.js';
import { yawFrame3 } from '../../core/frame3';
import type { Vec3 } from '../../core/spatial';
import { face, path3, solidBox, type Project3 } from '../rigid-study-art';

type Palette = readonly [front: number, side: number, top: number];

export function paintMillSite(g: Graphics, project: Project3, eye: Vec3, pass: 'far' | 'near'): void {
  const fill = (points: Vec3[], color: number) => face(g, project, points, color);
  const path = (points: Vec3[], color: number, width = 1) =>
    path3(g, project, points, { color, width });
  const elevation = (points: [number, number][], z: number, color: number) =>
    fill(points.map(([x, y]) => [x, y, z]), color);
  const ground = (points: [number, number][], color: number) =>
    fill(points.map(([x, z]) => [x, 0, z]), color);
  const section = (points: Vec3[], color: number) => {
    const projected = points.map(project);
    const [a, b, c] = projected;
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) {
      g.poly(projected.flat()).fill(color);
    }
  };
  const world = yawFrame3([0, 0, 0], 0);
  const box = (lo: Vec3, hi: Vec3, colors: Palette) =>
    solidBox(g, project, eye, world, lo, hi, colors);

  const rock = (x: number, z: number, width: number, h: number, depth: number) => {
    const a: Vec3 = [x - width * 0.56, 0, z - depth * 0.41];
    const b: Vec3 = [x + width * 0.39, 0, z - depth * 0.49];
    const c: Vec3 = [x + width * 0.49, 0, z + depth * 0.34];
    const d: Vec3 = [x - width * 0.32, 0, z + depth * 0.5];
    const ridge: Vec3 = [x - width * 0.18, h, z + depth * 0.16];
    const tip: Vec3 = [x + width * 0.21, h * 0.71, z - depth * 0.16];
    fill([a, b, c, d], 0x79765b);
    section([a, b, tip, ridge], 0x9b9680);
    section([b, c, tip], 0x7e7f71);
    section([c, d, ridge, tip], 0xb4aa8d);
    section([d, a, ridge], 0x8a8a75);
    path([a, ridge, tip], 0xb5ab94, 0.8);
  };

  const reeds = (x: number, z: number, height: number) => {
    for (const [offset, bend, scale, color] of [
      [-9, -15, 0.7, 0x7c8053], [-2, -9, 1, 0x61754f], [5, 13, 0.9, 0x66784e],
      [12, 19, 0.65, 0x8b905a], [2, 0, 0.78, 0x9a985d],
    ]) {
      const base = x + offset;
      const top = height * scale;
      fill([[base - 1.6, 0, z], [base + 2.6, 0, z], [base + bend * 0.4 + 2.1, top * 0.53, z],
        [base + bend, top, z], [base + bend * 0.55 - 1.5, top * 0.62, z]], color);
    }
  };

  if (pass === 'near') {
    ground([[-1600, -470], [1600, -470], [1600, -106], [-1600, -106]], 0x898360);
    ground([[-1600, -123], [-410, -123], [-298, -117], [-136, -132], [49, -125],
      [196, -137], [384, -120], [547, -129], [1600, -127],
      [1600, -106], [-1600, -106]], 0xa69470);
    ground([[-840, -180], [-417, -158], [-291, -171], [-205, -197], [-482, -215]], 0x99936b);
    ground([[228, -198], [395, -159], [553, -168], [724, -151], [843, -213], [534, -224]], 0x999066);
    path([[-780, 0.15, -109], [-257, 0.15, -109], [-189, 0.15, -112]], 0xb7a77e, 1.4);
    path([[217, 0.15, -109], [376, 0.15, -111], [638, 0.15, -109]], 0xb7a77e, 1.3);

    rock(-270, -126, 70, 23, 37);
    rock(-318, -153, 47, 17, 32);
    reeds(-324, -159, 41);
    rock(273, -127, 47, 19, 35);
    rock(309, -152, 64, 27, 43);
    reeds(316, -167, 45);
    reeds(247, -132, 28);
    return;
  }

  g.rect(-24, -24, 1008, 588).fill(0xe6dec1);
  g.poly([-24, 73, 127, 57, 250, 65, 355, 94, 268, 106, 161, 95, -24, 110]).fill(0xeee5ca);
  g.poly([564, 74, 681, 47, 792, 51, 984, 27, 984, 56, 837, 76, 712, 69, 632, 86]).fill(0xeee6cc);

  // The contours behind the mill stay low beside the flag and the overhanging branch.
  elevation([[-1900, 0], [-1900, 252], [-1545, 306], [-1295, 298], [-1080, 346], [-812, 310],
    [-662, 314], [-435, 270], [-114, 278], [96, 250], [377, 298], [678, 264],
    [872, 301], [1207, 278], [1610, 327], [1900, 286], [1900, 0]], 1195, 0xbac1a0);
  elevation([[-1720, 0], [-1720, 211], [-1315, 246], [-1033, 222], [-787, 262],
    [-625, 231], [-432, 248], [-227, 197], [78, 220], [351, 200], [565, 240],
    [766, 210], [1150, 272], [1450, 235], [1720, 230], [1720, 0]], 935, 0xa9b492);
  ground([[-1700, 192], [1700, 192], [1700, 1100], [-1700, 1100]], 0x9ba07b);
  ground([[-1700, 192], [1700, 192], [1700, 231], [561, 237], [383, 227], [176, 239],
    [-38, 228], [-277, 249], [-565, 233], [-1700, 254]], 0xa99c75);
  path([[-1500, 0.3, 193], [-498, 0.3, 193], [-355, 0.3, 196], [-233, 0.3, 193],
    [85, 0.3, 194], [486, 0.3, 193], [1500, 0.3, 193]], 0x797b61, 1);

  const tree = (x: number, z: number, h: number, w: number, back: number, light: number) => {
    elevation([[x - 6, 0], [x + 3, h * 0.72], [x + 13, 0]], z, 0x7b8263);
    elevation([[x - w * 0.61, h * 0.2], [x - w * 0.73, h * 0.49], [x - w * 0.52, h * 0.67],
      [x - w * 0.36, h * 0.72], [x - w * 0.19, h * 0.92], [x + w * 0.05, h], [x + w * 0.37, h * 0.9],
      [x + w * 0.45, h * 0.72], [x + w * 0.65, h * 0.64], [x + w * 0.53, h * 0.31],
      [x + w * 0.32, h * 0.17], [x - w * 0.25, h * 0.13]], z, back);
    elevation([[x - w * 0.49, h * 0.66], [x - w * 0.36, h * 0.72], [x - w * 0.19, h * 0.92],
      [x + w * 0.05, h], [x + w * 0.31, h * 0.88], [x + w * 0.22, h * 0.64],
      [x - w * 0.09, h * 0.59], [x - w * 0.33, h * 0.44]], z - 1, light);
  };
  tree(-458, 483, 199, 142, 0x8e9f7a, 0x9da884);
  tree(-585, 397, 159, 120, 0x829574, 0x96a482);
  tree(-457, 354, 137, 126, 0x7f9270, 0x8d9e7b);
  tree(536, 513, 242, 154, 0x869a75, 0x98a581);
  tree(679, 467, 194, 138, 0x819473, 0x93a07f);
  ground([[-692, 286], [-463, 269], [-304, 284], [-205, 303], [-417, 313]], 0xa4a581);
  ground([[322, 220], [567, 229], [715, 259], [581, 288], [387, 268]], 0xb5a480);
  reeds(-650, 223, 28);
  reeds(-564, 238, 19);
  rock(-553, 221, 39, 9, 27);
  reeds(498, 247, 29);
  rock(477, 224, 49, 14, 37);

  const plaster: Palette = [0xd9c8a3, 0xb4ad8c, 0xd7c5a1];
  const masonry: Palette = [0xb2a78b, 0x948e76, 0xbdb091];
  // The side bay is set back and the main sill rests entirely on the far bank.
  box([329, 0, 306], [474, 156, 439], [0xc9bc9a, 0xa9a082, 0xc4b595]);
  fill([[316, 153, 284], [476, 153, 284], [477, 195, 428], [317, 195, 428]], 0x857760);
  for (const z of [312, 345, 378, 410]) {
    const y = 153 + (z - 284) * 42 / 144;
    path([[346, y, z], [477, y, z]], 0xa59072, 1);
  }
  box([33, 0, 212], [380, 87, 407], masonry);
  box([33, 87, 212], [380, 260, 407], plaster);

  const eave = 258;
  const ridgeY = 346;
  const axis = 198;
  const rear = 431;
  section([[15, eave, 197], [axis, ridgeY, 197], [axis, ridgeY, rear], [15, eave, rear]], 0x8f7864);
  section([[axis, ridgeY, 197], [398, eave, 197], [398, eave, rear], [axis, ridgeY, rear]], 0xa08166);
  elevation([[27, eave], [axis, 335], [385, eave]], 210, 0xcab18e);
  elevation([[12, eave - 3], [axis, ridgeY], [401, eave - 3], [388, eave - 10],
    [axis, ridgeY - 11], [24, eave - 10]], 194, 0x6a594a);
  path([[17, eave, 192], [axis, ridgeY + 1, 192], [397, eave, 192]], 0xab8b69, 2.3);
  elevation([[38, 247], [376, 247], [376, 257], [38, 257]], 210, 0x806b52);
  elevation([[186, 272], [205, 272], [205, 317], [186, 317]], 208, 0x8e785b);
  elevation([[190, 276], [201, 276], [201, 312], [190, 312]], 207, 0x62716a);
  for (const x of [115, 132, 149, 233, 250, 267]) {
    const y = 335 - Math.abs(x - axis) * 0.41;
    path([[x, 261, 208], [x, y - 5, 208]], 0xb49b77, 1);
  }
  elevation([[39, 93], [375, 93], [375, 104], [39, 104]], 210, 0xa99876);
  for (const x of [37, 167, 373]) {
    elevation([[x, 104], [x + 8, 104], [x + 8, 248], [x, 248]], 210, 0x8e785c);
  }
  path([[46, 236, 209], [83, 247, 209], [162, 246, 209]], 0xb39a76, 1.4);
  path([[47, 113, 209], [88, 143, 209]], 0xa38c6c, 3);
  path([[371, 112, 209], [340, 140, 209]], 0xa38c6c, 3);

  const window = (left: number, lower: number, w: number, h: number) => {
    const right = left + w;
    const top = lower + h;
    elevation([[left - 5, lower - 3], [right + 5, lower - 3], [right + 5, top + 5],
      [left - 5, top + 5]], 209, 0x937b5c);
    elevation([[left, lower], [right, lower], [right, top], [left, top]], 207, 0x536962);
    elevation([[left + 3, top - 3], [right - 3, top - 3], [left + 3, lower + 17]], 206, 0x788778);
    path([[left + w / 2, lower, 206], [left + w / 2, top, 206]], 0xb2a282, 1.5);
    path([[left, lower + h * 0.56, 206], [right, lower + h * 0.56, 206]], 0xb2a282, 1.4);
    box([left - 8, lower - 6, 201], [right + 8, lower - 1, 213], [0x8a765c, 0x806f58, 0xbcaa84]);
  };
  window(90, 163, 54, 55);
  window(293, 161, 55, 56);

  // The wheel shaft meets a recessed bearing on the wall, centred on the given axis.
  elevation([[33, 0], [105, 0], [101, 87], [33, 87]], 211, 0xa39b81);
  for (const [i, y] of [17, 34, 51, 69, 85].entries()) {
    path([[34, y, 210], [379, y, 210]], 0x988c70, 0.9);
    for (let x = 121 + (i % 2) * 21; x < 376; x += 44) {
      path([[x, y - 15, 210], [x, y, 210]], 0x978b70, 0.85);
    }
  }
  const [bearingX, bearingY] = project([56, 68, 211]);
  const [rimX, rimY] = project([72, 82, 211]);
  g.ellipse(bearingX, bearingY, rimX - bearingX, bearingY - rimY).fill(0x746c56);
  g.ellipse(bearingX, bearingY, (rimX - bearingX) * 0.43, (bearingY - rimY) * 0.5).fill(0x494d43);

  // A tall loading door and stone threshold break up the front without competing with the wheel.
  elevation([[199, 3], [274, 3], [274, 135], [253, 147], [221, 147], [199, 135]], 208, 0x8d7759);
  elevation([[207, 3], [267, 3], [267, 132], [250, 141], [223, 141], [207, 132]], 207, 0x627168);
  for (const x of [216, 227, 238, 249, 260]) {
    path([[x, 9, 206], [x, 133, 206]], 0x52635b, 0.9);
  }
  path([[210, 37, 205], [264, 37, 205]], 0x939179, 2);
  path([[211, 49, 205], [264, 108, 205]], 0x7f8773, 2.3);
  box([198, 0, 199], [275, 7, 214], [0x8f876f, 0x817d68, 0xb6a988]);
}
