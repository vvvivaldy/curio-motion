import assert from 'node:assert/strict';
import {clipAtContact, type Recording} from '../src/audio/timeline';
import {compileSceneSound} from '../src/audio/scene-sound';
import {cueGain} from '../src/audio/track';

const hit = {kind:'contact', role:'contact', id:'pin', label:'Brass pin', gain:.75, frame:42} as const;
const tap: Recording = {id:'pin', file:'pin.wav', seconds:.12, attack:.11};
function contact(fps:number, seconds:number, attack:number, frame:number) {
  const recording = {...tap, seconds, attack};
  const {cues:[cue]} = compileSceneSound({fps, durationInFrames:240}, [{...hit, recording, frame}]);
  assert.equal(cue.from + cue.attackOffset!, frame);
  assert(cue.attackOffset! >= 0 && cue.attackOffset! < cue.durationInFrames);
  assert.equal(cueGain(cue, cue.attackOffset!), hit.gain);
  assert((cue.trimBefore ?? 0) <= attack * fps, 'The initial trim must leave the attack in the file');
  return cue;
}
const late = contact(24, .12, .11, 42);
assert.equal(late.attackOffset, 2);
assert.equal(cueGain({...late, fadeOut:1}, 2), 0);
assert.equal(cueGain({...late, gainEnvelope:[{frame:2, gain:.25}]}, 2), .1875);
assert.equal(contact(24, .12, .09, 42).attackOffset, 2);
assert.equal(contact(24, .12, .11, 0).durationInFrames, 1);
assert.equal(contact(24, .12, .07, 0).trimBefore, 1);
for (const fps of [23.976, 24, 25, 30, 60])
  for (const duration of [.01, .045, .12, .19, .3, 1])
    for (const ratio of [0, .5, .75, .9, .999])
      for (const frame of [0, 1, 2, 42]) contact(fps, duration, duration*ratio, frame);

for (const bad of [{seconds:0}, {seconds:-.12}, {seconds:Infinity}, {seconds:NaN},
  {attack:-.001}, {attack:.12}, {attack:.13}, {attack:NaN}, {seconds:Number.MAX_VALUE}]) {
  const recording = {...tap,...bad};
  assert.throws(()=>clipAtContact(hit,recording,24), RangeError);
  assert.throws(()=>compileSceneSound({fps:24, durationInFrames:43}, [{...hit,recording}]), RangeError);
}
for (const fps of [0, -1, Infinity, NaN]) assert.throws(()=>clipAtContact(hit,tap,fps), RangeError);
for (const frame of [-1,.5,NaN]) assert.throws(()=>clipAtContact({...hit,frame},tap,24), RangeError);
assert.throws(()=>compileSceneSound({fps:24, durationInFrames:42}, [{...hit,recording:tap}]), RangeError);
const last = contact(24, .12, .11, 239);
assert.equal(last.from + last.durationInFrames, 240);
const regular = contact(24, .5, 2/24, 0);
assert.deepEqual([regular.trimBefore,regular.durationInFrames], [2,10]);
assert.deepEqual([cueGain(regular,6),cueGain(regular,9)], [.75,0]);
assert.equal(cueGain({...regular,fadeOut:0},9),.75);
console.log('PASS 600 contact timings, final frame, initial trim and explicit fades');
