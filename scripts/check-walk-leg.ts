import assert from 'node:assert/strict';
import { createProfileWalk } from '../src/core/profile-walk';
import { defaultWalkLegRig, sampleWalkFoot, sampleWalkLeg, type WalkLegSample } from '../src/core/walk-leg';
import { artistHip } from '../src/examples/bookbinder/artist';
import { studioCamera } from '../src/examples/bookbinder/floor';
import { route as studioRoute, studioPose } from '../src/examples/bookbinder/scene';

const scene = {
  stepLength: 36, stepSeconds: .45, turnStepSeconds: .35,
  regularSteps: 7, hipHeight: 83, halfWidth: 9, swingLift: 16, footLead: 19,
};
const sides = ['left', 'right'] as const;
type Point = readonly [number, number];
const deg = (x: number) => x * 180 / Math.PI;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const flexion = (s: WalkLegSample) => deg(2 * Math.acos(distance(s.hip, s.ankle) / 80));
const { heel, toe } = defaultWalkLegRig;
const at = (curve: readonly Point[], u: number): Point => [
  (1-u)**2 * curve[0][0] + 2*u*(1-u)*curve[1][0] + u*u*curve[2][0],
  (1-u)**2 * curve[0][1] + 2*u*(1-u)*curve[1][1] + u*u*curve[2][1],
];
// Independent samples of the complete outer profile boot (artist.ts).
const curves: readonly (readonly Point[])[] = [
  [[-11,-12],[-5,-16],[6,-12]], [[6,-12],[8,-8],[12,-7]], [[12,-7],[22,-8],[25,-4]],
  toe, [[23,0],[6.5,0],[-10,0]], heel, [[-14,-5],[-14,-10],[-11,-12]],
];
const contour = curves.flatMap(curve => Array.from({ length: 35 }, (_, i) => at(curve, i / 34)));
function projected(s: WalkLegSample, [x, y]: Point): Point {
  const c = Math.cos(s.angle), sin = Math.sin(s.angle);
  return [s.ankle[0] + x*c - (y+10)*sin, s.ankle[1] + x*sin + (y+10)*c];
}
function materialPoint(s: WalkLegSample, p: Point): Point {
  const x = p[0] - s.ankle[0], y = p[1] - s.ankle[1];
  const c = Math.cos(s.angle), sin = Math.sin(s.angle);
  return [x*c+y*sin, -x*sin+y*c-10];
}
let samples = 0, maxPenetration = 0, maxLengthError = 0, maxReach = 0, maxContactSpeed = 0;
const legCurves: { time: number; phase: string; kneeX: number; ankleX: number; kneeY: number;
  ankleY: number; hipY: number; flexion: number; heel: number; toe: number; angle: number; contact: string }[] = [];
