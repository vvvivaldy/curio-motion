import assert from 'node:assert/strict';
import { sampleRelaxedArm, type RelaxedArmSpec } from '../src/core/relaxed-arm';
import { dot3, sub3, unit3 } from '../src/core/frame3';

const guide: RelaxedArmSpec = {
  upper: { length: 49, pitch: -.1, spread: .18 },
  forearm: { length: 41, flexion: .39, spread: -.1 },
  wrist: { pitch: .15, spread: -.05 },
  swing: { pitch: .18, flexion: .08 },
};
const smaller: RelaxedArmSpec = {
  ...guide,
  upper: { ...guide.upper, length: 18, spread: .29 },
  forearm: { ...guide.forearm, length: 13, spread: -.06 },
};
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} differs from ${b}`);
for (const spec of [guide, smaller]) {
  const rest = sampleRelaxedArm(spec);
  const forearmRest = unit3(sub3(rest.wrist, rest.elbow));
  assert.ok(rest.elbow[0] > rest.wrist[0], 'Elbow widens the relaxed silhouette');
  assert.ok(rest.elbow[2] < 0 && rest.wrist[2] > 0, 'Forearm flexes forward past the elbow');
  assert.ok(dot3(forearmRest, rest.handDirection) < .999, 'Hand eases away from the forearm axis');
  let previous = sampleRelaxedArm(spec, -1);
  for (let tick = -100; tick <= 100; tick++) {
    const pose = sampleRelaxedArm(spec, tick / 100);
    near(Math.hypot(...pose.elbow), spec.upper.length);
    near(Math.hypot(...sub3(pose.wrist, pose.elbow)), spec.forearm.length);
    near(Math.hypot(...pose.handDirection), 1);
    assert.ok(pose.wrist[2] >= previous.wrist[2], 'The wrist advances with the forward drive');
    assert.ok(Math.hypot(...sub3(pose.wrist, previous.wrist)) < .3, 'No joint jump across swing');
    previous = pose;
  }
  assert.deepEqual(sampleRelaxedArm(spec, 0), rest, 'Seeking to zero restores the exact held pose');
}
assert.throws(() => sampleRelaxedArm(guide, 1.001), RangeError);
assert.throws(() => sampleRelaxedArm(guide, NaN), RangeError);
assert.throws(() => sampleRelaxedArm({ ...guide, upper: { ...guide.upper, length: 0 } }), RangeError);
console.log('Relaxed arm: two proportions, fixed lengths, continuous swing, exact rest and wrist axis pass.');
