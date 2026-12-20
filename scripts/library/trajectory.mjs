import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateFrame} from 'curio-motion/time';
import {createTrajectory} from 'curio-motion/trajectory';
import {sampleStep} from 'curio-motion/src/core/contacts';
import {inspectReadability} from 'curio-motion/diagnostics';
import {compileSceneSound} from 'curio-motion/audio';

assert.equal(globalThis.document,undefined);
const lock=JSON.parse(readFileSync(new URL('package-lock.json',import.meta.url)));
assert.deepEqual(Object.keys(lock.packages),['','node_modules/curio-motion']);
if(process.argv.includes('--isolated'))for(const peer of ['pixi.js','react','remotion','three','@remotion/player','d3-format']){
  assert.throws(()=>import.meta.resolve(peer),{code:'ERR_MODULE_NOT_FOUND'});
}
assert([sampleStep,inspectReadability,compileSceneSound].every(f=>typeof f==='function'));

const path=createTrajectory([
  {time:0,position:[0,48]},
  {time:1,position:[120,0],velocity:[90,0]},
  {time:2,position:[240,48]},
]);
const frame=f=>evaluateFrame({fps:24,durationInFrames:49},path.sample,f);
const result=[0,12,24,36,48,12,0].map(frame);
assert.deepEqual(result.map(r=>r.pose.position),[
  [0,48],[45.9375,24],[120,0],[194.0625,24],[240,48],[45.9375,24],[0,48],
]);
assert.deepEqual(result[1],result[5]);
assert.deepEqual(result[2].pose.velocity,[90,0]);
assert.throws(()=>frame(49),RangeError);
console.log(JSON.stringify(result,null,2));
console.log('PASS Node, only curio-motion installed, trajectory holds, through-key and reverse seek');