for (const direction of [1, -1] as const) for (const firstSwing of sides) for (const turnSign of [1, -1] as const) {
  const route = createProfileWalk({ ...scene, direction, firstSwing, turnSign });
  const toWorld = (p: Point, time: number): Point => {
    const q = route.sample(time);
    return [q.pelvis[0] + (Math.cos(q.heading) >= 0 ? p[0] : -p[0]), p[1] + 83 - q.pelvis[1]];
  };
  for (let i = 0; i <= 1800; i++) {
    const t = i * route.duration / 1800, q = route.sample(t);
    const floor = q.pelvis[1] - 83;
    for (const side of sides) {
      const pose = sampleWalkLeg(route, t, side);
      samples++;
      const { hip, knee, ...boot } = pose;
      assert.deepEqual(sampleWalkFoot(route, t, side), boot);
      assert.deepEqual(sampleWalkLeg(route, t, side), { ...boot, hip, knee });
      assert.equal(pose.contact === 'air', !q.feet[side].planted);
      maxReach = Math.max(maxReach, distance(pose.hip, pose.ankle));
      if (q.mode === 'turn') assert.equal(pose.angle, 0);
      else maxLengthError = Math.max(maxLengthError,
        Math.abs(distance(pose.hip, pose.knee) - 40), Math.abs(distance(pose.knee, pose.ankle) - 40));
      const maxY = Math.max(...contour.map(p => projected(pose, p)[1]));
      maxPenetration = Math.max(maxPenetration, maxY - floor);
      assert.ok(maxY <= floor + 1e-8);
      if (pose.contactPoint) {
        assert.equal(pose.contactPoint[1], floor);
        assert.equal(pose.contactStation, q.feet[side].position[0]);
      }
      if (pose.contact === 'heel' || pose.contact === 'toe') {
        const epsilon = 1e-6;
        const a = sampleWalkLeg(route, t - epsilon, side), b = sampleWalkLeg(route, t + epsilon, side);
        if (a.contact !== pose.contact || b.contact !== pose.contact) continue;
        const point = materialPoint(pose, pose.contactPoint!);
        const speed = distance(toWorld(projected(a, point),t-epsilon), toWorld(projected(b, point),t+epsilon)) / (2*epsilon);
        maxContactSpeed = Math.max(maxContactSpeed, speed);
        assert.ok(speed < 1e-5, `contact speed ${speed} at ${t} ${pose.contact}`);
      }
    }
  }

  for (const step of [route.steps[4], route.steps[route.steps.length - 5]]) {
    const swing = (u: number) => sampleWalkLeg(route, step.liftOff + u * (step.land-step.liftOff), step.side);
    assert.ok(swing(.35).knee[0] - swing(.35).ankle[0] > 20);
    assert.ok(swing(.94).ankle[0] > swing(.94).knee[0]);
    assert.ok(flexion(swing(.45)) - flexion(swing(.94)) > 25);
    const landing = sampleWalkLeg(route, step.land, step.side);
    assert.equal(landing.contact, 'heel');
    assert.ok(landing.angle < 0);
    const flat = sampleWalkLeg(route, step.land + .13, step.side);
    assert.equal(flat.contact, 'flat');
    const next = route.steps.find(s => s.side === step.side && s.start >= step.land)!;
    const toeOff = sampleWalkLeg(route, next.liftOff, step.side);
    assert.equal(toeOff.contact, 'toe');
    assert.ok(toeOff.angle > 0);
  }
  // Screen-world knee stays continuous when facing changes during the turn.
  const middle = (route.passages[1].start + route.passages[1].end) / 2;
  for (const side of sides) {
    const left = sampleWalkLeg(route, middle - 1e-6, side), right = sampleWalkLeg(route, middle + 1e-6, side);
    assert.ok(distance(toWorld(left.knee, middle-1e-6), toWorld(right.knee, middle+1e-6)) < .002);
  }

  if (direction === 1 && firstSwing === 'left' && turnSign === 1) {
    const step = route.steps[4];
    const next = route.steps[6];
    for (let i = 0; i <= 160; i++) {
      const from = step.land - .12, to = next.land + .13;
      const t = from + (to - from) * i / 160;
      const s = sampleWalkLeg(route, t, step.side);
      const q = route.sample(t);
      const floor = q.pelvis[1] - 83;
      const heelY = Math.max(...Array.from({length:101}, (_, j) => projected(s, at(heel,j/100))[1]));
      const toeY = Math.max(...Array.from({length:101}, (_, j) => projected(s, at(toe,j/100))[1]));
      legCurves.push({ time:t, phase:q.phase, kneeX:s.knee[0], ankleX:s.ankle[0], kneeY:s.knee[1],
        ankleY:s.ankle[1], hipY:s.hip[1], flexion:flexion(s), heel:floor-heelY, toe:floor-toeY,
        angle:deg(s.angle), contact:s.contact });
    }
  }
}
assert.ok(maxLengthError < 1e-10);
const route = createProfileWalk(scene);
const originalRoute = createProfileWalk({ ...scene, footLead: 0 });
assert.deepEqual(route.passages, originalRoute.passages);
assert.equal(route.duration, originalRoute.duration);
for (const [i, step] of route.steps.entries()) {
  const original = originalRoute.steps[i];
  assert.deepEqual([step.start, step.liftOff, step.land], [original.start, original.liftOff, original.land]);
  if (step.kind !== 'regular') assert.deepEqual(step.to, original.to);
}
const { footLead: _lead, ...legacy } = scene;
assert.deepEqual(createProfileWalk(legacy).steps, originalRoute.steps);
assert.throws(() => createProfileWalk({ ...scene, footLead: scene.stepLength }), RangeError);
const base = sampleWalkLeg(route, 0, 'left');
const adjusted = sampleWalkLeg(route, 0, 'left', { hip: [2, -83], footOffset: [1, 2],
  rig: { ...defaultWalkLegRig, thigh: 41, shin: 40 } });
