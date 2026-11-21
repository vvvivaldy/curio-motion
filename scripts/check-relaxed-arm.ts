import assert from 'node:assert/strict';
import { sampleArmDrive, sampleRelaxedArm, type RelaxedArmSpec } from '../src/core/relaxed-arm';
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

const period = .94;
const source = (t: number) => .7 * Math.cos(2 * Math.PI * t / period);
const sample = (time: number, delay: number) => sampleArmDrive(source, time - delay, .10);
for (const spec of [guide, smaller]) {
  assert.deepEqual(sampleRelaxedArm(spec, {upper:.5,forearm:.5,hand:.5}), sampleRelaxedArm(spec,.5));
  assert.deepEqual(sampleRelaxedArm(spec, {upper:0,forearm:0,hand:0}), sampleRelaxedArm(spec));

  const lagged = (time: number) => sampleRelaxedArm(spec, {
    upper:sample(time,0),forearm:sample(time,.052),hand:sample(time,.078),
  });
  const controls = Array.from({length:361},(_,i) => {
    const t = (i - 180) / 1000;
    const arm = lagged(t);
    const forearm = sub3(arm.wrist,arm.elbow);
    near(Math.hypot(...forearm),spec.forearm.length);
    near(Math.hypot(...arm.elbow),spec.upper.length);
    near(Math.hypot(...arm.handDirection),1);
    return { t, angles:[Math.atan2(arm.elbow[2],arm.elbow[1]),
      Math.atan2(forearm[2],forearm[1]),Math.atan2(arm.handDirection[2],arm.handDirection[1])] };
  });

  const peaks = [0,1,2].map(segment =>
    controls.reduce((a,b)=> b.angles[segment]>a.angles[segment]?b:a).t);
  near(peaks[0],0);
  near(peaks[1],.052);
  near(peaks[2],.078);
  assert.deepEqual(lagged(.032),lagged(.032),'Repeated arbitrary seek returns the same pose');
}
assert.equal(sampleArmDrive(()=>0,23,.1),0);
assert.equal(sampleArmDrive(()=>1,0,.1),1);
assert.ok(sample(0,0)<source(0));
assert.throws(() => sampleArmDrive(()=>1.1,0,.1),RangeError);
assert.throws(() => sampleArmDrive(()=>0,0,-1),RangeError);
assert.throws(() => sampleRelaxedArm(guide,{upper:0,forearm:0,hand:NaN}),RangeError);
console.log('Delayed arm drive: distinct maxima, preserved proportions, exact scalar compatibility and hold pass.');
