import {add3, pointInFrame3, yawFrame3} from '../../core/frame3';
import type {Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {createBackgroundWalk, heldStance, straightLane} from '../background-walk';
import {backgroundPerson} from '../background-person';

export const sawCentre: Vec3 = [-274, 103, 168];
export const sawHandleOffset = 65;
export const cutLog = {x: sawCentre[0], y: 83, zNear: 112, zFar: 221, radius: 17};
export const worktable = {near: 59, far: 124, left: 108, right: 217, top: 95};
export const billetSize: Vec3 = [21, 6, 15];
export const spitAxis: Vec3 = [275, 96, 138];
export const placement = {start: 3.37, contact: 4.63, release: 4.92, free: 5.31} as const;
const destination: Vec3 = [137, worktable.top, 91];
const moveToTable = createBackgroundWalk({start: .34, end: 3.30, steps: 6, route: straightLane([-64, 91], [76, 91])});
const turnYard = Math.PI / 2;
const sawKeys = [[.42, 0], [1.18, -22], [1.95, 22], [2.71, -22], [3.45, 18], [4.11, 1],
  [5.27, 1], [6.04, -20], [6.76, 22], [7.53, -22], [8.29, 22], [9.05, 2]] as const;

export const craftYardSawRuns = [[sawKeys[0][0], sawKeys[5][0]], [sawKeys[6][0], sawKeys[11][0]]] as const;
export const craftYardSpitTurns = [[1.08, 3.67], [5.73, 8.10]] as const;
export const craftYardFootContacts = moveToTable.contacts;

export function sawAt(time: number) {
  const offset = sawKeys.slice(1).reduce((value, [end, x], i) =>
    value + (x - sawKeys[i][1]) * tween(time, sawKeys[i][0], end), 0);
  const centre = add3(sawCentre, [offset, 0, 0]);
  const handles = [add3(centre, [-sawHandleOffset, 3, 0]), add3(centre, [sawHandleOffset, 3, 0])] as const;
  return {centre, handles, offset};
}

export function spitAt(time: number) {
  const angle = .83 + 2.62 * tween(time, ...craftYardSpitTurns[0]) + 3.22 * tween(time, ...craftYardSpitTurns[1]);
  const radial = (x: number, radius: number, phase = 0): Vec3 => [
    spitAxis[0] + x, spitAxis[1] + Math.cos(angle + phase) * radius,
    spitAxis[2] + Math.sin(angle + phase) * radius,
  ];
  return {angle, radial, grip: radial(42, 14)};
}

function carryAt(time: number) {
  const stance = moveToTable(time);
  const placing = tween(time, placement.start, placement.contact);
  const clear = tween(time, placement.release, placement.free);
  const carrying = pointInFrame3(yawFrame3(stance.root, stance.heading), [0, 112 + stance.bob, 32]);
  const billet: Vec3 = [
    mix(carrying[0], destination[0], placing),
    mix(carrying[1], destination[1], placing),
    mix(carrying[2], destination[2], placing),
  ];
  const reach = (tween(time, placement.start, 4.25) - tween(time, placement.release, placement.free)) * 19;
  const resting = backgroundPerson(stance, {lean: reach, look: .45});
  const gripAt = (side: number): Vec3 => add3(billet, [-5, billetSize[1] + 1.5, side * billetSize[2]]);
  const grips = [gripAt(1), gripAt(-1)] as const;
  const wrists = grips.map((grip, i): Vec3 => grip.map((n, axis) => mix(n, resting.limbs[i].hand[axis], clear)) as Vec3);
  const helper = backgroundPerson(stance, {lean: reach, arms: [wrists[0], wrists[1]], look: .48});
  return {billet, helper, grips, onTable: time >= placement.contact, held: time <= placement.release};
}

export function craftYardPose(time: number) {
  const saw = sawAt(time);
  const spit = spitAt(time);
  const left = backgroundPerson(heldStance([-374, 0, 167], turnYard), {
    lean: 6 + saw.offset * .29, arms: [undefined, saw.handles[0]], look: .54,
  });
  const right = backgroundPerson(heldStance([-173, 0, 167], -turnYard), {
    lean: 6 - saw.offset * .29, arms: [saw.handles[1], undefined], look: .59,
  });
  const cook = backgroundPerson(heldStance([355, 0, 127], -turnYard), {
    lean: 7, arms: [spit.grip, undefined], look: .31,
  });
  const camera = {x: mix(-34, 34, tween(time, 1.45, 9.8)), y: 183, z: -700, focal: 825};
  return {time, saw, spit, left, right, cook, camera, ...carryAt(time)};
}
export type CraftYardPose = ReturnType<typeof craftYardPose>;
