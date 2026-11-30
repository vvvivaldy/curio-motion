import assert from 'node:assert/strict';
import {add3, dot3, sub3, pointInFrame3, vectorFromFrame3, yawFrame3} from '../src/core/frame3';
import type {Vec3} from '../src/core/spatial';
import type {BackgroundPerson} from '../src/examples/background-person';
import type {BackgroundStance} from '../src/examples/background-walk';
import {billetSize, craftYardPose, placement, sawAt, sawHandleOffset, spitAxis, worktable} from '../src/examples/craft-yard/motion';
import {flightPosition} from '../src/examples/event-flight';
import {dispatchAt, dispatchBeats} from '../src/examples/rain-station/dispatch';
import {gateBeats, gateBounds, rainStationPose, reader, receiverCentre, receiverFrame, trolley, umbrellaAt, umbrellaFalls} from '../src/examples/rain-station/motion';

const epsilon = 1e-7;
const distance = (a: Vec3, b: Vec3) => Math.hypot(...sub3(a, b));
const same = (a: Vec3, b: Vec3) => assert.ok(distance(a, b) < epsilon);
function support(current: BackgroundStance, previous: BackgroundStance) {
  assert.ok(current.feet.some(foot => foot.planted));
  for (const [i, foot] of current.feet.entries()) {
    assert.ok(foot.point[1] >= 0);
    if (foot.planted) {
      assert.equal(foot.point[1], 0);
      if (previous.feet[i].planted) same(foot.point, previous.feet[i].point);
    }
  }
}
function checkArmBends({stance, limbs}: BackgroundPerson) {
  const frame = yawFrame3(stance.root, stance.heading);
  for (const {shoulder, elbow, hand} of limbs) {
    const [, upperY, upperZ] = vectorFromFrame3(frame, sub3(elbow, shoulder));
    const [, lowerY, lowerZ] = vectorFromFrame3(frame, sub3(hand, elbow));
    assert.ok(upperZ * lowerY - upperY * lowerZ > 0, 'Elbow stays on the forward flexion branch');
  }
}

let previousYard = craftYardPose(0);
const destination = craftYardPose(placement.contact).billet;
for (let sample = 0; sample < 1920; sample++) {
  const time = sample / 192;
  const pose = craftYardPose(time);
  support(pose.helper.stance, previousYard.helper.stance);
  checkArmBends(pose.helper);
  for (const person of [pose.left, pose.right, pose.cook]) {
    assert.ok(person.stance.feet.every(foot => foot.planted));
    checkArmBends(person);
  }
  same(pose.left.limbs[1].hand, pose.saw.handles[0]);
  same(pose.right.limbs[0].hand, pose.saw.handles[1]);
  assert.ok(Math.abs(distance(...pose.saw.handles) - 2 * sawHandleOffset) < epsilon);
  same(pose.cook.limbs[0].hand, pose.spit.grip);
  const crank = sub3(pose.spit.grip, add3(spitAxis, [42, 0, 0]));
  assert.ok(Math.abs(Math.hypot(...crank) - 14) < epsilon);
  assert.ok(pose.billet[1] + epsilon >= worktable.top);
  if (pose.held) {
    same(pose.helper.limbs[0].hand, pose.grips[0]);
    same(pose.helper.limbs[1].hand, pose.grips[1]);
  }
  if (pose.onTable) same(pose.billet, destination);
  if (!pose.held) assert.ok(pose.onTable);
  previousYard = pose;
}
assert.equal(destination[1], worktable.top);
assert.ok(destination[0] - billetSize[0] > worktable.left && destination[0] + billetSize[0] < worktable.right);
assert.ok(destination[2] - billetSize[2] > worktable.near && destination[2] + billetSize[2] < worktable.far);
assert.deepEqual(sawAt(4.22), sawAt(5.13));

