import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {effectiveCue} from '../src/audio/choice';
import {renderSpatialWave, spatialPlan, type SpatialPlan} from '../src/audio/spatial';
import type {AudioCue} from '../src/audio/timeline';

const cue: AudioCue = {id:'test', file:'test.wav', from:10, durationInFrames:3, gain:.5};
assert.equal(spatialPlan(cue,24), undefined);
const moving: AudioCue = {...cue, spatial:{space:'screen', panAtFrame:frame => 2 * (frame-11)}};
const plan = spatialPlan(moving,24)!;
assert.deepEqual(plan.pan, [-1,0,1]);
assert.equal(effectiveCue(moving,{...cue, file:'other.wav'}).spatial, moving.spatial);
assert.throws(() => spatialPlan({...moving, spatial:{space:'room', panAtFrame:() => NaN}},24));

const wave = Buffer.from(readFileSync(new URL('../public/audio/sfx/lantern-flight/bead.wav',import.meta.url)));
assert.equal(wave.toString('ascii',36,40), 'data');
const rate = wave.readUInt32LE(24);
assert.equal(rate,24000);
const frameSamples = rate / 24;
for (let i=0; i<(wave.length-44)/2; i++) wave.writeInt16LE(1000 + Math.floor(i/frameSamples)*1000,44+2*i);
function sample(plan:SpatialPlan) {
  const pcm = Buffer.from(renderSpatialWave(wave,plan));
  assert.equal(pcm.readUInt16LE(22),2);
  return (i:number) => [pcm.readInt16LE(44+4*i), pcm.readInt16LE(46+4*i)];
}
const cut = sample({...plan, pan:[-1,1,1], trimBefore:1, trimAfter:3});
assert.deepEqual(cut(999), [2000,0]);
assert.ok(cut(1000)[0] > 2990 && cut(1000)[1] < 60);
assert.deepEqual(cut(1120), [0,3000]);
assert.deepEqual(cut(2000), [0,0]);
const loop = sample({...plan, pan:[0,0,0], trimBefore:1, trimAfter:3, loop:true});
assert.deepEqual(loop(10),loop(2010));
assert.deepEqual(loop(10),[1414,1414]);
assert.throws(() => renderSpatialWave(wave,{...plan,trimBefore:22}));
const stereo = Buffer.from(wave);
stereo.writeUInt16LE(2,22);
assert.throws(() => renderSpatialWave(stereo,plan),/mono PCM16/);
assert.throws(() => renderSpatialWave(wave.subarray(0,100),plan),/Truncated/);
const fps = 24000/1001;
const long = renderSpatialWave(wave,{file:cue.file,fps,pan:Array(1440).fill(0),loop:true});
assert.equal(long.byteLength,44+4*Math.round(1440*rate/fps));
console.log('Spatial WAV: composition frames, take replacement, camera cut, trim, loop, silence, 60s at fractional fps.');
