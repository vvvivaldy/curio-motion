import {add3, pointInFrame3, yawFrame3} from '../../core/frame3';
import type {Point2, Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {backgroundPerson} from '../background-person';
import {createBackgroundWalk, straightLane} from '../background-walk';
import {descendingPlaneTime, flightPosition, type FlightStart} from '../event-flight';
import {dispatchAt} from './dispatch';

export const reader = {tap: [32, 109, 102] as Vec3, pivot: [64, 108, 110] as Vec3, width: 94, closedAngle: -.48, openAngle: 1.48};
export const receiverCentre = pointInFrame3(yawFrame3(reader.pivot, reader.closedAngle), [0, 0, reader.width + 6]);
export const receiverFrame = yawFrame3(receiverCentre, reader.closedAngle);
export const gateBounds = {
  body: {lo: add3(reader.tap, [-14, -109, -22]), hi: add3(reader.tap, [23, -8, 3])},
  cap: {lo: add3(reader.tap, [-13, -11, -25]), hi: add3(reader.tap, [25, 0, 4])},
  hinge: {lo: add3(reader.pivot, [-10, -12, -10]), hi: add3(reader.pivot, [10, 9, 10])},
  mount: {lo: add3(reader.pivot, [-14, -13, -10]), hi: add3(reader.pivot, [4, -5, 7])},
  receiver: {lo: [-7, -reader.pivot[1], -4], hi: [7, 6, 10]},
  coupling: {lo: [-4, -4, 7], hi: [4, 4, 17]},
  bar: {lo: [-4, -6, 13], hi: [4, 5, reader.width]},
} satisfies Record<string, {lo: Vec3; hi: Vec3}>;
export const trolley = {left: 242, right: 336, near: 176, far: 224};
export const gateBeats = {tap: 98 / 24, open: 115 / 24, close: 261 / 24, closed: 278 / 24};
const mainRest: Point2 = [-35, 139], queueRest: Point2 = [-163, 139];
function gateLane(from: Point2, to: Point2) {
  return (u: number): Point2 => {
    const x = mix(from[0], to[0], u);
    const shoulderClearance = 23 * tween(x, -33, 19) * (1 - tween(x, 163, 224));
    return [x, mix(from[1], to[1], u) + shoulderClearance];
  };
}
const towardGate = createBackgroundWalk({start: .22, end: 3.27, steps: 9, route: straightLane([-319, 139], mainRest)});
const throughGate = createBackgroundWalk({start: 4.98, end: 9.70, steps: 12, route: gateLane(mainRest, [405, 139])});
export const rainStationMainFootfalls = [...towardGate.contacts, ...throughGate.contacts];
const queueApproach = createBackgroundWalk({start: .84, end: 4.46, steps: 10, route: straightLane([-478, 139], queueRest)});
const queuePass = createBackgroundWalk({start: 7.03, end: 10.72, steps: 10, route: gateLane(queueRest, [183, 139])});
export const bypassWalk = createBackgroundWalk({start: .47, end: 11.43, steps: 22, route: u => [
  mix(465, -403, u),
  254 + 54 * tween(u, .055, .181) * (1 - tween(u, .345, .51)),
]});
const umbrellaWidth = 44;
export const canopyHalfSpan = umbrellaWidth;

function mainStance(time: number) {
  return time < 4.98 ? towardGate(time) : throughGate(time);
}

export function umbrellaAt(time: number) {
  const {root, bob, energy} = mainStance(time);
  const hand = add3(root, [33, 114 + bob * .6, 13]);
  const crown = add3(hand, [-14 + energy * 2.5, 87, -2]);
  const left: Vec3 = [crown[0] - umbrellaWidth, crown[1] - 17, crown[2]];
  return {hand, crown, left};
}

const departures = [2.22, 4.63, 7.79, 8.54].map((time, i) => {
  const epsilon = .0001;
  const from = umbrellaAt(time - epsilon).left, to = umbrellaAt(time + epsilon).left;
  const flight: FlightStart = {
    time, origin: umbrellaAt(time).left,
    velocity: [(to[0] - from[0]) / (2 * epsilon) * .67 - 15, -18 - i * 4, 0],
    gravity: 603,
  };
  return {flight, contact: descendingPlaneTime(flight, 0)};
});
export const umbrellaFalls = departures;

function cardAt(time: number, dryHand: Vec3) {
  const active = tween(time, 3.52, gateBeats.tap) * (1 - tween(time, 4.27, 4.66));
  const handGoal: Vec3 = [reader.tap[0] - 12, reader.tap[1] + 3, reader.tap[2] + 1];
  const hand = handGoal.map((v, i) => mix(dryHand[i], v, active)) as Vec3;
  const tip = add3(hand, [12, -3, -1]);
  return {active, hand, tip};
}

function armByCoat(person: ReturnType<typeof backgroundPerson>, ready: number) {
  const x = person.stance.root[0];
  const amount = ready * tween(x, -46, -12) * (1 - tween(x, 155, 196));
  const close = person.body(17.5, 73, -5);
  return person.limbs[1].hand.map((v, axis) => mix(v, close[axis], amount)) as Vec3;
}

export function rainStationPose(time: number) {
  const stance = mainStance(time);
  const umbrella = umbrellaAt(time);
  const lean = 9 * tween(time, 3.49, 4.05) * (1 - tween(time, 4.27, 4.77));
  const resting = backgroundPerson(stance, {lean, look: .3});
  const card = cardAt(time, armByCoat(resting, tween(time, 4.64, 5.04)));
  const main = backgroundPerson(stance, {lean, arms: [umbrella.hand, card.hand], look: .2 + card.active * .65});
  const followerStance = time < 7.03 ? queueApproach(time) : queuePass(time);
  const followerResting = backgroundPerson(followerStance, {look: -.13});
  const follower = backgroundPerson(followerStance, {arms: [undefined, armByCoat(followerResting, 1)], look: -.13});
  const detour = backgroundPerson(bypassWalk(time), {look: .27});
  const opening = tween(time, gateBeats.tap, gateBeats.open) * (1 - tween(time, gateBeats.close, gateBeats.closed));
  const rotation = mix(reader.closedAngle, reader.openAngle, opening);
  const gate = yawFrame3(reader.pivot, rotation);
  const gateTip = pointInFrame3(gate, [0, 0, reader.width]);
  const camera = {x: mix(-45, 25, tween(time, 1.75, 11.80)), y: 210, z: -675, focal: 820};
  const drops = departures.flatMap(({flight, contact}) => {
    if (time < flight.time || time > contact + .31) return [];
    const land = time >= contact;
    return [{point: flightPosition(flight, Math.min(time, contact)), land, age: time - (land ? contact : flight.time)}];
  });
  return {time, camera, main, follower, detour, gate, gateTip, rotation, umbrella, card, drops, dispatch: dispatchAt(time),
    approved: time >= gateBeats.tap && time < gateBeats.close};
}
export type RainStationPose = ReturnType<typeof rainStationPose>;