assert.deepEqual(adjusted.hip, [2,-83]);
assert.deepEqual(adjusted.ankle, [base.ankle[0]+1,base.ankle[1]+2]);
assert.ok(Math.abs(distance(adjusted.hip, adjusted.knee) - 41) < 1e-10);
assert.ok(Math.abs(distance(adjusted.knee, adjusted.ankle) - 40) < 1e-10);
assert.throws(() => sampleWalkLeg(route, 0, 'left', { footOffset:[0,30] }), RangeError);
const displaced = sampleWalkFoot(route, 0, 'left', {
  footOffset: [0, 30], rig: { ankleInBoot: defaultWalkLegRig.ankleInBoot, heel, toe },
});
assert.deepEqual(displaced.ankle, [base.ankle[0], base.ankle[1] + 30]);
assert.deepEqual(displaced.contactPoint, [base.contactPoint![0], base.contactPoint![1] + 30]);
assert.equal(displaced.contactStation, base.contactStation);
const lightRoute = createProfileWalk({ ...scene, motionProfile: 'light' });
const fluidRoute = createProfileWalk({ ...scene, motionProfile: 'fluid' });
assert.deepEqual(fluidRoute.steps, lightRoute.steps);
assert.deepEqual(fluidRoute.passages, lightRoute.passages);
assert.equal(fluidRoute.duration, lightRoute.duration);
for (const [i, step] of lightRoute.steps.entries()) {
  const original = route.steps[i];
  assert.deepEqual([step.start, step.liftOff, step.land, step.side, step.kind],
    [original.start, original.liftOff, original.land, original.side, original.kind]);
  if (step.kind !== 'start') assert.deepEqual(step.to, original.to);
}
assert.deepEqual(lightRoute.passages, route.passages);
assert.equal(lightRoute.duration, route.duration);
for (const passage of lightRoute.passages.filter(p => p.mode !== 'turn')) {
  const middle = (passage.start + passage.end) / 2;
  const advance = lightRoute.sample(middle + scene.stepSeconds / 2).pelvis[0]
    - lightRoute.sample(middle - scene.stepSeconds / 2).pelvis[0];
  assert.ok(Math.abs(Math.abs(advance) - scene.stepLength) < 1e-10);
}
const swing = route.steps[4];
const swingSpan = swing.land - swing.liftOff;
const markers = [
  ['Отрыв носка', swing.liftOff], ['Колено ведёт', swing.liftOff + .35*swingSpan],
  ['Голень разгибается', swing.liftOff + .80*swingSpan], ['Стопа впереди',swing.liftOff + .94*swingSpan],
  ['Касание пяткой', swing.land], ['Вся подошва', swing.land + .13],
].map(([label, t]) => {
  const time = Number(t);
  const s = sampleWalkLeg(route,time,swing.side);
  return {label,time,frame:Math.round(time*24),kneeX:s.knee[0],ankleX:s.ankle[0],
    kneeY:s.knee[1],ankleY:s.ankle[1],hipY:s.hip[1],contact:s.contact,angle:deg(s.angle),flexion:flexion(s)};
});
// Measure the projected film geometry, including the scene's moving pelvis and 3D knee.
function studioLegAt(time: number, side: 'left' | 'right') {
  const { artist, x, y, nearGroundY, farGroundY } = studioPose(time);
  const near = side === (artist.facing === 1 ? 'right' : 'left');
  const { knee, ankle, angle, contact } = (near ? artist.nearLeg : artist.farLeg)!;
  const hip = artistHip(artist, near ? 'near' : 'far');
  const groundY = near ? nearGroundY : farGroundY;
  const [tx, ty] = [knee[0] - hip[0], knee[1] - hip[1]];
  const [sx, sy] = [ankle[0] - knee[0], ankle[1] - knee[1]];
  return {
    time, contact, kneeX: tx, ankleFromPelvisX: ankle[0], ankleX: ankle[0] - hip[0], ankleY: (y - groundY) / studioCamera.scale + ankle[1],
    footWorldX: artist.facing * x / studioCamera.scale + ankle[0],
    shinAngle: deg(Math.atan2(sx, sy)),
    flexion: deg(Math.atan2(Math.abs(tx * sy - ty * sx), tx * sx + ty * sy)), angle: deg(angle),
  };
}

