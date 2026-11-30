import {pointInFrame3, type Frame3} from '../../core/frame3';
import type {Point2, Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {backgroundPerson} from '../background-person';
import {heldStance} from '../background-walk';

export const centre: Point2 = [480, 174];
export const camera = {x: -15, y: 175, z: -625, focal: 900};
export const bench = {left: -84, right: 138, near: -122, far: -35, top: 92};
export const traySize = {halfWidth: 28, halfDepth: 23, height: 10};
export const placement = {move: 45, lower: 79, contact: 103, release: 116, clear: 127, free: 145};
export const ventTiming = {open: 76, hold: 139};
export const vent = {hinge: [192, 244, 426] as Vec3, width: 211, depth: 88, maximumAngle: 1.04};
const gardenStance = heldStance([-146, 0, -81], Math.PI / 2);
const carried: Vec3 = [-106, 122, -80];
const onBench: Vec3 = [-49, bench.top, -77];

const between = (time: number, start: number, end: number) => tween(time, start / 24, end / 24);

export function ventAt(time: number) {
  const angle = vent.maximumAngle * between(time, ventTiming.open, ventTiming.hold);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // Local +X lies along the upper hinge; the free lower edge swings away (+Z).
  const leaf: Frame3 = {origin: vent.hinge, x: [1, 0, 0], y: [0, cos, -sin], z: [0, sin, cos]};
  const at = (point: Vec3) => pointInFrame3(leaf, point);
  return {
    angle, leaf,
    pins: [at([15, 0, 0]), at([vent.width - 15, 0, 0])] as const,
    tip: at([vent.width / 2, -vent.depth, 0]),
  };
}

export function greenhousePose(time: number) {
  const advance = between(time, placement.move, placement.lower + 15);
  const lower = between(time, placement.lower, placement.contact);
  const slideOut = between(time, placement.release, placement.clear);
  const withdraw = between(time, placement.clear, placement.free);
  const tray: Vec3 = [mix(carried[0], onBench[0], advance),
    mix(carried[1], onBench[1], lower), mix(carried[2], onBench[2], advance)];
  const lean = 22 * (advance - withdraw);
  const rest = backgroundPerson(gardenStance, {lean, look: 0.48});
  const [x, y, z] = tray;
  const gripX = x - traySize.halfWidth + 4;
  const gripY = y + traySize.height - 1;
  const grips: readonly [Vec3, Vec3] = [
    [gripX + 8, gripY + 3, z + traySize.halfDepth],
    [gripX, gripY, z - traySize.halfDepth],
  ];
  const arm = (index: 0 | 1): Vec3 => {
    const [x, y, z] = grips[index];
    const edgeClearX = bench.left - 27;
    const clearX = mix(x, edgeClearX, slideOut);
    const restHand = rest.limbs[index].hand;
    return [
      mix(clearX, restHand[0], withdraw),
      mix(y, restHand[1], withdraw),
      mix(z, restHand[2], withdraw),
    ];
  };
  const gardener = backgroundPerson(gardenStance, {lean, arms: [arm(0), arm(1)], look: 0.48});
  return {tray, grips, gardener, withdraw, camera, opening: ventAt(time)};
}

export type GreenhousePose = ReturnType<typeof greenhousePose>;
