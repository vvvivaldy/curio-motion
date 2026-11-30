import {Graphics} from 'pixi.js';
import {add3, yawFrame3} from '../../core/frame3';
import {perspectiveScale, projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {floorMark, paintBackgroundPerson, paintPersonHands, type PersonStyle} from '../background-person';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {paintStoneYard} from '../stone-yard/site';
import {billetSize, craftYardPose, cutLog, spitAxis, worktable, type CraftYardPose} from './motion';
import {craftYardSettings} from './settings';

const centre: Point2 = [480, 176];
const fixed = yawFrame3([0, 0, 0], 0);
const trim = {color: 0x514237, width: 1.45};
const wood = [0xa37754, 0x8b694d, 0xc9a071] as const;
const sawyerA: PersonStyle = {coat: 0x829082, lining: 0x56675b, trousers: 0x66574e, skin: 0xc98963, hat: 0x5d6e65, apron: 0x8a6e55};
const sawyerB: PersonStyle = {coat: 0xbf9163, lining: 0x96664d, trousers: 0x5f5b4b, skin: 0xbd895f, hat: 0x93634c, apron: 0x667b66};
const assistant: PersonStyle = {coat: 0x5e8370, lining: 0x456658, trousers: 0x695446, skin: 0xd19a6d, hat: 0xac794c, scarf: 0xb18d5d};
const grillCook: PersonStyle = {coat: 0xd7b37d, lining: 0x9a7655, trousers: 0x67594d, skin: 0xab785e, hat: 0x8a7c65, apron: 0x9c6250};

function paintSawBench(g: Graphics, p: Project3, eye: Vec3, camera: CraftYardPose['camera']) {
  const {x, y, zNear, zFar, radius} = cutLog;
  for (const z of [zFar - 13, zNear + 11]) {
    for (const side of [-1, 1]) {
      path3(g, p, [[x + 29 * side, 0, z], [x + 15 * side, 62, z]], {color: trim.color, width: 12});
      path3(g, p, [[x + 29 * side, 0, z - 1], [x + 15 * side, 62, z - 1]], {color: 0x977758, width: 8});
    }
    solidBox(g, p, eye, fixed, [x - 36, 59, z - 6], [x + 36, 66, z + 6], wood, trim);
  }
  const logPoint = (angle: number, z: number): Vec3 => [x + radius * Math.cos(angle), y + radius * Math.sin(angle), z];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    face(g, p, [logPoint(a, zNear), logPoint(b, zNear), logPoint(b, zFar), logPoint(a, zFar)],
      i < 4 ? 0xaa7b52 : i < 8 ? 0xb98a59 : 0x966b4c);
    if (i % 2 === 0) path3(g, p, [logPoint(a, zNear), logPoint(a, zFar)], {color: 0x755941, width: .8, alpha: .55});
  }
  const [cx, cy] = p([x, y, zNear]);
  const rx = radius * perspectiveScale(zNear, camera);
  g.circle(cx, cy, rx).fill(0xd8ae78).stroke({color: 0x6a513d, width: 1.6});
  for (const rings of [.31, .55, .79]) g.ellipse(cx + .7, cy - .25, rx * rings, rx * rings * .93)
    .stroke({color: 0xa4764e, width: 1.15, alpha: .8});
  path3(g, p, [[x + 2, y + 9, zFar], [x + 1, y + 17, 169], [x + 3, y + 14, zNear]],
    {color: 0x8f643f, width: 1.3, alpha: .56});
}

function paintSaw(g: Graphics, p: Project3, {handles, centre: [cx, cy, z]}: CraftYardPose['saw']) {
  const left = handles[0][0], right = handles[1][0];
  const teeth: Vec3[] = Array.from({length: 27}, (_, i) =>
    [right - 10 - (right - left - 20) * (i / 26), cy - (i % 2 ? 8.3 : 5.5), z]);
  face(g, p, [[left + 8, cy + 3, z], [left + 22, cy + 6, z], [right - 22, cy + 5, z],
    [right - 9, cy + 3, z], ...teeth], 0x98a39a, {color: 0x515c54, width: 1.25});
  path3(g, p, [[left + 14, cy + 1, z - .1], [cx - 9, cy + 3, z - .1], [right - 14, cy + 1, z - .1]],
    {color: 0xd5d5bb, width: 1.2});
  for (const [index, [x, y, z]] of handles.entries()) {
    path3(g, p, [[x, y - 2, z], [x + (index === 0 ? 14 : -14), y - 2, z]], {color: 0x5e6458, width: 4.1});
    path3(g, p, [[x, y - 9, z], [x, y + 12, z]], {color: trim.color, width: 7.3});
    path3(g, p, [[x, y - 8, z], [x, y + 11, z]], {color: 0xa67549, width: 4.85});
  }
}

function paintTable(g: Graphics, p: Project3, eye: Vec3, {billet}: CraftYardPose) {
  const {left, right, near, far, top} = worktable;
  for (const x of [left + 7, right - 19]) for (const z of [near + 5, far - 16]) {
    solidBox(g, p, eye, fixed, [x, 0, z], [x + 11, top - 5, z + 11], wood, trim);
  }
  solidBox(g, p, eye, fixed, [left, top - 12, near], [right, top, far], wood, trim);
  path3(g, p, [[left + 6, top + .25, near + 14], [left + 48, top + .25, near + 16], [right - 9, top + .25, near + 13]],
    {color: 0xa9845d, width: 1.08});
  for (const z of [near + 27, far - 7]) path3(g, p, [[left + 8, top + .25, z], [right - 8, top + .25, z]],
    {color: 0xdfb780, width: .85});
  solidBox(g, p, eye, fixed, [left + 61, top, far - 21], [right - 6, top + 8, far - 6],
    [0x6f8074, 0x576c60, 0x8b9a83], trim);
  const [x, y, z] = billet;
  const [length, height, depth] = billetSize;
  solidBox(g, p, eye, fixed, [x - length, y, z - depth], [x + length, y + height, z + depth],
    [0xc49460, 0x9b714d, 0xe0b782], trim);
  path3(g, p, [[x - 17, y + height + .1, z - 5], [x - 2, y + height + .1, z - 4], [x + 16, y + height + .1, z - 6]],
    {color: 0x916749, width: .9, alpha: .65});
}