const {body, cap, hinge, mount, receiver, coupling, bar} = gateBounds;
const stationFixed = [body, cap, hinge, mount];
function boxDistance(point: Vec3, bounds: typeof body) {
  return Math.hypot(...point.map((value, axis) =>
    Math.max(bounds.lo[axis] - value, value - bounds.hi[axis], 0)));
}
function checkPassingArms(person: ReturnType<typeof rainStationPose>['main'], gate: ReturnType<typeof rainStationPose>['gate']) {
  const [x] = person.stance.root;
  if (x < -95 || x > 242) return;
  for (const {shoulder, elbow, hand} of person.limbs) {
    for (const [from, to] of [[shoulder, elbow], [elbow, hand]]) {
      for (let i = 0; i <= 16; i++) {
        const point = from.map((value, axis) => value + (to[axis] - value) * i / 16) as Vec3;
        const barLocal = vectorFromFrame3(gate, sub3(point, gate.origin));
        const receiverLocal = vectorFromFrame3(receiverFrame, sub3(point, receiverCentre));
        assert.ok(Math.min(boxDistance(barLocal, bar), boxDistance(barLocal, coupling), boxDistance(receiverLocal, receiver),
          ...stationFixed.map(box => boxDistance(point, box))) > 11,
          'Keep room for the drawn sleeves and hands past the turnstile');
      }
    }
  }
}
const tap = rainStationPose(gateBeats.tap);
same(tap.card.tip, reader.tap);
same(tap.main.limbs[1].hand, tap.card.hand);
assert.equal(tap.approved, true);
assert.equal(tap.rotation, reader.closedAngle);
assert.ok(rainStationPose(gateBeats.tap - .005).card.active < 1);
assert.equal(rainStationPose(gateBeats.tap - .005).approved, false);
const closedTip = pointInFrame3(yawFrame3(reader.pivot, reader.closedAngle), [0, 0, reader.width]);
assert.ok(distance(closedTip, receiverCentre) < 6 + epsilon);
assert.ok(tap.dispatch.up > 0 && tap.dispatch.up < 1);
assert.equal(dispatchAt(dispatchBeats.signal).up, 1);
assert.equal(dispatchAt(dispatchBeats.depart).train, 0);
assert.ok(dispatchAt(dispatchBeats.lower).train > 50);
assert.ok(dispatchBeats.signal < dispatchBeats.depart);

let previousStation = rainStationPose(0);
let passed = [false, false];
for (let sample = 0; sample < 2304; sample++) {
  const time = sample / 192;
  const pose = rainStationPose(time);
  const {main, follower, detour, dispatch} = pose;
  for (const person of [main, follower, detour, dispatch.actor]) checkArmBends(person);
  support(main.stance, previousStation.main.stance);
  support(follower.stance, previousStation.follower.stance);
  support(detour.stance, previousStation.detour.stance);
  support(dispatch.actor.stance, previousStation.dispatch.actor.stance);
  assert.ok(dispatch.actor.stance.feet.every(foot => foot.planted));
  same(dispatch.actor.limbs[1].hand, dispatch.hand);
  assert.ok(Math.abs(distance(dispatch.hand, dispatch.disc) - 44) < epsilon);
  if (time > 4.70) checkPassingArms(main, pose.gate);
  checkPassingArms(follower, pose.gate);
  checkPassingArms(detour, pose.gate);
  same(main.limbs[0].hand, pose.umbrella.hand);
  same(pose.gate.origin, reader.pivot);
  assert.ok(Math.abs(distance(pose.gateTip, reader.pivot) - reader.width) < epsilon);
  for (const x of [bar.lo[0], bar.hi[0]]) for (const z of [bar.lo[2], bar.hi[2]]) {
    const corner = pointInFrame3(pose.gate, [x, 0, z]);
    assert.ok(corner[2] > cap.hi[2] + .5, 'Wood remains behind the reader housing');
    assert.ok(vectorFromFrame3(receiverFrame, sub3(corner, receiverCentre))[2] < receiver.lo[2] - .5,
      'Wood clears the receiver at both ends of the swing');
  }
  for (const [index, {stance}] of [main, follower].entries()) {
    if (stance.root[0] > reader.pivot[0] - 25 && stance.root[0] < reader.pivot[0] + 30) {
      assert.equal(pose.rotation, reader.openAngle);
      passed[index] = true;
    }
    if (stance.root[0] > trolley.left - 34 && stance.root[0] < trolley.right + 34) {
      assert.ok(trolley.near - stance.root[2] > 29);
    }
  }
  if (detour.stance.root[0] > trolley.left - 31 && detour.stance.root[0] < trolley.right + 31) {
    assert.ok(detour.stance.root[2] - trolley.far > 33);
  }
  previousStation = pose;
}
assert.deepEqual(passed, [true, true]);
same(rainStationPose(5).follower.stance.root, rainStationPose(6.8).follower.stance.root);
for (const {flight, contact} of umbrellaFalls) {
  same(flight.origin, umbrellaAt(flight.time).left);
  assert.ok(contact > flight.time && flightPosition(flight, contact - .001)[1] > 0);
  const land = flightPosition(flight, contact);
  assert.ok(Math.abs(land[1]) < epsilon && land[2] > 97 && land[2] < 203);
  assert.ok(dot3(sub3(land, flight.origin), [0, -1, 0]) > 100);
}
console.log('PASS tool grips, elbow flexion, planted routes, card and gate order, gate and sleeve clearance, umbrella and dispatch');
