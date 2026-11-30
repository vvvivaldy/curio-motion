import type { Graphics } from 'pixi.js';
import { yawFrame3 } from '../../core/frame3';
import type { Vec3 } from '../../core/spatial';
import { face, path3, solidBox, type Project3 } from '../rigid-study-art';

type Palette = readonly [front: number, side: number, top: number];

export function paintRainStation(
  g: Graphics,
  project: Project3,
  eye: Vec3,
  pass: 'far' | 'near',
  trainOffset = 0,
): void {
  const fill = (points: Vec3[], color: number, alpha = 1) =>
    face(g, project, points, { color, alpha });
  const line = (points: Vec3[], color: number, width = 1, alpha = 1) =>
    path3(g, project, points, { color, width, alpha });
  const wall = (points: [number, number][], z: number, color: number, alpha = 1) =>
    fill(points.map(([x, y]) => [x, y, z]), color, alpha);
  const ground = (points: [number, number][], color: number, alpha = 1) =>
    fill(points.map(([x, z]) => [x, 0, z]), color, alpha);
  const world = yawFrame3([0, 0, 0], 0);
  const box = (lo: Vec3, hi: Vec3, colors: Palette) =>
    solidBox(g, project, eye, world, lo, hi, colors);

  const column = (x: number, z: number, height: number, width: number, palette: Palette) => {
    box([x, 0, z], [x + width, height, z + width], palette);
    box([x - 5, 0, z - 4], [x + width + 5, 18, z + width + 4],
      [0x526268, 0x44565d, 0x82918d]);
    box([x - 2, height - 13, z - 3], [x + width + 2, height, z + width + 3],
      [0x637474, 0x4f6267, 0x88938b]);
    line([[x + 3, 19, z - 1], [x + 3, height - 14, z - 1]], 0x91a09a, 1.35, 0.62);
  };

  if (pass === 'near') {
    // Shallow returns at the edges frame the platform while the central opening stays clear.
    ground([[-910, -250], [-405, -250], [-405, -123], [-910, -121]], 0x526168, 0.36);
    ground([[415, -240], [910, -240], [910, -122], [415, -133]], 0x526168, 0.36);
    line([[-900, 0.2, -122], [-407, 0.2, -122]], 0xb1aa8d, 1.3, 0.55);
    line([[415, 0.2, -132], [910, 0.2, -124]], 0xb1aa8d, 1.3, 0.55);
    column(-459, -3, 309, 30, [0x465b60, 0x374d56, 0x7b8b87]);
    column(442, -7, 310, 30, [0x50666a, 0x3e535b, 0x7b8b87]);
    return;
  }

  g.rect(-30, -30, 1020, 600).fill(0xaebabb);
  // The town and the outer platform sit several hundred units beyond the covered exit.
  wall([[-1620, 0], [-1620, 265], [-1300, 279], [-1140, 254], [-936, 288],
    [-672, 268], [-520, 236], [-340, 259], [-109, 226], [138, 250],
    [418, 235], [646, 269], [891, 251], [1030, 289], [1620, 257], [1620, 0]], 1420, 0x9dadae);
  wall([[-1320, 0], [-1320, 205], [-1032, 205], [-1032, 178], [-744, 178],
    [-744, 233], [-493, 233], [-493, 193], [-237, 193], [-237, 216],
    [12, 216], [12, 184], [343, 184], [343, 239], [612, 239],
    [612, 194], [818, 194], [818, 218], [1320, 218], [1320, 0]], 1030, 0x8fa1a4);
  ground([[-1500, 358], [1500, 358], [1500, 1390], [-1500, 1390]], 0x849a9d);
  ground([[-1500, 492], [1500, 492], [1500, 701], [-1500, 701]], 0x657b81);
  for (const z of [482, 501, 546, 572]) {
    line([[-1500, 0.4, z], [1500, 0.4, z]], z === 482 ? 0xb1b6a1 : 0x536b73, 1, 0.76);
  }
  wall([[-1140, 220], [1140, 220], [1140, 232], [-1140, 232]], 754, 0x738d92);
  for (const x of [-874, -499, 224, 531, 891]) {
    wall([[x, 0], [x + 10, 0], [x + 10, 224], [x, 224]], 754, 0x7c9398);
  }

  // Keep the entire train on one world-space X offset.
  const trainZ = 637;
  const projectTrain: Project3 = ([x, y, z]) => project([x + trainOffset, y, z]);
  const trainWall = (points: [number, number][], z: number, color: number, alpha = 1) =>
    face(g, projectTrain, points.map(([x, y]) => [x, y, z]), { color, alpha });
  trainWall([[-886, 25], [-910, 47], [-910, 144], [-891, 176], [-809, 194], [823, 194],
    [858, 179], [878, 155], [878, 47], [858, 25]], trainZ, 0x829c9f);
  trainWall([[-900, 52], [870, 52], [870, 110], [-900, 110]], trainZ - 1, 0x788f95);
  trainWall([[-902, 114], [872, 114], [872, 119], [-902, 119]], trainZ - 1, 0xa7aea0);
  trainWall([[-886, 177], [855, 177], [826, 190], [-810, 190]], trainZ - 1, 0x98acac);
  for (const x of [-729, -592, -342, -205, 55, 192, 445, 582, 720]) {
    trainWall([[x, 117], [x + 92, 117], [x + 100, 126], [x + 100, 158],
      [x + 93, 165], [x + 8, 165], [x, 158]], trainZ - 2, 0x647e86);
    trainWall([[x + 10, 151], [x + 91, 151], [x + 91, 160], [x + 12, 160]],
      trainZ - 3, 0xa0aaa0, 0.64);
  }
  for (const x of [-469, -77, 320]) {
    trainWall([[x, 48], [x + 70, 48], [x + 70, 166], [x, 166]], trainZ - 3, 0x768e93);
    path3(g, projectTrain, [[x + 35, 51, trainZ - 4], [x + 35, 164, trainZ - 4]],
      { color: 0x687f88, width: 1, alpha: 1 });
    trainWall([[x + 8, 115], [x + 27, 115], [x + 27, 151], [x + 8, 151]], trainZ - 4, 0x697f86);
    trainWall([[x + 43, 115], [x + 62, 115], [x + 62, 151], [x + 43, 151]], trainZ - 4, 0x697f86);
  }

  // The tiles reach the gutter at the back of the shelter. Light falls in broad broken patches.
  ground([[-1400, -460], [1400, -460], [1400, 358], [-1400, 358]], 0x768482);
  ground([[-1390, 284], [1390, 284], [1390, 358], [-1390, 358]], 0x82918b);
  ground([[-1375, 334], [1375, 334], [1375, 347], [-1375, 347]], 0xa6a68e);
  ground([[-1375, 347], [1375, 347], [1375, 358], [-1375, 358]], 0x526970);
  ground([[-499, -118], [-141, -145], [3, -70], [-58, 1], [78, 82], [-51, 117],
    [-210, 94], [-351, 151], [-536, 101]], 0x9da191, 0.6);
  ground([[-415, -103], [-206, -128], [-123, -96], [-169, -45],
    [-131, 4], [-249, 56], [-382, 38], [-484, -15]], 0xb2aa8a, 0.68);
  ground([[103, 53], [386, 15], [510, 45], [465, 97], [580, 155], [414, 218],
    [254, 184], [117, 223], [63, 174], [171, 122]], 0xa2aaa0, 0.61);
  ground([[332, -141], [644, -146], [689, -96], [547, -66], [384, -83], [205, -47]],
    0xa19d83, 0.47);
  ground([[-132, 252], [120, 239], [304, 257], [290, 289], [113, 293], [-38, 281], [-225, 295]],
    0xa9b1a0, 0.32);
  const tileRows = [-423, -320, -224, -117, -12, 97, 203, 284, 334];
  for (let row = 0; row < tileRows.length - 1; row++) {
    const near = tileRows[row];
    const far = tileRows[row + 1];
    line([[-1450, 0.15, near], [1450, 0.15, near]], 0x52676a, 0.85, 0.47);
    for (let x = -1058 + (row % 2) * 75; x < 1140; x += 155) {
      line([[x, 0.15, near], [x, 0.15, far]], 0x53696b, 0.85, 0.43);
    }
  }
  for (const [x, z, length] of [[-332, -27, 102], [-286, 37, 70], [-354, -96, 77],
    [334, 101, 115], [218, 169, 86], [158, 270, 69]]) {
    line([[x, 0.25, z], [x + length, 0.25, z]], 0xcebf9c, 1.15, 0.47);
  }
  line([[-1220, 0.3, 343], [1220, 0.3, 343]], 0xbcc0ac, 1.45, 0.76);

  // The roof underside converges on a thick header at the sheltered side of the opening.
  fill([[-790, 319, -277], [790, 319, -277], [640, 271, 344], [-640, 271, 344]], 0x536b6c);
  fill([[-611, 317, -272], [-82, 317, -272], [-20, 305, -84], [-510, 305, -84]], 0x596e6e);
  line([[-646, 315, -245], [-568, 305, -89]], 0x405a5f, 5);
  line([[-38, 315, -245], [-34, 305, -89]], 0x405a5f, 5);
  line([[648, 315, -245], [593, 305, -89]], 0x405a5f, 5);
  fill([[-686, 302, -80], [-352, 302, -80], [-270, 272, 341], [-575, 272, 341]], 0x607473);
  fill([[402, 302, -80], [692, 302, -80], [574, 272, 341], [328, 272, 341]], 0x617571);
  for (const [frontX, backX] of [[-568, -489], [-338, -280], [-34, -32], [272, 241], [593, 509]]) {
    line([[frontX, 305, -89], [backX, 271, 344]], 0x405a5f, 5);
    line([[frontX + 6, 304, -86], [backX + 6, 272, 340]], 0x7f8e83, 1.25, 0.66);
  }
  for (const z of [7, 177, 279]) {
    const height = 304 - (z + 89) * 33 / 433;
    line([[-707, height, z], [707, height, z]], 0x4b6467, 4);
    line([[-707, height - 2, z + 2], [707, height - 2, z + 2]], 0x718381, 1, 0.68);
  }
  box([-690, 251, 323], [690, 274, 351], [0x5a7071, 0x455d62, 0x82928b]);
  wall([[-690, 251], [690, 251], [690, 255], [-690, 255]], 322, 0x3e565b);
  line([[-680, 266, 321], [680, 266, 321]], 0x899a8e, 1.6, 0.76);

  // Side returns in front of the tracks make the rear plane read as an open sheltered exit.
  fill([[-697, 0, 104], [-510, 0, 349], [-510, 250, 349], [-697, 274, 104]], 0x657c7e);
  fill([[697, 0, 104], [516, 0, 349], [516, 250, 349], [697, 274, 104]], 0x647a7a);
  fill([[-701, 0, 99], [-510, 0, 349], [-510, 34, 349], [-701, 47, 99]], 0x526a70);
  fill([[701, 0, 99], [516, 0, 349], [516, 34, 349], [701, 47, 99]], 0x526a70);
  fill([[-610, 100, 220], [-530, 96, 342], [-530, 208, 342], [-610, 219, 220]], 0x849694);
  fill([[610, 100, 220], [537, 96, 342], [537, 208, 342], [610, 219, 220]], 0x829693);
  line([[-598, 111, 229], [-535, 200, 337]], 0xabb3a2, 1.7, 0.63);
  line([[598, 204, 229], [536, 202, 337]], 0xa1ae9e, 1.8, 0.53);

  const frame: Palette = [0x617879, 0x4b666a, 0x899991];
  column(-522, 319, 257, 25, frame);
  column(496, 319, 257, 25, frame);
  for (const [left, right] of [[-458, -319], [294, 433]]) {
    box([left, 249, 150], [right, 256, 161], [0x9b967c, 0x787d71, 0x7a8178]);
    wall([[left + 6, 248], [right - 6, 248], [right - 6, 251], [left + 6, 251]],
      149, 0xcbbb91);
  }

  // Small fixed point details belong to the extreme edges of the sheltered platform.
  const bench: Palette = [0x7e8375, 0x62716c, 0x9b9a81];
  box([-551, 32, 206], [-439, 39, 244], bench);
  box([-548, 0, 226], [-533, 32, 241], frame);
  box([-454, 0, 226], [-440, 32, 241], frame);
  box([-551, 51, 238], [-439, 59, 245], bench);
  box([-550, 30, 240], [-542, 54, 247], frame);
  box([-450, 30, 240], [-442, 54, 247], frame);
  box([444, 0, 270], [474, 47, 296], frame);
  box([442, 45, 269], [475, 50, 297], [0x798981, 0x607674, 0x96a092]);
  wall([[450, 36], [467, 36], [467, 40], [450, 40]], 269, 0x4c6369);
}
