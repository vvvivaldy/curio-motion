import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {artistShoulder} from '../src/examples/bookbinder/artist';
import {field, fieldProjection, longJumpFrames, longJumpPose} from '../src/examples/bookbinder/long-jump-motion';
import {bookbinderLongJumpSettings} from '../src/examples/bookbinder/long-jump-settings';
import {drawnOutsoles} from './lib/bookbinder-outsoles';

const {fps, durationInFrames} = bookbinderLongJumpSettings;
const {board, loaded, release, apex, reach, lands, loadedSand, still} = longJumpFrames;
const {scale} = fieldProjection;
const epsilon = 1e-7, subframes = 16;
const sample = (frame: number) => longJumpPose(frame / fps);
const initial = sample(0), plant = sample(loaded), launch = sample(release), contact = sample(lands), finish = sample(still);
function flexionDegrees(foot: typeof launch.feet.near) {
  const reach = Math.hypot(...foot.hip.map((value, i) => value - foot.ankle[i]));
  return 2 * Math.acos(reach / 80) * 180 / Math.PI;
}
const push = {
  plant: board, loaded, release,
  pelvisRisePx: (launch.body.height - plant.body.height) * scale,
  kneeAtLoad: flexionDegrees(plant.feet.near), kneeAtRelease: flexionDegrees(launch.feet.near),
  toeRollAtReleaseDegrees: launch.feet.near.angle * 180 / Math.PI,
};
assert.ok(push.pelvisRisePx > 18 && push.kneeAtLoad - push.kneeAtRelease > 30,
  'The board support must visibly load and extend before release');
assert.ok(push.toeRollAtReleaseDegrees >= 24 && launch.feet.near.planted && !sample(release+1).feet.near.planted);
const high = sample(apex), airborneReach = sample(reach), sand = sample(loadedSand);
const palms = (pose: typeof launch) => [['right', pose.artist.rightArm!], ['left', pose.artist.leftArm!]] as const;
const animation = {
  lowestWristRiseAtApexPx: Math.min(...palms(high).map(([side, arm]) =>
    (artistShoulder(high.artist, side)[1] - arm.wrist[1])*scale)),
  takeoffFootAdvanceInFlightPx: ((airborneReach.feet.near.ankle[0] - airborneReach.feet.near.hip[0])
    - (sample(release + 1).feet.near.ankle[0] - sample(release + 1).feet.near.hip[0]))*scale,
  minimumHeelLeadBeforeContactPx: Math.min(...Object.values(airborneReach.feet)
    .map(foot => (foot.contactX - airborneReach.body.x)*scale)),
  torsoFoldAfterContactDegrees: ((sand.artist.torsoPitch ?? 0) - (contact.artist.torsoPitch ?? 0))*180/Math.PI,
  minimumWristSweepBehindShoulderPx: Math.min(...palms(sand).map(([side, arm]) =>
    (artistShoulder(sand.artist, side)[0] - arm.wrist[0])*scale)),
};
assert.ok(animation.lowestWristRiseAtApexPx > 38 && animation.takeoffFootAdvanceInFlightPx > 70,
  'The flight needs a lifted arm silhouette and the takeoff foot advances from behind the hips');
assert.ok(animation.minimumHeelLeadBeforeContactPx > 38
  && Object.values(airborneReach.feet).every(foot => foot.angle < -.24 && !foot.planted),
  'Both heels have to lead while they are still in the air');
assert.ok(animation.torsoFoldAfterContactDegrees > 12 && animation.minimumWristSweepBehindShoulderPx > 30
  && contact.body.height - sand.body.height > 8,
  'Chest and arm sweep absorb the landing over a loaded stance');
const metrics = {samplingHz: fps * subframes, samples: (durationInFrames-1)*subframes+1, penultimateAirSamples: 0,
  maximumPenetrationPx: 0, maximumSupportGapPx: 0, maximumLegReach: 0, maximumKneeFlexionDegrees: 0, minimumBoardMarginPx: Infinity, maximumHeelSlipSpeed: 0, minimumFlightGapPx: Infinity,
  minimumPalmClearancePx: Infinity,
  flightDistancePx: (contact.body.x-launch.body.x)*scale, boardToNearHeelPx: (contact.feet.near.contactX-field.boardRight)*scale};
