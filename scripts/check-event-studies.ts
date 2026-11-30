import assert from 'node:assert/strict';
import {sub3} from '../src/core/frame3';
import type {Vec3} from '../src/core/spatial';
import {localPoint} from '../src/core/spatial';
import {benchY, homeCan} from '../src/examples/amber-robot/motion';
import {canAnchors, gripperContact} from '../src/examples/amber-robot/model';
import {flightPosition} from '../src/examples/event-flight';
import {lip, nozzleOut, planter} from '../src/examples/robot-drop-study/layout';
import {pours, waterAt, waterRelease, wateringCan, wateringRobot} from '../src/examples/robot-drop-study/motion';
import {
  chiselHead, impactPoint, impacts, signedHeadClearance, stoneBounds, stoneTop, stoneYardPose, toolFaceCorners,
} from '../src/examples/stone-yard/motion';

const difference = (a: Vec3, b: Vec3) => Math.hypot(...sub3(a, b));
const step = .00001;

for (const pour of pours) {
  let previousContact = 0;
  for (let i = 0; i <= 180; i++) {
    const birth = pour.start + (pour.end - pour.start) * i / 180;
    const {flight, contact} = waterRelease(pour, birth);
    const opening = localPoint(lip, wateringCan(birth));
    assert.ok(Math.hypot(opening[0] - flight.origin[0], opening[1] + flight.origin[1]) < 1e-8);
    assert.ok(planter.y - opening[1] >= 78, 'Show clear vertical distance to the soil');
    assert.ok(opening[0] > planter.x - planter.radiusX && opening[0] < planter.x,
      'The spout is already above the open area of the pot');
    const direction = localPoint([lip[0] + nozzleOut[0], lip[1] + nozzleOut[1]], wateringCan(birth));
    assert.ok(direction[1] > opening[1] && flight.velocity[1] < 0);
    assert.ok(contact > previousContact);
    previousContact = contact;
    const hit = flightPosition(flight, contact);
    assert.ok(Math.abs(hit[1] + planter.y) < 1e-8);
    // Leave room for the ribbon and the splash on the actual soil ellipse.
    assert.ok(Math.abs(hit[0] - planter.x) < 10 && planter.stemX - hit[0] > 18);
    assert.ok(flightPosition(flight, contact - step)[1] > hit[1]);
  }
  const firstHit = waterRelease(pour, pour.start).contact;
  for (let time = firstHit + .02; time <= pour.end - .012; time += 1 / 96) {
    const [running] = waterAt(time);
    const [first] = running.stream;
    const last = running.stream.at(-1)!;
    const mouth = localPoint(lip, wateringCan(time));
    assert.ok(Math.hypot(first.point[0] - mouth[0], first.point[1] - mouth[1]) < 1e-7);
    assert.ok(Math.abs(last.point[1] - planter.y) < 1e-5);
    assert.ok(running.stream.some(sample => sample.width >= 4.5) && running.impact!.power > 0);
  }
  const tail = waterAt(pour.end + .22)[0];
  const lipAfter = localPoint(lip, wateringCan(pour.end + .22));
  assert.ok(tail.stream[0].point[1] - lipAfter[1] > 32, 'Released water must keep falling');
  assert.ok(Math.abs(tail.stream.at(-1)!.point[1] - planter.y) < 1e-5);
}
for (let frame = 2.1 * 192; frame < 7.1 * 192; frame++) {
  const rig = wateringRobot(frame / 192);
  const grip = localPoint(gripperContact, rig.arms[1].frame);
  assert.ok(Math.hypot(grip[0] - rig.grip[0], grip[1] - rig.grip[1]) < 1e-7);
}
for (const time of [2.1, 7.1]) {
  const can = wateringCan(time);
  assert.deepEqual(can, homeCan);
  assert.equal(localPoint(canAnchors.base, can)[1], benchY);
}
assert.deepEqual(waterAt(0), []);
assert.deepEqual(waterAt(8), []);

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
console.log('PASS visible watering clearance, continuous stream and soil contact; chisel impact, dust decay and settled chips');
