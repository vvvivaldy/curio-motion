import type {Graphics} from 'pixi.js';
import {yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {clamp} from '../../core/time';
import {floorMark} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {actionDepth, benchSurface, potRim, soil, stemX} from './layout';

const world = yawFrame3([0, 0, 0], 0);
const wood = [0xb88d60, 0x97694b, 0xd9b783] as const;
const frame = [0x68776b, 0x4d635a, 0x849182] as const;
const deck = {color: 0x4f5447, width: 1.65};
const left = benchSurface.left;
const right = benchSurface.right;
const {near, far, y: top} = benchSurface;

function drawBench(g: Graphics, p: Project3, eye: Vec3) {
  const box = (lo: Vec3, hi: Vec3, color: typeof wood | typeof frame) =>
    solidBox(g, p, eye, world, lo, hi, color, deck);
  const postXs = [left + 18, right - 34];
  const frontPost = near + 12;
  const backPost = far - 28;
  floorMark(g, p, [(left + right) / 2, 0, 7], 202, 99, 0x584e3f, .18);
  floorMark(g, p, [400, 0, actionDepth], 98, 24, 0x474d3e, .21);
  for (const x of postXs) {
    box([x, 0, backPost], [x + 15, top - 12, backPost + 16], frame);
  }
  box([left + 28, 21, frontPost + 12], [right - 26, 29, backPost + 16], wood);
  for (const x of postXs) {
    box([x + 1, top - 23, frontPost + 15], [x + 13, top - 12, backPost], frame);
    box([x, 0, frontPost], [x + 15, top - 12, frontPost + 15], frame);
    box([x - 2, 0, frontPost - 2], [x + 17, 5, frontPost + 17], frame);
  }
  box([left + 11, top - 26, frontPost + 2], [right - 12, top - 12, frontPost + 10], frame);
  box([left, top - 12, near], [right, top, far], wood);
  for (const depth of [near + 18, near + 56, far - 31, far - 4]) {
    path3(g, p, [[left + 2, top + .05, depth], [right - 2, top + .05, depth]],
      {color: 0x9b774f, width: 1.1, alpha: .65});
  }
  for (const [x, z, length] of [[left + 16, -48, 64], [629, -44, 110], [744, 25, 83], [561, 36, 125],
    [636, 54, 64], [779, -22, 49]]) {
    path3(g, p, [[x, top + .06, z], [x + length * .41, top + .06, z + 1.4],
      [x + length, top + .06, z]], {color: 0xf0cfa0, width: 1.3, alpha: .79});
  }
  path3(g, p, [[left + 2, top - 3, near - .12], [right - 2, top - 3, near - .12]],
    {color: 0xf0c28c, width: 1.5});
  for (const x of postXs) g.circle(...p([x + 8, top - 18, frontPost - .25]), 1.9).fill(0xd6c18e);
}

const segments = 48;
function ring(x: number, y: number, z: number, rx: number, rz: number): Vec3[] {
  return Array.from({length: segments}, (_, n) => {
    const angle = 2 * Math.PI * n / segments;
    return [x + rx * Math.cos(angle), y, z + rz * Math.sin(angle)];
  });
}

function drawPot(g: Graphics, rim: Graphics, p: Project3, eye: Vec3, wetness: number) {
  const {x, y, z, radiusX, radiusZ} = soil;
  const outer = ring(x, potRim.y, z, potRim.radiusX, potRim.radiusZ);
  const inner = ring(x, potRim.y, z, potRim.innerRadiusX, potRim.innerRadiusZ);
  const shoulder = ring(x, y - 6, z, 42, 50);
  const foot = ring(x, top, z, 29, 34);
  const openSoil = ring(x, y, z, radiusX, radiusZ);

  face(g, p, ring(x + 2, top + .08, z + 1, 37, 43), {color: 0x674a37, alpha: .26});
  face(g, p, openSoil, 0x735e48);
  face(g, p, ring(x - 2, y + .03, z, 15, 31), {color: 0x423b2e, alpha: wetness * .7});

  for (const [dx, dz, size] of [[-28, 9, 1.8], [-21, -13, 1.3], [-12, 27, 1.5], [5, -25, 1.4],
    [13, 22, 1.1], [17, -15, 1.7], [26, 19, 1.35], [30, 0, 1.3]]) {
    const point = p([x + dx, y + .03, z + dz]);
    g.ellipse(...point, size, size * .56).fill(0xa38b63);
  }

  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    const angle = (i + .5) * 2 * Math.PI / segments;
    const cx = Math.cos(angle), cz = Math.sin(angle);
    const front = (eye[0] - x) * cx / potRim.radiusX + (eye[2] - z) * cz / potRim.radiusZ > 1;
    const finish = cx < -.46 ? 0xc27f5d : cx < .36 ? 0xb67454 : 0xa8674c;
    if (front) {
      face(g, p, [foot[i], foot[j], shoulder[j], shoulder[i]], finish);
      face(g, p, [shoulder[i], shoulder[j], outer[j], outer[i]], 0xc3815e);
      face(rim, p, [outer[i], outer[j], inner[j], inner[i]], 0xdc9f73);
    } else {
      face(g, p, [openSoil[i], openSoil[j], inner[j], inner[i]], 0x8f6e52);
      face(g, p, [outer[i], outer[j], inner[j], inner[i]], 0xcf926a);
    }
  }

  const stemZ = z + 8;
  const at = (dx: number, h: number, dz = 0) => p([stemX + dx, y + h, stemZ + dz]);
  g.moveTo(...at(0, .1)).bezierCurveTo(...at(-4, 24), ...at(8, 50), ...at(3, 67))
    .stroke({color: 0x53735a, width: 5.3, cap: 'round'});
  g.moveTo(...at(1, 27)).bezierCurveTo(...at(-9, 28), ...at(-18, 35), ...at(-13, 42, -1))
    .quadraticCurveTo(...at(-6, 47), ...at(1, 27)).closePath()
    .fill(0x86a673).stroke({color: 0x496952, width: 1.65});
  g.moveTo(...at(4, 45)).bezierCurveTo(...at(22, 63, 2), ...at(34, 59), ...at(30, 52))
    .quadraticCurveTo(...at(24, 42), ...at(4, 45)).closePath()
    .fill(0x759965).stroke({color: 0x496952, width: 1.65});
  g.moveTo(...at(8, 46)).quadraticCurveTo(...at(20, 47, 1), ...at(25, 53))
    .stroke({color: 0xb5ba82, width: 1.35, cap: 'round'});
  g.circle(...at(3, 70), 9).fill(0xe7ba65).stroke({color: 0x635c44, width: 1.8});
  g.circle(...at(1, 72), 2.8).fill(0xf7d78d);
}

export function paintAmberFurniture(g: Graphics, rim: Graphics, p: Project3, eye: Vec3,
  wetness: number, [canX, canY, canZ]: Vec3,
) {
  g.clear();
  rim.clear();
  drawBench(g, p, eye);
  const seating = 1 - clamp((canY - top) / 22);
  if (seating > 0) {
    face(g, p, ring(canX + 2, top + .08, canZ + 2, 36, 23), {color: 0x675344, alpha: seating * .27});
  }
  drawPot(g, rim, p, eye, wetness);
}