const frames = [];
const previousPlant: Partial<Record<'near'|'far',number>> = {};
for (let tick = 0; tick < metrics.samples; tick++) {
  const frame = tick / subframes;
  const p = sample(frame), outlines = drawnOutsoles(p.artist);
  const flight = frame > release && frame < lands;
  const gaps = {near: 0, far: 0};
  for (const side of ['near', 'far'] as const) {
    const foot = p.feet[side], outline = outlines[side];
    assert.equal(outline.vertices.length, 8);
    const gap = -(p.hipOffset + outline.bottom - foot.z*fieldProjection.elevation) * scale;
    gaps[side] = gap;
    metrics.maximumPenetrationPx = Math.max(metrics.maximumPenetrationPx, -gap);
    assert.ok(gap >= -epsilon, `Outsole entered the floor at frame ${frame} on ${side}`);
    if (foot.planted) {
      metrics.maximumSupportGapPx = Math.max(metrics.maximumSupportGapPx, Math.abs(gap));
      assert.ok(Math.abs(gap) < epsilon, `Outsole contact at frame ${frame} on ${side}`);
      const held = previousPlant[side];
      if (held !== undefined) assert.equal(foot.station, held, 'The neutral boot station must stay fixed during stance');
      previousPlant[side] = foot.station;
    } else {
      delete previousPlant[side];
    }
    if (flight) {
      assert.ok(!foot.planted && gap > 0);
      if (Number.isInteger(frame)) metrics.minimumFlightGapPx = Math.min(metrics.minimumFlightGapPx, gap);
    }
    const distance = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((value,i) => value-b[i]));
    assert.ok(Math.abs(distance(foot.hip,foot.knee) - 40) < epsilon && Math.abs(distance(foot.knee,foot.ankle) - 40) < epsilon);
    const reach = distance(foot.hip,foot.ankle);
    metrics.maximumLegReach = Math.max(metrics.maximumLegReach, reach);
    const flexion = flexionDegrees(foot);
    metrics.maximumKneeFlexionDegrees = Math.max(metrics.maximumKneeFlexionDegrees, flexion);
    if (frame >= board && frame <= release && side === 'far') assert.ok(flexion < 137, 'The drive knee stays readable');
  }
  if (frame >= board && frame <= release) {
    assert.ok(p.feet.near.planted && !p.feet.far.planted, 'Only the near foot pushes off the board');
    const margin = Math.min(field.boardRight - (p.body.x + outlines.near.right),
      p.body.x + outlines.near.left - field.boardLeft) * scale;
    assert.ok(margin > 0, `The entire takeoff boot must stay within the board at ${frame}`);
    metrics.minimumBoardMarginPx = Math.min(metrics.minimumBoardMarginPx, margin);
  }
  if (frame > 52 && frame < board && !p.feet.near.planted && !p.feet.far.planted) metrics.penultimateAirSamples++;
  if (frame >= lands) {
    assert.ok(p.feet.near.planted && p.feet.far.planted);
    for (const arm of [p.artist.rightArm, p.artist.leftArm]) {
      if (!arm?.palmAxis) continue;
      const length = Math.hypot(...arm.palmAxis);
      const [x,y] = arm.palmAxis.map(value => value / length);
      // The relaxed palm contour fits x in [-11,11] across the wrist and
      // y in [-4,20] along it. Include the outline in the conservative bound.
      const handBottom = p.hipOffset + arm.wrist[1] + Math.max(20*y,-4*y) + 11*Math.abs(x) + 1;
      const clearance = (p.feet.far.z*fieldProjection.elevation - handBottom)*scale;
      metrics.minimumPalmClearancePx = Math.min(metrics.minimumPalmClearancePx, clearance);
      assert.ok(clearance > 15, `The hand approaches the floor during the landing sweep at ${frame}`);
    }
  }
  if (frame > lands && frame < 82) {
    // Follow the same material point on the boot for the derivative, rather
    // than following the changing point of contact along the curved heel.
    const dt = .00001;
    const before = longJumpPose(p.time - dt);
    const after = longJumpPose(p.time + dt);
    for (const side of ['near','far'] as const) {
      const foot = p.feet[side], c = Math.cos(foot.angle), s = Math.sin(foot.angle);
      const dx = foot.contactX - p.body.x - foot.ankle[0], dy = -foot.ankle[1];
      const x = dx*c + dy*s, y = dy*c - dx*s;
      const materialX = (pose: typeof p) => {
        const f = pose.feet[side];
        return pose.body.x + f.ankle[0] + x*Math.cos(f.angle) - y*Math.sin(f.angle);
      };
      const speed = Math.abs(materialX(after)-materialX(before))*scale/(2*dt);
      metrics.maximumHeelSlipSpeed = Math.max(metrics.maximumHeelSlipSpeed, speed);
      assert.ok(speed < .005, 'The heel must roll without sliding on the sand');
    }
  }
  if (frame >= still) {
    assert.deepEqual(p.artist,finish.artist);
    assert.deepEqual(p.body,finish.body);
  }
  if (Number.isInteger(frame)) frames.push({frame, x:p.body.x, height:p.body.height, gaps,
    nearPlanted:p.feet.near.planted,farPlanted:p.feet.far.planted});
}
assert.ok(metrics.maximumLegReach < 79.8);
assert.ok(metrics.penultimateAirSamples > 0 && metrics.flightDistancePx > 280 && metrics.boardToNearHeelPx > 300);
assert.ok(initial.body.x < launch.body.x && launch.body.x < contact.body.x && contact.body.x < finish.body.x);
assert.ok(contact.feet.near.station > field.sandEdge && contact.feet.far.station > field.sandEdge);
assert.ok(contact.feet.near.angle < 0 && contact.feet.far.angle < 0);
assert.ok(launch.feet.near.station > field.boardLeft && launch.feet.near.station < field.boardRight);
const joins = [release, lands].map(frame => {
  const delta = .00001;
  const before = sample(frame-delta).body, at = sample(frame).body, after = sample(frame+delta).body;
  for (const key of ['x','height'] as const) {
    assert.ok(Math.abs((at[key]-before[key]) - (after[key]-at[key]))*fps/delta < .01, `Pelvis speed continuous at ${frame}`);
  }
  return {frame,vx:(after.x-before.x)*fps/(2*delta),vy:(after.height-before.height)*fps/(2*delta)};
});
mkdirSync('qa',{recursive:true});
writeFileSync('qa/bookbinder-long-jump-support.json',JSON.stringify({metrics,push,animation,joins,frames},null,2));
console.log('PASS bookbinder-long-jump: Pixi outlines, board contact, flight, landing and still pose',metrics,push,animation);
