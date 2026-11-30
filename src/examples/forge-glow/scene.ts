import {Graphics} from 'pixi.js';
import {clipConvex} from '../../core/eye';
import {yawFrame3} from '../../core/frame3';
import {projectPerspective} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix, tween} from '../../core/time';
import {face, path3, solidBox, type Project3} from '../rigid-study-art';
import {paintStoneYard} from '../stone-yard/site';
import {forgeGlowSettings} from './settings';

const centre: Point2 = [480, 172];
const wallZ = 299.8;
export const forgeSource: Vec3 = [-131, 103, 212];
export const shadowPost = {lo: -13, hi: 9, z: 254, top: 290};
const fixed = yawFrame3([0, 0, 0], 0);
const fireWidth = 9;
const receiver = {lo: -290, hi: 300, floor: 12, top: 305};

export function forgeGlowPose(time: number) {
  const bloom = .57 * tween(time, .44, 1.39) * (1 - tween(time, 1.54, 2.48)) +
    .48 * tween(time, 2.52, 3.27) * (1 - tween(time, 3.51, 4.22));
  const intensity = .34 + bloom + .045 * Math.sin(time * 11) + .025 * Math.sin(time * 26);
  const camera = {x: mix(-15, 18, tween(time, 1, 4.44)), y: 191, z: -531, focal: 880};
  const source = [forgeSource[0] + 2.3 * Math.sin(time * 7), forgeSource[1] + 8 * intensity, forgeSource[2]] as Vec3;
  return {time, camera, intensity, source};
}
type Pose = ReturnType<typeof forgeGlowPose>;

export function postShadowAt(source: Vec3): readonly [number, number] {
  const scale = (wallZ - source[2]) / (shadowPost.z - source[2]);
  return [source[0] + (shadowPost.lo - source[0]) * scale, source[0] + (shadowPost.hi - source[0]) * scale];
}

/** Projecting the two extreme points of an extended flame leaves this umbra. */
export function forgeUmbra(source: Vec3): readonly [number, number] {
  const [left] = postShadowAt([source[0] - fireWidth, source[1], source[2]]);
  const [, right] = postShadowAt([source[0] + fireWidth, source[1], source[2]]);
  return [left, right];
}

export function wallLightPolygons({source, intensity}: Pose) {
  const clip = (a: number, b: number): Point2[] =>
    [[a, receiver.floor], [b, receiver.floor], [b, receiver.top], [a, receiver.top]];
  // The finite width of the flame gives several adjacent penumbra samples.
  // The wall stays dark only where every sample ray hits the post.
  const shadows = Array.from({length: 7}, (_, i) =>
    postShadowAt([source[0] + mix(-fireWidth, fireWidth, i / 6), source[1], source[2]]));
  const edges = [receiver.lo, ...shadows.flat(), receiver.hi].sort((a, b) => a - b);
  const windows = edges.slice(1).flatMap((right, i) => {
    const left = edges[i], centre = (left + right) / 2;
    const visible = shadows.filter(([a, b]) => centre < a || centre > b).length / shadows.length;
    return visible > 0 ? [{box: clip(left, right), visible}] : [];
  });
  return Array.from({length: 15}, (_, i) => mix(1, .17, i / 14)).flatMap(scale => {
    const shape: Point2[] = Array.from({length: 36}, (_, i) => {
      const a = i * Math.PI / 18;
      return [source[0] + 170 + Math.cos(a) * 252 * scale, source[1] + 23 + Math.sin(a) * 108 * scale];
    });
    return windows.map(({box, visible}) => ({
      edge: clipConvex(shape, box).map(([x, y]): Vec3 => [x, y, wallZ]),
      alpha: intensity * visible * (.038 + (1 - scale) * .025),
    })).filter(patch => patch.edge.length > 2);
  });
}

