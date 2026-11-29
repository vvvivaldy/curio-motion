import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import type {SpringImpulse} from '../src/core/spring';
import {artistHip, artistShoulder, type ArtistPose} from '../src/examples/bookbinder/artist';
import {studioCamera} from '../src/examples/bookbinder/floor';
import {forwardJumpPose, heavyForwardJumpPose, heavyLanding, jumpFrames, jumpPose, landing} from '../src/examples/bookbinder/jump-motion';
import {bookbinderJumpSettings,bookbinderLandingStudySettings} from '../src/examples/bookbinder/jump-settings';

import {drawnOutsoles} from './lib/bookbinder-outsoles';

// Measure the shaft of the drawn trunk from mid-hip to mid-shoulder.
function trunkInclination(artist: ArtistPose) {
  const [rightX, rightY] = artistShoulder(artist, 'right');
  const [leftX, leftY] = artistShoulder(artist, 'left');
  const [nearX, nearY] = artistHip(artist, 'near');
  const [farX, farY] = artistHip(artist, 'far');
  return Math.atan2(rightX + leftX - nearX - farX, nearY + farY - rightY - leftY) * 180 / Math.PI;
}

const {fps, durationInFrames} = bookbinderJumpSettings;
const {crouch, takeoff, contact, flat, settled} = jumpFrames;
const subframes = 16;
const {scale} = studioCamera;
const epsilon = 1e-8;

function checkJump(key: string, sample: typeof jumpPose, travelPx = 0, {
  impulse = landing,
  stillFrame = settled,
  lengthInFrames = durationInFrames,
}: {impulse?: SpringImpulse; stillFrame?: number; lengthInFrames?: number} = {}) {
  const stats = {samples: (lengthInFrames - 1) * subframes + 1, samplingHz: subframes * fps,
    maxFloorPenetrationPx: 0, maxSupportToeErrorPx: 0, maxFlatDriftPx: 0,
    minAirborneClearanceAtExportFramesPx: Infinity, maxAirborneClearancePx: 0,
    maxBoneLengthError: 0, minimumKneeFlexionDegrees: Infinity, maximumKneeFlexionDegrees: 0,
    maximumCompression: 0, peakCompressionFrame: contact as number, maximumRebound: 0};
  const initial = sample(0);
  const backswingLean = trunkInclination(sample(crouch / fps).artist);
  if (travelPx) assert.ok(backswingLean >= 27 && backswingLean <= 33, 'Readable forward hinge at the backswing');
  const destination = sample(stillFrame / fps);
  assert.ok(Math.abs(destination.x - initial.x - travelPx) < epsilon);
  for (const side of ['far', 'near'] as const) {
    assert.ok(Math.abs(destination.feet[side].pivotX - initial.feet[side].pivotX - travelPx) < epsilon);
  }
  const destinationOutsoles = drawnOutsoles(destination.artist);
  const initialOutsoles = drawnOutsoles(initial.artist);
  let reboundStarted = false;
  const reportFrames: {frame: number; farClearance: number; nearClearance: number; pelvisHeight: number;
    pelvisX: number; nearToeX: number; trunkDegrees: number}[] = [];
  for (let tick = 0; tick < stats.samples; tick++) {
    const frame = tick / subframes;
    const pose = sample(frame / fps);
    const outlines = drawnOutsoles(pose.artist);
    const supported = frame <= takeoff || frame >= contact;
    const gaps = {far: 0, near: 0};
    for (const side of ['far', 'near'] as const) {
      const {hip, knee, ankle, groundY, pivotX} = pose.feet[side];
      const {bottom, vertices} = outlines[side];
      assert.equal(vertices.length, 8, 'The captured path must be the profile outsole');
      const gap = groundY - (pose.y + scale * bottom);
      gaps[side] = gap;
      stats.maxFloorPenetrationPx = Math.max(stats.maxFloorPenetrationPx, -gap);
      assert.ok(gap >= -epsilon, `Outsole entered the floor at ${frame} (${side})`);
      if (supported) {
        const [toeX, toeY] = vertices[4];
        const anchor = frame >= contact ? destination : initial;
        const error = Math.hypot(pose.x + scale * toeX - anchor.feet[side].pivotX,
          pose.y + scale * toeY - groundY, pivotX - anchor.feet[side].pivotX);
        stats.maxSupportToeErrorPx = Math.max(stats.maxSupportToeErrorPx, error);
        assert.ok(Math.abs(gap) < epsilon && error < epsilon, `Contact or toe lock failed at ${frame} (${side})`);
        if (frame <= jumpFrames.roll || frame >= (travelPx ? contact : flat)) {
          const reference = frame >= contact ? destinationOutsoles : initialOutsoles;
          vertices.forEach(([x,y], i) => {
            const [restX, restY] = reference[side].vertices[i];
            const drift = Math.hypot(pose.x + x*scale - anchor.x - restX*scale, pose.y + y*scale - anchor.y - restY*scale);
            stats.maxFlatDriftPx = Math.max(stats.maxFlatDriftPx, drift);
            assert.ok(drift < epsilon, `Flat sole drift at ${frame} (${side})`);
          });
        }
      } else {
        assert.ok(gap > 0, `No flight clearance at ${frame} (${side})`);
        if (Number.isInteger(frame)) stats.minAirborneClearanceAtExportFramesPx = Math.min(stats.minAirborneClearanceAtExportFramesPx, gap);
        stats.maxAirborneClearancePx = Math.max(stats.maxAirborneClearancePx, gap);
      }
      const length = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((x, i) => x-b[i]));
      for (const segment of [length(hip,knee), length(knee,ankle)]) {
        stats.maxBoneLengthError = Math.max(stats.maxBoneLengthError, Math.abs(segment - 40));
        assert.ok(Math.abs(segment - 40) < epsilon);
      }
      const reach = length(hip, ankle);
      const flexion = 2 * Math.acos(reach / 80) * 180 / Math.PI;
      stats.minimumKneeFlexionDegrees = Math.min(stats.minimumKneeFlexionDegrees, flexion);
      stats.maximumKneeFlexionDegrees = Math.max(stats.maximumKneeFlexionDegrees, flexion);
      assert.ok(flexion > 10 && flexion < 110 && knee[0] > (hip[0]+ankle[0])/2, `Knee branch/limit at ${frame} (${side})`);
    }
    if (pose.spring.offset < -epsilon) reboundStarted = true;
    if (reboundStarted) assert.ok(pose.spring.offset <= epsilon, 'Landing must have a single rebound');
    if (frame / fps >= impulse.start + impulse.duration) assert.deepEqual(pose.spring, {offset: 0, velocity: 0});
    if (pose.spring.offset > stats.maximumCompression) {
      stats.maximumCompression = pose.spring.offset;
      stats.peakCompressionFrame = frame;
    }
    stats.maximumRebound = Math.max(stats.maximumRebound, -pose.spring.offset);
    if (frame >= stillFrame) assert.deepEqual(pose, destination, 'The body must return to its exact still hold');
    const trunkDegrees = trunkInclination(pose.artist);
    if (travelPx && frame >= crouch && frame <= contact) {
      assert.ok(Math.abs(trunkDegrees - backswingLean) <= 3, `Hold the backswing lean at frame ${frame}`);
    }
    if (Number.isInteger(frame)) reportFrames.push({frame,
      farClearance: gaps.far, nearClearance: gaps.near, pelvisHeight: pose.pelvisHeight,
      pelvisX: pose.pelvisX, nearToeX: pose.feet.near.pivotX, trunkDegrees});
  }

  if (travelPx) {
    const contactLean = reportFrames[contact].trunkDegrees;
    const compressionLean = reportFrames[52].trunkDegrees;
    assert.ok(compressionLean > contactLean + 3 && compressionLean < 38);
    assert.equal(trunkInclination(initial.artist), trunkInclination(destination.artist));
  }
  const derivativeDelta = .000001;
  const joins = [takeoff, contact].map(frame => {
    const time = frame / fps;
    const at = sample(time).pelvisHeight;
    const before = (at - sample(time - derivativeDelta).pelvisHeight) / derivativeDelta;
    const after = (sample(time + derivativeDelta).pelvisHeight - at) / derivativeDelta;
    assert.ok(Math.abs(before - after) < .01, `Pelvis velocity discontinuity at frame ${frame}`);
    const x = sample(time).pelvisX;
    const fromX = (x - sample(time - derivativeDelta).pelvisX) / derivativeDelta;
    const toX = (sample(time + derivativeDelta).pelvisX - x) / derivativeDelta;
    assert.ok(Math.abs(fromX - toX) < .01, `Horizontal pelvis velocity discontinuity at frame ${frame}`);
    if (travelPx) assert.ok(fromX > 100 && toX > 100, 'Carried momentum through takeoff and landing');
    return {frame, before, after, fromX, toX};
  });
  assert.ok(Math.abs(joins[1].after + impulse.velocity) < .01);
  const release = takeoff / fps;
  const releaseSpeed = sample(release + derivativeDelta).clearance / derivativeDelta;
  assert.ok(Math.abs(releaseSpeed) < .01, 'The planted toe must release with zero vertical speed');
  assert.ok(stats.maximumCompression > 8 && stats.maximumRebound < stats.maximumCompression / 3);
  mkdirSync('qa', {recursive: true});
  writeFileSync(`qa/${key}-support.json`, JSON.stringify({stats, travelPx, landing: impulse, joins, releaseSpeed, frames: reportFrames}, null, 2));
  console.log(`PASS ${key}: actual Pixi outsole paths, foot lock, airborne clearance, knee branch, speed joins and exact hold`, stats);
  return stats;
}

