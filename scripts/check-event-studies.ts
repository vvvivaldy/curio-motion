import assert from 'node:assert/strict';
import {scale3, sub3} from '../src/core/frame3';
import type {Vec3} from '../src/core/spatial';
import {soil} from '../src/examples/amber-robot/motion';
import {flightPosition} from '../src/examples/event-flight';
import {attachedBead, dropCues, dropsAt} from '../src/examples/robot-drop-study/motion';
import {
  chiselHead, impactPoint, impacts, signedHeadClearance, stoneBounds, stoneTop, stoneYardPose, toolFaceCorners,
} from '../src/examples/stone-yard/motion';

const difference = (a: Vec3, b: Vec3) => Math.hypot(...sub3(a, b));
const step = .00001;

for (const cue of dropCues) {
  const {flight, contact} = cue;
  const release = flight.time;
  const from = attachedBead(cue, release);
  assert.ok(difference(from, flightPosition(flight, release)) < 1e-8);
  const before = scale3(sub3(from, attachedBead(cue, release - step)), 1 / step);
  const after = scale3(sub3(flightPosition(flight, release + step), from), 1 / step);
  assert.ok(difference(before, after) < .13, 'Drop velocity must be continuous through release');
  assert.ok(contact > release);
  const hit = flightPosition(flight, contact);
  assert.ok(Math.abs(hit[1] + soil[1]) < 1e-8);
  // At Y = soil[1] the drawn soil ellipse is centred 15 units to the right,
  // with radius 36. Keep the contact away from the left rim and central stem.
  assert.ok(hit[0] >= soil[0] - 16 && hit[0] < soil[0] + 10);
  assert.ok(flightPosition(flight, contact - step)[1] > hit[1]);
  assert.ok(dropsAt(contact).some(drop => drop.kind === 'soil' && drop.point[0] === hit[0]));
}
assert.deepEqual(dropsAt(0), []);
assert.deepEqual(dropsAt(8), []);

const initial = stoneYardPose(0);
for (let sample = 0; sample <= 191 * 8; sample++) {
  const pose = stoneYardPose(sample / (24 * 8));
  assert.deepEqual(pose.legs.map(({sole}) => sole), initial.legs.map(({sole}) => sole));
  for (const corner of toolFaceCorners(pose)) {
    assert.ok(signedHeadClearance(corner) >= -1e-8, 'Mallet head crosses the plane of the chisel head');
  }
  for (const chip of pose.chips) {
    const [x, y, z] = chip.point;
    assert.ok(y >= stoneTop - 1e-8);
    if (chip.landed) {
      assert.ok(Math.abs(y - stoneTop) < 1e-8);
      assert.ok(x - chip.size > stoneBounds.lo[0] && x + chip.size < stoneBounds.hi[0]);
      assert.ok(z - chip.size > stoneBounds.lo[2] && z + chip.size < stoneBounds.hi[2]);
    }
  }
}
for (const [index, time] of impacts.entries()) {
  const before = stoneYardPose(time - step);
  const hit = stoneYardPose(time);
  const after = stoneYardPose(time + .04);
  assert.ok(signedHeadClearance(before.hammer.contact) > 0);
  assert.ok(difference(hit.hammer.contact, chiselHead) < 1e-8);
  assert.ok(signedHeadClearance(after.hammer.contact) > 0);
  assert.equal(before.dust.length, 0);
  assert.equal(before.chips.length, index * 6);
  assert.equal(hit.chips.length, before.chips.length + 6);
  assert.deepEqual(hit.dust[0].point, impactPoint);
  for (const chip of hit.chips.slice(-6)) assert.deepEqual(chip.point, impactPoint);
  assert.ok(after.dust.some(puff => puff.alpha > 0));
  assert.ok(after.chips.slice(-6).every(chip => chip.point[1] > stoneTop));
}
const rest = stoneYardPose(6.2);
const end = stoneYardPose(191 / 24);
assert.equal(rest.dust.length, 0);
assert.equal(end.dust.length, 0);
assert.ok(rest.chips.every(chip => chip.landed));
assert.deepEqual(rest.chips, end.chips);
assert.notEqual(rest.camera.x, end.camera.x);
console.log('PASS nozzle release continuity, timed chisel contacts, dust decay and stationary landed chips');