function paintForge(g: Graphics, p: Project3, eye: Vec3, {time, intensity, source}: Pose) {
  const ink = {color: 0x493b32, width: 1.6};
  for (const [lo, hi, colors] of [
    [[-223, 0, 166], [-45, 28, 251], [0x675746, 0x57483f, 0x7c6852]],
    [[-212, 28, 175], [-54, 66, 245], [0x8d7157, 0x6a5445, 0xa58a64]],
    [[-222, 66, 168], [-47, 78, 251], [0x795f4c, 0x634e42, 0x9e815f]],
  ] satisfies [Vec3, Vec3, [number, number, number]][]) {
    solidBox(g, p, eye, fixed, lo, hi, colors, ink);
  }
  for (const [x, y, span] of [[-215, 14, 131], [-201, 40, 139], [-207, 58, 85], [-95, 57, 35]]) {
    path3(g, p, [[x, y, y < 28 ? 165.9 : 174.9], [x + span, y, y < 28 ? 165.9 : 174.9]],
      {color: 0x665145, width: 1.1});
  }

  const [x,,z] = source;
  const at = (dx: number, y: number, dz = 0) => p([x + dx, y, z + dz]);
  const [bx, by] = at(0, 80);
  g.ellipse(bx, by + 2, 64, 13.5).fill(0x6c4938).stroke({color: 0x332d29, width: 1.8});
  g.ellipse(bx, by, 58, 9).fill(0x4f372f);
  for (const [dx, dz, size] of [[-38, 3, 9], [-15, -18, 11], [7, -16, 14], [28, 6, 11], [42, -6, 6]]) {
    g.ellipse(...at(dx, 81, dz), size, size * .35)
      .fill({color: 0xb56a45, alpha: .55 + .38 * intensity});
  }
  for (const [idx, cx, size, color] of [[0, -29, 41, 0xd87c4d], [1, 4, 61, 0xf6ad66], [2, 28, 36, 0xe88e57]]) {
    const flick = Math.sin(time * 13 + idx * 3) * (3 + intensity * 3);
    const height = 80 + size * (.64 + .56 * intensity) + flick;
    g.moveTo(...at(cx - size * .44, 81, -5))
      .bezierCurveTo(...at(cx - size * .59, 92), ...at(cx - 13 + flick, height - 3), ...at(cx + flick, height))
      .bezierCurveTo(...at(cx - 7, height - size * .45), ...at(cx + size * .48, 93), ...at(cx + size * .42, 81, -5))
      .closePath().fill({color, alpha: .9});
  }
  g.moveTo(...at(-16, 81, -7)).quadraticCurveTo(...at(-14, 106), ...at(2, 104 + intensity * 23))
    .quadraticCurveTo(...at(-4, 100), ...at(17, 83, -5)).closePath().fill(0xffdc97);
  for (const [i, dx] of [-20, -3, 7, 29].entries()) {
    const life = (time * (.78 + i * .16) + i * .32) % 1;
    const alpha = Math.sin(Math.PI * life) ** 2 * intensity;
    g.circle(...at(dx + Math.sin(life * 5 + i) * 6, 106 + life * (57 + i * 6), -6), 1.9 - life)
      .fill({color: 0xf6c77f, alpha});
  }
  const floor: Vec3[] = [[-224, .1, 168], [-44, .1, 168], [-10, .1, 234], [-226, .1, 253]];
  face(g, p, floor, {color: 0x4d3b32, alpha: .23});
}

export const forgeGlowScene: SceneDefinition<Pose, Graphics> = {
  settings: forgeGlowSettings,
  pose: forgeGlowPose,
  createDrawing: root => root.addChild(new Graphics()),
  draw(g, pose) {
    g.clear();
    const {camera} = pose;
    const p: Project3 = point => projectPerspective(point, camera, centre);
    const eye: Vec3 = [camera.x, camera.y, camera.z];
    paintStoneYard(g, p);
    g.rect(0, 0, 960, 540).fill({color: 0x34343d, alpha: .35});
    for (const {edge, alpha} of wallLightPolygons(pose)) face(g, p, edge, {color: 0xf5b16e, alpha});
    const {lo, hi, z, top} = shadowPost;
    solidBox(g, p, eye, fixed, [lo, 0, z], [hi, top, z + 15], [0x5e4e42, 0x51453c, 0x79634c],
      {color: 0x49403a, width: 1.25});
    path3(g, p, [[lo + 5, 13, z - .2], [lo + 7, 109, z - .2], [lo + 5, 262, z - .2]],
      {color: 0xa27c57, width: 2.2, alpha: pose.intensity * .62});
    path3(g, p, [[lo - 44, top - 8, z], [hi + 23, top - 8, z]], {color: 0x5d4e41, width: 12});
    paintForge(g, p, eye, pose);
  },
};