const stationary = checkJump('bookbinder-jump', jumpPose);
const soft = checkJump('bookbinder-forward-jump', forwardJumpPose, 84 * scale);
const heavy = checkJump('bookbinder-heavy-landing', heavyForwardJumpPose, 84 * scale, {
  impulse: heavyLanding, stillFrame: 90, lengthInFrames: bookbinderLandingStudySettings.durationInFrames,
});
assert.ok(stationary.maximumRebound > 1 && soft.maximumRebound > 1);
assert.ok(heavy.maximumCompression > soft.maximumCompression * 1.6);
assert.ok(heavy.peakCompressionFrame > soft.peakCompressionFrame + 2);
assert.equal(heavy.maximumRebound, 0);
for (let tick = 0; tick <= contact * subframes; tick++) {
  const time = tick / (subframes * fps);
  assert.deepEqual(heavyForwardJumpPose(time), forwardJumpPose(time), 'Both treatments must match through first contact');
}
for (let frame = contact; frame < bookbinderLandingStudySettings.durationInFrames; frame++) {
  const time = frame / fps;
  const softPose = forwardJumpPose(time), heavyPose = heavyForwardJumpPose(time);
  assert.equal(softPose.pelvisX, heavyPose.pelvisX);
  for (const side of ['near', 'far'] as const) {
    assert.equal(softPose.feet[side].pivotX, heavyPose.feet[side].pivotX);
  }
}
assert.deepEqual(heavyForwardJumpPose(90 / fps), forwardJumpPose(90 / fps), 'Both landings finish in the same pose');
