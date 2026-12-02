import {Container, Graphics} from 'pixi.js';
import {sub3, scale3} from '../../core/frame3';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix, tween} from '../../core/time';
import {createRoomArt} from '../bookbinder/room-art';
import {roomDepths, roomOffset} from '../bookbinder/room-perspective';
import {flightPosition, type FlightStart} from '../event-flight';
import {branchPoint, windAt} from '../weather-motion';
import {paintLeaf} from '../wind-leaf-art';
import {windowGustSettings} from './settings';

export const windowGusts = [
  {start: .42, peak: .98, end: 1.48, force: .26},
  {start: 1.48, peak: 2.36, end: 3.29, force: 1},
  {start: 3.78, peak: 4.34, end: 5.12, force: .35},
] as const;
export const windowRoot: Vec3 = [49, -183, 0];
const reach: Vec3 = [180, 67, 0];
const compliance: Vec3 = [22, -45, 0];
export const releaseTime = 2.25;
export const windowTwigLag = .07;
const contactOnTwig: Vec3 = [17, -10, 0];

function tipAt(time: number): Vec3 {
  const p = branchPoint(windowRoot, reach, compliance, windAt(windowGusts, time), .80);
  return [p[0] + contactOnTwig[0], p[1] + contactOnTwig[1] - windAt(windowGusts, time, windowTwigLag) * 5, 0];
}
const step = .0001;
const inherited = scale3(sub3(tipAt(releaseTime + step), tipAt(releaseTime - step)), .5 / step);
const detached: FlightStart = {
  time: releaseTime, origin: tipAt(releaseTime),
  velocity: [inherited[0] + 84, inherited[1] + 6, 0], gravity: 93,
};

export function windowGustPose(time: number) {
  const force = windAt(windowGusts, time);
  const camera = mix(-18, 34, tween(time, .4, 4.93));
  const branch = Array.from({length: 12}, (_, i) => branchPoint(windowRoot, reach, compliance, force, i / 11));
  const twigStart = branchPoint(windowRoot, reach, compliance, force, .8);
  const leaf = time < releaseTime ? tipAt(time) : flightPosition(detached, time);
  const leafAngle = .19 + .29 * windAt(windowGusts, Math.min(releaseTime, time), windowTwigLag) + Math.max(0, time - releaseTime) * 6.1;
  return {branch, twigStart, twigTip: tipAt(time), leaf, leafAngle, attached: time < releaseTime, camera, force, time};
}

const screen = ([x, y]: Vec3): Point2 => [x, -y];

function drawBough(g: Graphics, pose: ReturnType<typeof windowGustPose>) {
  const {branch, twigStart, twigTip, leaf, leafAngle, attached, force, time} = pose;
  const points = branch.map(screen);
  for (let i = 1; i < points.length; i++) {
    const width = mix(9, 1.3, (i - 1) / (points.length - 1));
    g.moveTo(...points[i - 1]).lineTo(...points[i]).stroke({color: 0x695b49, width, cap: 'round'});
    if (i < 7) {
      const [x, y] = points[i];
      const [a, b] = points[i - 1];
      g.moveTo(a, b - 1.4).lineTo(x, y - 1.1).stroke({color: 0xaa8a6b, width: 1.1, alpha: .77});
    }
  }
  for (const [u, reachX, raise, orientation, size, color] of [
    [.24, 24, 39, -.52, 34, 0xb4a063], [.33, 24, 15, .48, 37, 0x9a9c62],
    [.53, 12, 40, -.80, 25, 0xbc995b], [.64, 27, 23, -.2, 28, 0x929965],
    [.90, 12, 9, -.58, 23, 0xa9a46a], [.41, 7, -23, .38, 29, 0xbba269],
  ]) {
    const [x, y] = screen(branchPoint(windowRoot, reach, compliance, force, u));
    const flex = force * u;
    const end: Point2 = [x + reachX + flex * 6, y - raise + flex * 12];
    g.moveTo(x, y).quadraticCurveTo(x + reachX * .4, y - raise * .75, ...end)
      .stroke({color: 0x725d48, width: 2, cap: 'round'});
    paintLeaf(g, end, orientation + flex * .39, size, color);
  }
  g.moveTo(...screen(twigStart)).lineTo(...screen(twigTip)).stroke({color: 0x725b46, width: 1.5, cap: 'round'});
  if (time < 3.96) {
    const roll = attached ? 1 : .5 + .5 * Math.cos((time - releaseTime) * 10);
    paintLeaf(g, screen(leaf), leafAngle, 26, 0xcf9b4e, .25 + .75 * roll);
  }
}

function createDrawing(root: Container) {
  const view = new Container();
  root.addChild(view);
  view.scale.set(1.26);
  view.position.set(-7, 18);
  const outside = new Graphics();
  const setCamera = createRoomArt(view, 6, parent => parent, parent => parent.addChild(outside));
  return {outside, setCamera};
}

export const windowGustScene: SceneDefinition<ReturnType<typeof windowGustPose>, ReturnType<typeof createDrawing>> = {
  settings: windowGustSettings,
  pose: windowGustPose,
  createDrawing,
  draw({outside, setCamera}, pose) {
    setCamera(pose.camera);
    outside.x = roomOffset(roomDepths[6][3], pose.camera) * .89;
    drawBough(outside.clear(), pose);
  },
};
