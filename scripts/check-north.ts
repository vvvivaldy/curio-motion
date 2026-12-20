import assert from 'node:assert/strict';
import {northPose} from '../src/examples/north-star/motion';
import {northStarSettings} from '../src/examples/north-star/settings';
import {evaluateFrame} from '../src/core/time';

const at=(f:number)=>evaluateFrame(northStarSettings,northPose,f).pose;
const frames=Array.from({length:120},(_,f)=>at(f));
for(const [start,end,sign] of [[12,39,1],[39,62,-1],[62,81,1],[81,94,-1]]){
  for(let i=start+1;i<=end;i++){
    const travel=sign*(frames[i].angle-frames[i-1].angle);
    assert(travel>0&&travel<.16);
  }
}
assert(at(30).angle<0&&at(31).angle>0);
assert(at(54).angle>0&&at(55).angle<0);
assert(at(39).angle>-at(62).angle&&-at(62).angle>at(81).angle);
assert.equal(at(94).angle,0);
assert.equal(at(97).flash,1);
for(const f of [119,0,30,39,31,0,119,97,54,97])assert.deepEqual(at(f),frames[f]);
assert(frames.slice(0,13).every(p=>p.angle===at(0).angle&&p.lit===0&&p.flash===0));
assert(frames.slice(109).every(p=>p.angle===0&&p.flash===0&&p.lit===1));
console.log('PASS North Star, 120 poses, decreasing swings, centered lock, two holds');
