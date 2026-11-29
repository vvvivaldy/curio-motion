import {Graphics} from 'pixi.js';
import {add3, yawFrame3} from '../../core/frame3';
import {perspectiveScale, projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix, tween} from '../../core/time';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {paintWaterStreaks} from '../water-streaks';
import {paintLeaf} from '../wind-leaf-art';
import {flagPoint, flagRoot, millAxis, millBranchAt, millPose, millTracks, mastFoot, treeFoot, wheelPoint, wheelRadius, type MillPose} from './motion';
import {paintMillSite} from './site';
import {millWeatherSettings} from './settings';

const centre: Point2 = [480, 140];
const rimInk = {color: 0x493e31, width: 1.35};
const waterNear = -106, waterFar = 192;

function clipAtWater(points: Vec3[]) {
  const result: Vec3[] = [];
  let previous = points[points.length - 1];
  for (const point of points) {
    if ((previous[1] >= 0) !== (point[1] >= 0)) {
      const t = previous[1] / (previous[1] - point[1]);
      result.push([mix(previous[0], point[0], t), 0, mix(previous[2], point[2], t)]);
    }
    if (point[1] >= 0) result.push(point);
    previous = point;
  }
  return result;
}

function paintWheel(g: Graphics, p: Project3, eye: Vec3, pose: MillPose) {
  const [x, y, z] = millAxis;
  const fixed = yawFrame3([0, 0, 0], 0);
  solidBox(g, p, eye, fixed, [x - 17, 0, 174], [x + 17, y + 14, 211], [0x7c7257, 0x635d49, 0xa59972], rimInk);
  // The beam runs through the bearing into the mill. Its front prism and key
  // use the same rigid frame as the wheel, even where the wall hides the shaft.
  solidBox(g, p, eye, pose.frame, [-7, -7, -41], [7, 7, 82], [0x795540, 0x553f34, 0xc49968], rimInk);
  const part = (points: Vec3[], color: number, edge?: typeof rimInk) => {
    const above = clipAtWater(points);
    if (above.length > 2) face(g, p, above, color, edge);
  };
  const at = (angle: number, r: number, depth: number) => wheelPoint(pose, angle, r, depth);
  for (const depth of [17, -18]) {
    if (depth < 0) {
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI / 7;
        part([at(a - .105, 56, 17), at(a, wheelRadius, 17), at(a, wheelRadius, -18), at(a - .105, 56, -18)],
          i % 2 ? 0x976e4f : 0xa77c56, rimInk);
        const tip = at(a, wheelRadius, -18);
        const foam = tween(tip[1], -2, .7) * (1 - tween(tip[1], 2.8, 12.5));
        if (foam > 0) {
          const start: Vec3 = [tip[0], Math.max(.2, tip[1]), tip[2]];
          const splash = [start, add3(start, [14, 2, -5]), [tip[0] + 36, .1, tip[2] - 14]] as Vec3[];
          path3(g, p, splash, {color: 0xd7dfbd, width: 1.7, alpha: foam * .65});
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      part([at(a - .31, 15, depth), at(a - .064, 67, depth), at(a + .064, 67, depth), at(a + .31, 15, depth)],
        depth < 0 ? 0xa47750 : 0x795941, rimInk);
    }
    for (let i = 0; i < 42; i++) {
      const a = i * Math.PI / 21, b = (i + 1) * Math.PI / 21;
      part([at(a, 63, depth), at(a, wheelRadius, depth), at(b, wheelRadius, depth), at(b, 63, depth)],
        depth < 0 ? (i % 5 === 0 ? 0x986c4e : 0xb08258) : 0x705340);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      part([at(a - .013, 62, depth), at(a - .01, 76, depth), at(a + .027, 76, depth), at(a + .036, 62, depth)], 0x624b37);
    }
  }
  const hub: Vec3[] = Array.from({length: 10}, (_, i) => at(i * Math.PI / 5, 17, -20));
  face(g, p, hub, 0x987052, rimInk);
  solidBox(g, p, eye, pose.frame, [-6.1, -6.1, -36], [6.1, 6.1, -17], [0x735742, 0x574638, 0xb0845b], rimInk);
  const waterBreak: Vec3[] = [[x - 66, .08, z - 21], [x - 31, .14, z - 26],
    [x + 23, .14, z - 24], [x + 58, .08, z - 20]];
  path3(g, p, waterBreak, {color: 0xc1d2af, width: 1.5, alpha: .58});
}

function paintMast(g: Graphics, p: Project3, eye: Vec3, pose: MillPose) {
  const [x, y, z] = flagRoot;
  solidBox(g, p, eye, yawFrame3(mastFoot, 0), [-15, 0, -12], [15, 15, 13], [0x857e64, 0x74735e, 0xa39a73]);
  path3(g, p, [[x, 9, z], [x, y + 13, z]], {color: 0x645542, width: 5});
  path3(g, p, [[x + 1, 12, z], [x + 1, y + 12, z]], {color: 0xa4895e, width: 1.15});
  g.circle(...p([x, y + 13, z]), 3.8).fill(0x957941).stroke({color: 0x605437, width: 1.2});
  const edge = (v: number) => Array.from({length: 13}, (_, i) => flagPoint(pose, i / 12, v));
  face(g, p, [...edge(0), ...edge(1).reverse()], 0xa96050, {color: 0x754b42, width: 1.4});
  face(g, p, [...edge(.16), ...edge(.32).reverse()], 0xc88e69);
  path3(g, p, edge(.73), {color: 0x804d45, width: 1.1, alpha: .65});
  for (const v of [.09, .89]) g.circle(...p(flagPoint(pose, 0, v)), 2.25).fill(0xe0b983);
}

function paintBranch(g: Graphics, p: Project3, pose: MillPose) {
  const bark = 0x6c624c;
  const trunkRoot = millBranchAt(pose, 0);
  const trunk: Vec3[] = [treeFoot, [-365, 71, -86], [-411, 165, 12], trunkRoot,
    add3(trunkRoot, [-12, 109, 22]), add3(trunkRoot, [-28, 149, 37])];
  for (let i = 1; i < trunk.length; i++) {
    const a = trunk[i - 1], b = trunk[i];
    path3(g, p, [a, b], {color: bark, width: mix(28, 7, (i - 1) / (trunk.length - 2))});
    path3(g, p, [add3(a, [3, 0, -.3]), add3(b, [3, 0, -.3])],
      {color: 0x938664, width: mix(4.1, 1.1, (i - 1) / (trunk.length - 2)), alpha: .69});
  }
  for (const end of [add3(treeFoot, [30, 0, -14]), add3(treeFoot, [-31, 0, 13])]) {
    path3(g, p, [add3(treeFoot, [0, 4, 0]), end], {color: bark, width: 4.2});
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12, b = (i + 1) / 12;
    path3(g, p, [millBranchAt(pose, a), millBranchAt(pose, b)], {color: bark, width: mix(10, 1.3, a)});
  }
  const foliage = [0xb5a568, 0x8a995d, 0xc5a16c, 0x81925b, 0x99a470];
  for (let i = 0; i < 9; i++) {
    const stem = millBranchAt(pose, .24 + i * .081);
    const rising = i % 2 === 0;
    const end = add3(stem, [13 + i % 3 * 4, (rising ? 25 : -14) - pose.bough * (6 + i), -5]);
    path3(g, p, [stem, end], {color: bark, width: 1.4});
    const s = perspectiveScale(end[2], pose.camera);
    paintLeaf(g, p(end), (rising ? -.72 : .62) + pose.bough * .42, (20 + i % 4 * 5) * s, foliage[i % foliage.length]);
  }
}

function drawWater(g: Graphics, p: Project3, time: number) {
  const tint = (amount: number) => (Math.round(mix(77, 121, amount)) << 16) +
    (Math.round(mix(123, 163, amount)) << 8) + Math.round(mix(118, 151, amount));
  for (let i = 0; i < 28; i++) {
    const near = mix(waterNear, waterFar, i / 28);
    const far = mix(waterNear, waterFar, (i + 1) / 28);
    face(g, p, [[-1260, 0, near], [1260, 0, near], [1260, 0, far], [-1260, 0, far]], tint(i / 27));
  }
  paintWaterStreaks(g, p, millTracks, time, {shadow: 0x315f5b, glint: 0xe2debd}, 1.9);
  path3(g, p, [[-960, 0, 190], [-429, 0, 190], [238, 0, 190], [980, 0, 190]],
    {color: 0xc0cfb5, width: 1.45, alpha: .61});
}

export const millWeatherScene: SceneDefinition<MillPose, Graphics> = {
  settings: millWeatherSettings,
  pose: millPose,
  createDrawing: root => root.addChild(new Graphics()),
  draw(g, pose) {
    g.clear();
    const p: Project3 = point => projectPerspective(point, pose.camera, centre);
    const eye: Vec3 = [pose.camera.x, pose.camera.y, pose.camera.z];
    paintMillSite(g, p, eye, 'far');
    drawWater(g, p, pose.time);
    paintWheel(g, p, eye, pose);
    paintMast(g, p, eye, pose);
    paintMillSite(g, p, eye, 'near');
    paintBranch(g, p, pose);
  },
};
