import assert from 'node:assert/strict';
import {tidePose,waterline} from '../src/examples/tide-mark/motion';
import {tideMarkSound} from '../src/examples/tide-mark/sound';
import {tideMarkSettings} from '../src/examples/tide-mark/settings';

const {fps,durationInFrames} = tideMarkSettings;
const frames=Array.from({length:durationInFrames},(_,f)=>tidePose(f/fps));
const contacts = tideMarkSound.audioReview.cues.map(c=>c.from+(c.attackOffset??0));
const peaks=frames.flatMap(({level},i)=>level>frames[i-1]?.level && level>frames[i+1]?.level ? [i] : []);
assert.deepEqual(contacts,[24,66]);
assert.deepEqual(peaks,contacts);
assert.deepEqual(contacts,frames.flatMap(({flash},f)=>flash===1?[f]:[]));
assert.ok(frames[24].level>frames[66].level);
for(let f=frames.length-1;f>=0;f--){
  const p=frames[f];
  assert.deepEqual(tidePose(f/fps),p);
  assert.equal(waterline(480,p),p.surface);
  assert.ok(Math.abs(p.tilt)<.14);
  // Coordinates of the cap and both outer corners relative to the opening.
  for (const [x,y] of [[0,-210],[-72,-26],[72,-26]]) {
    const u=x*Math.cos(p.tilt)-y*Math.sin(p.tilt);
    const v=y*Math.cos(p.tilt)+x*Math.sin(p.tilt)+p.surface-254;
    assert.ok(Math.hypot(u,v)<190,'Clipped buoy at '+f);
  }
}
assert.deepEqual(frames[0],frames[3]);
assert.deepEqual(frames[87],frames[95]);
console.log('Tide · 96 reverse seeks, shared waterline, rim clearance, two cues on crests, start and end holds');
