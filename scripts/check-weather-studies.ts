import assert from 'node:assert/strict';
import {dot3, sub3, validateFrame3} from '../src/core/frame3';
import {forgeGlowPose, forgeUmbra, postShadowAt, shadowPost, wallLightPolygons} from '../src/examples/forge-glow/scene';
import {harborMoorings, harborTracks, harborWeatherPose} from '../src/examples/harbor-weather/scene';
import {lantern, lanternAngleAt, lanternRayPoint} from '../src/examples/lighthouse-round/harbor';
import {
  flagPoint, flagRoot, mastFoot, treeFoot, millAxis, millBranchAt, millBranchRoot, millPose, millTracks, wheelPoint, wheelRadius,
} from '../src/examples/mill-weather/motion';
import {crestAt} from '../src/examples/weather-motion';
import {releaseTime, windowGustPose, windowRoot} from '../src/examples/window-gust/scene';

for (let frame = 0; frame < 192; frame++) {
  const time = frame / 24;
  const mill = millPose(time);
  validateFrame3(mill.frame);
  assert.deepEqual(mill.frame.origin, millAxis);
  assert.deepEqual(millBranchAt(mill, 0), millBranchRoot);
  assert.deepEqual(flagPoint(mill, 0, 0), flagRoot);
  assert.deepEqual(flagPoint(mill, 0, 1), [flagRoot[0], flagRoot[1] - 32, flagRoot[2]]);
  assert.deepEqual(wheelPoint(mill, 0, 0, 82), [millAxis[0], millAxis[1], millAxis[2] + 82]);
  const atBottom = -Math.PI / 2 - mill.angle;
  const bottom = wheelPoint(mill, atBottom, wheelRadius, -18);
  assert.ok(bottom[1] < 0);
  assert.ok(wheelPoint(millPose(time + .001), atBottom, wheelRadius, -18)[0] > bottom[0]);
  assert.deepEqual(windowGustPose(time).branch[0], windowRoot);
  const rayAngle = lanternAngleAt(harborWeatherPose(time).lampTime);
  assert.deepEqual(lanternRayPoint(rayAngle, 0, 0), [lantern.x, lantern.y, lantern.z]);
  assert.ok(Math.abs(Math.hypot(...sub3(lanternRayPoint(rayAngle, 650, 0), [lantern.x, lantern.y, lantern.z])) - 650) < 1e-8);
}
assert.deepEqual(mastFoot, [flagRoot[0], 0, flagRoot[2]]);
assert.ok(treeFoot[1] === 0 && treeFoot[2] < -106 && mastFoot[2] > 192);
assert.notEqual(millPose(1.65).bough, millPose(1.65).banner);
assert.notDeepEqual(millBranchAt(millPose(0), 1), millBranchAt(millPose(4.6), 1));
assert.notDeepEqual(flagPoint(millPose(0), 1, 0), flagPoint(millPose(4.6), 1, 0));
assert.equal(harborWeatherPose(0).cameraX, harborWeatherPose(2).cameraX);
assert.notEqual(harborWeatherPose(5).cameraX, harborWeatherPose(2).cameraX);
assert.ok(harborMoorings.every(([,y]) => y === -58));

const release = windowGustPose(releaseTime);
assert.deepEqual(release.leaf, release.twigTip);
assert.equal(windowGustPose(releaseTime - 1e-6).attached, true);
assert.equal(release.attached, false);
assert.ok(windowGustPose(releaseTime + .14).leaf[0] - release.leaf[0] > 10);

for (const track of [...harborTracks, ...millTracks]) {
  const wrap = (track.length - track.phase) / track.speed;
  const a = crestAt(track, wrap - 1e-4);
  const b = crestAt(track, wrap + 1e-4);
  assert.ok(a.strength < 1e-6 && a.glint < 1e-6 && b.strength < 1e-6 && b.glint < 1e-6);
  const t = (track.length * .46 - track.phase) / track.speed;
  const move = sub3(crestAt(track, t + .01).points[3], crestAt(track, t).points[3]);
  assert.ok(dot3(move, [track.direction[0], 0, track.direction[1]]) > 0);
}
for (let frame = 0; frame < 108; frame++) {
  const pose = forgeGlowPose(frame / 24);
  const [left, right] = postShadowAt(pose.source);
  const patches = wallLightPolygons(pose);
  const [umbraLeft, umbraRight] = forgeUmbra(pose.source);
  assert.ok(right - left > shadowPost.hi - shadowPost.lo);
  assert.ok(left < umbraLeft && umbraLeft < umbraRight && umbraRight < right);
  assert.ok(patches.length > 0 && patches.every(patch =>
    patch.edge.every(([x,y,z]) => y >= 12 - 1e-8 && z === 299.8 &&
      (x <= umbraLeft + 1e-8 || x >= umbraRight - 1e-8))));
}
assert.ok(forgeGlowPose(1.45).intensity > forgeGlowPose(.12).intensity * 1.7);
console.log('PASS gust anchors and leaf release, wave phase and fade, mill rotation and blocked firelight');
