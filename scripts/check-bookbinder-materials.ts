import assert from 'node:assert/strict';
import {gripPose} from '../src/examples/bookbinder/grip-scene';
import {bookbinderGripSettings} from '../src/examples/bookbinder/grip-settings';
import {materialsPose} from '../src/examples/bookbinder/materials-scene';
import {bookbinderMaterialsSettings} from '../src/examples/bookbinder/materials-settings';

const {fps, durationInFrames: shotLength} = bookbinderGripSettings;
assert.equal(bookbinderMaterialsSettings.durationInFrames, 2 * shotLength);
for (let frame = 0; frame < shotLength; frame++) {
  const accepted = gripPose(frame/fps);
  const wide = materialsPose(frame/fps), detail = materialsPose((frame+shotLength)/fps);
  assert.deepEqual(wide, {shot:0,grip:accepted});
  assert.deepEqual(detail, {shot:1,grip:accepted});
}
console.log('PASS bookbinder-materials: both camera sizes reproduce all 144 accepted grip poses');
