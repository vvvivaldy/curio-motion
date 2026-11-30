import type {Graphics} from 'pixi.js';
import {yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';

const tabletop = 75;
const world = yawFrame3([0, 0, 0], 0);
const tray = [0x5c6858, 0x4f5b50, 0x89917a] as const;
const wood = [0xaa7550, 0x886348, 0xca9a69] as const;
const clay = [0xb27a59, 0x96604a, 0x814c3a] as const;
const leaves = [
  [0x81a053, 0xa0b666],
  [0x64884e, 0x83a45d],
  [0x758e45, 0x97ad59],
] as const;

function oval(x: number, y: number, z: number, rx: number, rz = rx): Vec3[] {
  return Array.from({length: 16}, (_, index) => {
    const angle = index * Math.PI / 8;
    return [x + rx * Math.cos(angle), y, z + rz * Math.sin(angle)];
  });
}

function shadow(g: Graphics, p: Project3, x: number, z: number, rx: number, rz: number) {
  face(g, p, oval(x, tabletop, z, rx, rz), {color: 0x604935, alpha: .23});
}

function pot(g: Graphics, p: Project3, eye: Vec3, x: number, z: number,
  radius: number, height: number, nested = 1) {
  const topY = tabletop + height;
  const rimY = topY + (nested - 1) * 5;
  const base = oval(x, tabletop, z, radius * .67);
  const shoulder = oval(x, topY - 4, z, radius - 1);
  const cameraAngle = Math.atan2(eye[2] - z, eye[0] - x);
  shadow(g, p, x + 2, z + 2, radius * .87, radius * .76);
  for (const [index, point] of shoulder.entries()) {
    const next = (index + 1) % shoulder.length;
    const angle = (index + .5) * Math.PI / 8;
    if (Math.cos(angle - cameraAngle) > .04) {
      const color = clay[Math.min(2, Math.floor(((Math.cos(angle) + 1) / 2) * 3))];
      face(g, p, [base[index], base[next], shoulder[next], point], color);
    }
  }
  for (let index = 0; index < nested; index++) {
    const y = topY + index * 5;
    const rim = oval(x, y, z, radius);
    const foot = oval(x, y - 4.5, z, radius);
    for (const [i, point] of rim.entries()) {
      const next = (i + 1) % rim.length;
      if (Math.cos((i + .5) * Math.PI / 8 - cameraAngle) > .04) {
        face(g, p, [point, rim[next], foot[next], foot[i]], index % 2 ? 0x9d654b : 0xb57c56);
      }
    }
    face(g, p, oval(x, y, z, radius), 0xd39b70);
  }
  face(g, p, oval(x, rimY + .05, z, radius - 2.8), nested > 1 ? 0x794d3b : 0x675342);
}

function sprout(g: Graphics, p: Project3, [x, y, z]: Vec3, height: number,
  lean: number, palette: number, tiers: number) {
  const stemAt = (level: number): Vec3 => [x + lean * level * level, y + height * level, z + 3 * level];
  path3(g, p, [stemAt(0), stemAt(.42), stemAt(.72), stemAt(1)],
    {color: 0x536d43, width: height < 22 ? 1.35 : 1.75});
  for (let index = 0; index < tiers; index++) {
    const level = tiers === 2 ? .62 + index * .24 : .41 + index * .195;
    const root = stemAt(level);
    const [rx, ry, rz] = root;
    const direction = (index % 2 === 0 ? 1 : -1) * Math.sign(lean);
    const reach = height * (index === tiers - 1 ? .43 : .55) * direction;
    const rise = height * (index % 2 === 0 ? .26 : .17);
    const tip: Vec3 = [rx + reach, ry + rise, rz + 4 * direction];
    g.moveTo(...p(root))
      .quadraticCurveTo(...p([rx + reach * .31, ry + rise * 1.67, rz + 5]), ...p(tip))
      .quadraticCurveTo(...p([rx + reach * .89, ry - rise * .64, rz - 3]), ...p(root))
      .closePath().fill(leaves[palette][index % 2]);
  }
}

function marker(g: Graphics, p: Project3, x: number, y: number, z: number, clip: number, color: number) {
  face(g, p, [[x - 2, y, z], [x + 2, y, z], [x + 3, y + 16, z + 4],
    [x - 1, y + 16, z + 4]], 0x8e7553);
  face(g, p, [[x - 4, y + 14, z + 3.5], [x + 6, y + 14, z + 3.5],
    [x + 6 + clip, y + 24, z + 6], [x - 4 + clip, y + 24, z + 6]], color);
}

function paintCellTray(g: Graphics, p: Project3, eye: Vec3) {
  const top = tabletop + 9;
  shadow(g, p, -369, 220, 42, 36);
  solidBox(g, p, eye, world, [-407, tabletop, 184], [-331, top, 251], tray);
  for (const [row, z] of [239, 218, 197].entries()) {
    for (const [column, x] of [-397, -378, -359, -340].entries()) {
      const d = 7;
      face(g, p, [[x - d, top, z - d], [x + d, top, z - d], [x + d, top, z + d],
        [x - d, top, z + d]], (row + column) % 2 ? 0x696050 : 0x575345);
    }
  }
  const plants = [
    [-395, 239, 17, -4, 1], [-377, 239, 21, 3, 2], [-358, 239, 15, -3, 0],
    [-396, 218, 16, 3, 2], [-379, 218, 13, -3, 0], [-360, 218, 14, 3, 1],
    [-379, 197, 10, 3, 0], [-339, 197, 10, -3, 2],
  ] as const;
  marker(g, p, -340, top, 241, -1, 0xf1d698);
  for (const [x, z, height, lean, palette] of plants) {
    sprout(g, p, [x, top, z], height, lean, palette, 2);
  }
  path3(g, p, [[-404, top - 1, 183.9], [-334, top - 1, 183.9]], {color: 0x9eaa8d, width: 1.1});
}

function paintSeedlingBox(g: Graphics, p: Project3, eye: Vec3) {
  const top = tabletop + 15;
  shadow(g, p, 348, 279, 39, 33);
  solidBox(g, p, eye, world, [309, tabletop, 246], [386, top, 312], wood);
  face(g, p, [[314, top + .02, 251], [381, top + .02, 251],
    [381, top + .02, 307], [314, top + .02, 307]], 0x685741);
  path3(g, p, [[311, top - 4, 245.9], [384, top - 4, 245.9]], {color: 0xd4a375, width: 1.45});
  path3(g, p, [[310, tabletop + 4, 245.9], [385, tabletop + 4, 245.9]], {color: 0x915e43, width: 1.2});
  marker(g, p, 361, top, 297, 1, 0xe6c289);
  for (const [x, z, height, lean, palette] of [
    [333, 292, 29, -5, 1], [367, 272, 31, 6, 2], [336, 260, 24, 4, 0],
  ]) {
    sprout(g, p, [x, top, z], height, lean, palette, 3);
  }
}

export function paintPropagation(g: Graphics, p: Project3, eye: Vec3, side: 'left' | 'right'): void {
  if (side === 'left') {
    pot(g, p, eye, -324, 296, 17, 19, 4);
    paintCellTray(g, p, eye);
    return;
  }

  paintSeedlingBox(g, p, eye);
  pot(g, p, eye, 392, 207, 14, 16);
  sprout(g, p, [392, tabletop + 16, 207], 28, 5, 1, 3);
  pot(g, p, eye, 344, 174, 16, 18);
  sprout(g, p, [344, tabletop + 18, 174], 17, -4, 2, 2);
}