const studioSteps = ['outbound', 'return'].flatMap(mode =>
  studioRoute.steps.filter(step => step.mode === mode && step.kind === 'regular').slice(1, -1));
const studioChecks = studioSteps.map(step => {
  const span = step.land - step.liftOff;
  const stanceStart = studioLegAt(step.start, step.side);
  const swing = Array.from({ length: 101 }, (_, i) => studioLegAt(step.liftOff + span * i / 100, step.side));
  const kneeX = swing.map(p => p.kneeX);
  let peakSoFar = kneeX[0], maxSecondAdvance = 0;
  for (const [i, x] of kneeX.entries()) {
    peakSoFar = Math.max(peakSoFar, x);
    // A reversal requires appreciable retreat and a second advance from the same recess.
    maxSecondAdvance = Math.max(maxSecondAdvance, Math.min(peakSoFar, Math.max(...kneeX.slice(i))) - x);
  }
  const flexPeak = swing.reduce((a, b) => b.flexion > a.flexion ? b : a);
  const anklePeak = swing.reduce((a, b) => b.ankleY < a.ankleY ? b : a);
  const flexPhase = (flexPeak.time - step.liftOff) / span;
  const anklePhase = (anklePeak.time - step.liftOff) / span;
  const flexGain = flexPeak.flexion - swing[0].flexion;
  assert.ok(maxSecondAdvance < 5, `projected knee advances twice at ${step.start}: ${maxSecondAdvance}`);
  assert.ok(flexPhase > .12 && flexPhase < .45 && flexGain > 4, `early swing flexion at ${step.liftOff}`);
  assert.ok(anklePhase > .10 && anklePhase < .70 && anklePeak.ankleY < swing[0].ankleY - 1,
    `ankle lift after release at ${step.liftOff}`);
  const release = swing[0];
  assert.equal(release.contact, 'toe');
  assert.ok(release.ankleFromPelvisX < -24 && release.kneeX < -2.5
    && release.kneeX < stanceStart.kneeX - 3.5,
    `rear ankle and thigh at release ${step.side} ${step.start}`);
  const earlyShinX = swing[32].ankleX - swing[32].kneeX;
  const lateShinX = swing[94].ankleX - swing[94].kneeX;
  const lateFlex = swing[94].flexion;
  assert.ok(earlyShinX < -12 && lateShinX > 1 && lateShinX - earlyShinX > 19,
    `lower leg follows the thigh at ${step.start}: ${earlyShinX} → ${lateShinX}`);
  assert.ok(flexPeak.flexion - lateFlex > 35 && lateFlex < 30, `extension before landing at ${step.start}`);
  const landing = swing[100];
  assert.equal(landing.contact, 'heel');
  assert.ok(landing.ankleX - landing.kneeX > .75 && landing.angle < -10,
    `raised toe and leading ankle at heel strike ${step.side} ${step.land}`);
  const speeds = swing.slice(1, -1).map((_, i) => ({
    phase: (i + 1) / 100,
    forward: (swing[i + 2].footWorldX - swing[i].footWorldX) * 50,
    shin: (swing[i + 2].shinAngle - swing[i].shinAngle) * 50,
  }));
  const peakForwardPhase = speeds.reduce((a, b) => b.forward > a.forward ? b : a).phase;
  const peakShinPhase = speeds.reduce((a, b) => b.shin > a.shin ? b : a).phase;
  assert.ok(peakForwardPhase > .56 && peakForwardPhase < .74, `ankle speed peak at ${step.start}`);
  assert.ok(peakShinPhase > .54 && peakShinPhase < .76, `shin extension peak at ${step.start}`);
  for (let i = 32; i <= 83; i++)
    assert.ok(swing[i + 1].angle - swing[i].angle < -.20, `interrupted foot pitch at ${step.start} phase ${i}`);

  const h = span * 1e-4;
  const at = (t: number) => studioLegAt(t, step.side);
  const rate = (t: number, key: 'angle' | 'ankleY', direction: -1 | 1) =>
    direction * (-3 * at(t)[key] + 4 * at(t + direction * h)[key] - at(t + direction * 2 * h)[key]) / (2 * h);
  const releaseRate = rate(step.liftOff, 'angle', 1);
  assert.ok(releaseRate > 100, `toe rocker should carry angular velocity into swing at ${step.liftOff}`);
  for (const time of [step.liftOff, step.land])
    assert.ok(Math.abs(rate(time, 'angle', 1) - rate(time, 'angle', -1)) < .02, `pitch rate join at ${time}`);
  let first = step.liftOff + .60 * span, last = step.liftOff + .84 * span;
  for (let i = 0; i < 28; i++) {
    const middle = (first + last) / 2;
    if (at(middle).angle > 0) first = middle;
    else last = middle;
  }
  const flatTime = (first + last) / 2;
  const flatSpeedJump = Math.abs(rate(flatTime, 'ankleY', 1) - rate(flatTime, 'ankleY', -1));
  assert.ok(flatSpeedJump < .1, `vertical ankle speed at airborne flat pitch ${flatTime}`);
  return { side: step.side, mode: step.mode, start: step.start, landingShinX: landing.ankleX - landing.kneeX,
    landingPitch: landing.angle, releaseAnkleX: release.ankleFromPelvisX,
    releaseKneeFromHipX: release.kneeX, peakForwardPhase, peakShinPhase, releaseRate, flatSpeedJump, maxSecondAdvance, flexPhase, flexGain, anklePhase, earlyShinX, lateShinX, lateFlex };

});
assert.ok(studioChecks.length > 0);
if (process.argv.includes('--walk-leg-json')) {
  const comparisonStep = studioSteps[1];
  const studioCurves = Array.from({ length: 125 }, (_, i) => studioLegAt(
    comparisonStep.start + (comparisonStep.land - comparisonStep.start) * i / 124, comparisonStep.side));
  const studioFrames = Array.from({ length: 9 }, (_, i) => ({ frame: i + 39,
    ...studioLegAt((i + 39) / 24, comparisonStep.side) }));
  console.log(JSON.stringify({ result:'PASS', samples, maxPenetration, maxLengthError, maxReach,
    maxContactSpeed, markers, legCurves, studioChecks, studioCurves, studioFrames,
    studioStep: { start:comparisonStep.start, liftOff:comparisonStep.liftOff, land:comparisonStep.land },
  }, null, 2));
} else {
  console.log(`walk-leg PASS: ${samples} profile poses, ${studioChecks.length} projected steps`);
}
