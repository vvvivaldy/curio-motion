import type {Graphics} from 'pixi.js';
import {yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {floorMark} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {paintPropagation} from './propagation';

type Material = readonly [front: number, side: number, top: number];

const world = yawFrame3([0, 0, 0], 0);
const oiledWood: Material = [0xb88e65, 0x9a7555, 0xd5b17a];
const railWood: Material = [0x9a7758, 0x866a53, 0xb99469];
const frameGreen: Material = [0x6e8470, 0x506b5d, 0x90a28a];
const bracket: Material = [0x596b57, 0x475c50, 0x82927a];
const rearWood: Material = [0x9d896a, 0x837f65, 0xb2a484];
const rearGreen: Material = [0x859680, 0x6f8575, 0x9eaa90];
const ink = {color: 0x685b49, width: 1.05};

export function paintGlazingDetails(g: Graphics, p: Project3) {
  // Two pale reflections follow individual glass panes behind the structural bars.
  const reflection = (x: number, y: number, width: number) => {
    const points: Vec3[] = [[x, y, 428], [x + width, y, 428],
      [x + width + 37, y - 63, 428], [x + 37, y - 63, 428]];
    face(g, p, points, {color: 0xe3e5c5, alpha: .26});
    path3(g, p, [points[0], points[3]], {color: 0xe7e9cb, width: 1.2, alpha: .36});
  };
  reflection(-355, 232, 41);
  reflection(-153, 224, 23);

  for (const [left, right] of [[-382, -194], [-188, -3], [7, 180], [419, 593]]) {
    path3(g, p, [[left, 112, 427], [right, 112, 427]],
      {color: 0x718e78, width: 2, alpha: .51});
    path3(g, p, [[left, 115, 427], [right, 115, 427]],
      {color: 0xdce2bc, width: 1, alpha: .47});
  }
}

export function paintSideBenches(g: Graphics, p: Project3, eye: Vec3) {
  const box = (lo: Vec3, hi: Vec3, colors: Material) =>
    solidBox(g, p, eye, world, lo, hi, colors, ink);
  const tables = [
    {side: 'left', x0: -451, x1: -287, z0: 138, z1: 343},
    {side: 'right', x0: 287, x1: 479, z0: 131, z1: 338},
  ] as const;
  const top = 75;
  const underside = 65;
  const postSize = 12;
  const railBottom = 49;

  for (const {side, x0, x1, z0, z1} of tables) {
    const leftPost = x0 + 14;
    const rightPost = x1 - 27;
    const nearPost = z0 + 12;
    const farPost = z1 - 28;
    const innerPost = side === 'left' ? rightPost : leftPost;
    floorMark(g, p, [(x0 + x1) / 2, 0, (z0 + z1) / 2], (x1 - x0) * .55,
      (z1 - z0) * .49, 0x746449, .16);

    for (const z of [farPost, nearPost]) {
      for (const x of [leftPost, rightPost]) {
        floorMark(g, p, [x + 6, 0, z + 5], 13, 12, 0x746449, .25);
      }
    }
    for (const x of [leftPost, rightPost]) {
      box([x, 0, farPost], [x + postSize, underside, farPost + postSize], frameGreen);
    }
    box([leftPost + postSize, railBottom, farPost],
      [rightPost, underside, farPost + 8], railWood);
    for (const x of [leftPost, rightPost]) {
      box([x + 2, railBottom, nearPost + postSize],
        [x + 10, underside, farPost], railWood);
    }
    box([leftPost + postSize, railBottom, nearPost + 1],
      [rightPost, underside, nearPost + 9], railWood);
    for (const x of [leftPost, rightPost]) {
      box([x, 0, nearPost], [x + postSize, underside, nearPost + postSize], frameGreen);
      box([x - 1, railBottom - 5, nearPost - 2],
        [x + postSize + 1, underside, nearPost + 1], bracket);
      g.circle(...p([x + 6, 53, nearPost - 2.1]), 1.8).fill(0xc5b183);
    }
    const innerFace = side === 'left' ? innerPost + postSize + .1 : innerPost - .1;
    face(g, p, [[innerFace, 64, nearPost + 3], [innerFace, 46, nearPost + 3],
      [innerFace, 64, nearPost + 31]], 0x556b57);
    g.circle(...p([innerFace, 60, nearPost + 20]), 1.7).fill(0xb6ae83);

    // Draw the top last so the overhang covers every leg and rail end.
    box([x0, underside, z0], [x1, top, z1], oiledWood);
    path3(g, p, [[x0 + 1, 72, z0 - .1], [x1 - 1, 72, z0 - .1]],
      {color: 0xdbb681, width: 1.55});
    for (const z of [z0 + 33, z0 + 81, z0 + 140, z1 - 21]) {
      path3(g, p, [[x0 + 1, top + .05, z], [x1 - 1, top + .05, z]],
        {color: 0x947956, width: 1.15, alpha: .76});
    }
    path3(g, p, [[x0 + 26, top + .06, z0 + 16], [x0 + 61, top + .06, z0 + 14],
      [x0 + 92, top + .06, z0 + 16], [x1 - 19, top + .06, z0 + 16]],
    {color: 0xe4bd85, width: 1.05, alpha: .77});
    paintPropagation(g, p, eye, side);
  }
}

export function paintRearFurnishings(g: Graphics, p: Project3, eye: Vec3) {
  const box = (lo: Vec3, hi: Vec3, colors: Material) => solidBox(g, p, eye, world, lo, hi, colors);
  const line = (points: Vec3[], color: number, width: number) => path3(g, p, points, {color, width});

  // A low staging shelf sits against the glass, between the worktop and the vent.
  floorMark(g, p, [108, 0, 379], 83, 37, 0x77694e, .19);
  for (const x of [36, 171]) {
    box([x, 0, 401], [x + 6, 89, 408], rearGreen);
  }
  box([31, 26, 359], [181, 32, 410], rearWood);
  const crates = [
    {x: 43, z: 377, w: 47, h: 22},
    {x: 107, z: 368, w: 37, h: 17},
  ];
  for (const {x, z, w, h} of crates) {
    box([x, 32, z], [x + w, 32 + h, z + 25], rearWood);
    line([[x + 4, 39, z - .12], [x + w - 4, 39, z - .12]], 0x776f59, 1.3);
    line([[x + 4, 45, z - .12], [x + w - 4, 45, z - .12]], 0xb6a68a, 1.05);
    line([[x + w * .42, 32 + h - 4, z - .15], [x + w * .58, 32 + h - 4, z - .15]], 0x6f7058, 2.35);
  }
  for (const x of [36, 171]) {
    box([x, 0, 361], [x + 7, 89, 369], rearGreen);
  }
  box([30, 83, 355], [182, 89, 412], rearWood);

  const pot: Material = [0x9d7c61, 0x887259, 0xb89573];
  for (const [x, y, z, width] of [[148, 89, 388, 17], [151, 96, 390, 14],
    [155, 102, 392, 11], [48, 89, 367, 29]]) {
    box([x, y, z], [x + width, y + 8, z + width * .77], pot);
    line([[x + 1, y + 6, z - .1], [x + width - 1, y + 6, z - .1]], 0xb99a78, 1.3);
  }
  const greenCan: Material = [0x8fa58c, 0x6f8a7b, 0xa8b39b];
  box([94, 89, 375], [123, 107, 397], greenCan);
  line([[122, 99, 382], [132, 102, 382], [141, 112, 382]], 0x778e7e, 4.6);
  line([[94, 94, 387], [88, 99, 387], [89, 107, 387], [96, 112, 387], [107, 110, 387]],
    0x758b75, 2.85);

  // Keep the tools on a cantilever fixed to the middle mullion.
  box([-3, 145, 414], [8, 176, 425], rearGreen);
  face(g, p, [[2, 145, 416], [2, 165, 416], [-26, 165, 416]], 0x7d917b);
  box([-80, 164, 416], [47, 177, 424], rearWood);
  for (const x of [-73, 39]) g.circle(...p([x, 171, 415.8]), 1.2).fill(0x83836a);
  const tool = (x: number, y: number, end: number) => {
    line([[x, 173, 415], [x, y, 414], [end, y - 12, 414]], 0x988365, 3.4);
    line([[x, 171, 414], [x, 165, 414]], 0x655f51, 2.35);
  };
  tool(-43, 146, -40);
  face(g, p, [[-46, 143, 413], [-34, 142, 413], [-35, 132, 413],
    [-39, 128, 413], [-43, 132, 413]], 0x799286);
  tool(-15, 151, -16);
  line([[-23, 145, 413], [-8, 145, 413]], 0x788e81, 2.2);
  for (const x of [-22, -16, -9]) line([[x, 145, 413], [x, 139, 413]], 0x788e81, 1.4);
  face(g, p, [[11, 171, 415], [38, 171, 415], [39, 150, 415], [12, 151, 415]], 0xc4bb96);
  for (const y of [165, 160, 155]) line([[15, y, 414.8], [32, y, 414.8]], 0xa99878, .9);
}
