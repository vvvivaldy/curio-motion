import assert from 'node:assert/strict';
import {projectPerspective} from '../src/core/perspective';
import {localPoint} from '../src/core/spatial';
import {canAnchors, gripperContact} from '../src/examples/amber-robot/model';
import {
  actionDepth, amberGardenCamera, benchSurface, centre, onActionPlane, potRim, soil,
} from '../src/examples/amber-robot-25d/layout';
import {flightPosition} from '../src/examples/event-flight';
import {pours, waterRelease, wateringRobot} from '../src/examples/robot-drop-study/motion';

for (const time of [0, 1.85, 2.1, 7.1, 7.2, 9.96]) {
  const pose = wateringRobot(time);
  const [x, y, z] = onActionPlane(localPoint(canAnchors.base, pose.can));
  assert.equal(y, benchSurface.y);
  assert.ok(x > benchSurface.left && x < benchSurface.right);
  assert.ok(z > benchSurface.near && z < benchSurface.far);
  for (const leg of pose.legs) assert.equal(onActionPlane(leg.sole)[1], 0);
  if (time >= 1.85 && time <= 7.2) {
    assert.ok(Math.hypot(...localPoint(gripperContact, pose.arms[1].frame)
      .map((coordinate, i) => coordinate - pose.grip[i])) < 1e-7);
  }
}

for (const pour of pours) {
  for (let i = 0; i <= 120; i++) {
    const birth = pour.start + (pour.end - pour.start) * i / 120;
    const {flight, contact} = waterRelease(pour, birth);
    const [drawingX, upwardY] = flightPosition(flight, contact);
    const [x, y, z] = onActionPlane([drawingX, -upwardY]);
    assert.ok(Math.abs(y - soil.y) < 1e-8);
    assert.equal(z, soil.z);
    assert.ok(Math.abs(x - soil.x) < soil.radiusX - 12);
    // In the current view the ray from the landed water must exit through
    // the open part of the rim, with space for the ribbon width and splash.
    const eye = amberGardenCamera(contact);
    const fraction = (potRim.y - y) / (eye.y - y);
    const openingX = x + fraction * (eye.x - x);
    const openingZ = z + fraction * (eye.z - z);
    assert.ok(Math.hypot((openingX - soil.x) / (potRim.innerRadiusX - 7),
      (openingZ - soil.z) / (potRim.innerRadiusZ - 7)) < 1);
  }
}

const travelAtDepth = (depth: number) => Math.abs(projectPerspective([680, 140, depth], amberGardenCamera(9.96), centre)[0]
  - projectPerspective([680, 140, depth], amberGardenCamera(0), centre)[0]);
assert.ok(travelAtDepth(benchSurface.near) > travelAtDepth(actionDepth));
assert.ok(travelAtDepth(actionDepth) > travelAtDepth(430));
assert.ok(travelAtDepth(430) > travelAtDepth(900));
console.log('PASS amber robot work surfaces, open soil projection and depth-ordered camera travel');
