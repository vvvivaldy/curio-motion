import type {Graphics} from 'pixi.js';
import {add3} from '../../core/frame3';
import {perspectiveScale, type PerspectiveCamera} from '../../core/perspective';
import type {Point2, Vec3} from '../../core/spatial';
import {mix, sampleTravel, tween} from '../../core/time';
import {backgroundPerson, floorMark, paintBackgroundPerson, paintPersonHand, type PersonStyle} from '../background-person';
import {heldStance} from '../background-walk';
import {path3, type Project3} from '../rigid-study-art';

export const dispatchBeats = {raise: 3.40, signal: 5.29, depart: 5.62, lower: 6.82, rest: 8.12};
const stance = heldStance([-252, 0, -157], 1.24);
const uniform: PersonStyle = {
  coat: 0x405c71, lining: 0x344a5a, trousers: 0x394851, skin: 0xd19b75, hat: 0x343f51, scarf: 0xbeab84,
};

export function dispatchAt(time: number) {
  const up = tween(time, dispatchBeats.raise, dispatchBeats.signal) *
    (1 - tween(time, dispatchBeats.lower, dispatchBeats.rest));
  const rest = backgroundPerson(stance, {lean: 3.2 * up, look: .24 + .28 * up});
  const low = rest.body(19, 82, 9);
  const high = rest.body(17, 157, 51);
  const hand = low.map((value, i) => mix(value, high[i], up)) as Vec3;
  const pocket = rest.body(-13, 85, 3);
  const actor = backgroundPerson(stance, {lean: 3.2 * up, arms: [pocket, hand], look: .24 + .28 * up});
  const angle = mix(-.86, 1.47, up);
  const gripToDisc: Vec3 = [Math.cos(angle) * 44, Math.sin(angle) * 44, 0];
  const disc = add3(hand, gripToDisc);
  const butt = add3(hand, [-gripToDisc[0] * .32, -gripToDisc[1] * .32, 0]);
  const train = 1020 * sampleTravel(time, {start: dispatchBeats.depart, end: 12.55, ramp: 1.75}).progress;
  return {actor, hand, disc, butt, up, train};
}
type Dispatch = ReturnType<typeof dispatchAt>;

export function drawDispatcher(g: Graphics, p: Project3, camera: PerspectiveCamera, {actor, hand, disc, butt, up}: Dispatch) {
  floorMark(g, p, actor.stance.root, 44, 19, 0x3f5459, .31);
  for (const foot of actor.stance.feet) floorMark(g, p, foot.point, 19, 8, 0x3a5257, .27);
  paintBackgroundPerson(g, p, actor, uniform);
  const badge = p(actor.body(5, 118, 15));
  g.roundRect(badge[0] - 3, badge[1] - 3, 6, 7, 1.5).fill(0xc7a660).stroke({color: 0x424b4c, width: .9});
  const band = p(actor.body(5, 171, 11));
  g.moveTo(band[0] - 11, band[1] + 2).quadraticCurveTo(band[0] - 4, band[1] - 3, band[0] + 8, band[1] - 3)
    .stroke({color: 0xb7955c, width: 2.1, cap: 'round'});
  const scale = perspectiveScale(hand[2], camera);
  path3(g, p, [butt, hand, disc], {color: 0x4d4740, width: 4.8 * scale});
  path3(g, p, [butt, hand, disc], {color: 0xcaa874, width: 2.9 * scale});
  const [x, y] = p(disc);
  g.circle(x, y, 13.5 * scale).fill(0xa94d46).stroke({color: 0x55453f, width: 1.5 * scale});
  g.circle(x, y, 9.35 * scale).fill(0xe4d0a4).stroke({color: 0xc18463, width: 1.35 * scale});
  g.circle(x - 1.5 * scale, y - 1.1 * scale, 5.25 * scale)
    .fill({color: 0xf4e6c9, alpha: .55 + .45 * up});
  paintPersonHand(g, p, actor, uniform, 1);
}