function paintCookStation(g: Graphics, p: Project3, eye: Vec3, {spit, time}: CraftYardPose) {
  const [x, y, z] = spitAxis;
  solidBox(g, p, eye, fixed, [x - 42, 0, z - 28], [x + 40, 44, z + 23],
    [0x9d7b58, 0x86664f, 0xb29468], trim);
  solidBox(g, p, eye, fixed, [x - 44, 42, z - 30], [x + 43, 52, z + 25],
    [0x755b47, 0x614e42, 0x96775a], trim);
  face(g, p, [[x - 34, 52.3, z - 22], [x + 33, 52.3, z - 21], [x + 34, 52.3, z + 18], [x - 35, 52.3, z + 18]], 0x57463d);
  for (const [i, dx] of [-24, -11, 5, 20].entries()) {
    const [sx, sy] = p([x + dx, 52.5, z - 3 + (i % 2) * 8]);
    g.ellipse(sx, sy, 7, 2.7).fill(0xa65c3f);
    const flame = (u: number, h: number) => p([x + dx + u, 53 + h, z - 6 + (i % 2) * 8]);
    const h = 16 + Math.sin(time * 7 + i * 1.8) * 4.2;
    g.moveTo(...flame(-6, 0)).quadraticCurveTo(...flame(-9, h * .6), ...flame(2, h))
      .quadraticCurveTo(...flame(1, h * .48), ...flame(8, 3)).closePath().fill(i % 2 ? 0xd67a47 : 0xe9a45b);
  }
  for (const dx of [-37, 31]) {
    path3(g, p, [[x + dx, 53, z], [x + dx, y + 3, z]], {color: 0x4e493d, width: 4.3});
    path3(g, p, [[x + dx, y - 5, z - 4], [x + dx, y + 3, z], [x + dx, y - 5, z + 4]],
      {color: 0x94856d, width: 2.4});
  }
  path3(g, p, [[x - 42, y, z], [x + 41, y, z], spit.grip], {color: 0x514b3d, width: 3.9});
  for (const [offset, radius, color] of [[-22, 10, 0xa96447], [0, 14, 0xb77452], [21, 11, 0xa56046]]) {
    const radial = (dx: number, r: number, a: number) => spit.radial(offset + dx, r, a);
    const shape: Vec3[] = [radial(-10, radius * .76, -.9), radial(-6, radius, 0), radial(5, radius, .25),
      radial(10, radius * .8, 1.6), radial(6, radius * .92, 2.4), radial(-7, radius, 3.35)];
    face(g, p, shape, color, {color: 0x714d40, width: 1.01});
    path3(g, p, [radial(-6, radius + .7, -.05), radial(6, radius + .7, -.08)], {color: 0xd39a66, width: 1.5});
  }
  const handle = [spit.grip, add3(spit.grip, [11, 0, 0])];
  path3(g, p, handle, {color: 0x5f4a3c, width: 9.1});
  path3(g, p, handle, {color: 0xccaa74, width: 5.6});
}

function yardDetails(g: Graphics, p: Project3, eye: Vec3) {
  const worn = [0xa87e54, 0x8b6d50, 0xc19b68] as const;
  const timber = (x: number, y: number, z: number, length: number) =>
    solidBox(g, p, eye, fixed, [x, y, z], [x + length, y + 11, z + 14], worn, {color: 0x8f7456, width: 1});
  for (const z of [222, 238, 254]) timber(-530, 0, z, 117);
  for (const z of [227, 243]) timber(-536, 11, z, 111);
  for (const [i, x] of [-279, -133, 109, 250].entries()) {
    const y = 155 + (i % 2) * 19;
    path3(g, p, [[x, y, 296], [x + 32, y, 296]], {color: 0xb19a78, width: 1.4, alpha: .6});
  }
  solidBox(g, p, eye, fixed, [435, 0, 133], [490, 37, 189], worn, trim);
  solidBox(g, p, eye, fixed, [441, 35, 138], [482, 43, 184], [0x967f5b, 0x78634e, 0xbda879]);
}

export const craftYardScene: SceneDefinition<CraftYardPose, Graphics> = {
  settings: craftYardSettings,
  pose: craftYardPose,
  createDrawing: root => root.addChild(new Graphics()),
  draw(g, pose) {
    g.clear();
    const {camera, left, right, helper, cook} = pose;
    const p: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintStoneYard(g, p, false);
    yardDetails(g, p, eye);
    for (const person of [left, right, cook, helper]) {
      floorMark(g, p, person.stance.root, 38, 20, 0x766247, .17);
      for (const foot of person.stance.feet) if (foot.planted) floorMark(g, p, foot.point, 17, 8, 0x766247, .24);
    }
    paintSawBench(g, p, eye, camera);
    paintBackgroundPerson(g, p, left, sawyerA);
    paintBackgroundPerson(g, p, right, sawyerB);
    paintSaw(g, p, pose.saw);
    paintPersonHands(g, p, left, sawyerA, 1);
    paintPersonHands(g, p, right, sawyerB, 0);
    paintCookStation(g, p, eye, pose);
    paintBackgroundPerson(g, p, cook, grillCook);
    paintTable(g, p, eye, pose);
    paintBackgroundPerson(g, p, helper, assistant);
  },
};
