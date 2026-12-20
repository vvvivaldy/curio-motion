import assert from 'node:assert/strict';
import { clamp, mix, smooth, tween, evaluateFrame, evaluateFramePose } from '../src/core/time';

assert.equal(clamp(-1), 0);
assert.equal(clamp(2), 1);
assert.equal(mix(10, 30, .25), 15);
assert.deepEqual([-1, 0, .5, 1, 2].map(smooth), [0, 0, .5, 1, 1]);
assert.deepEqual([1, 2, 3, 4, 5].map(t => tween(t, 2, 4)), [0, 0, .5, 1, 1]);

// The caller's fps/duration control time; invalid input must not evaluate a pose.
const timeline = { fps: 30, durationInFrames: 60 };
const times: number[] = [];
const sample = (time: number) => { times.push(time); return { x: time * 10 }; };
for (const frame of [0, 59, 30, 1, 0]) {
  const result = evaluateFrame(timeline, sample, frame);
  assert.deepEqual(result, { frame, time: frame / 30, pose: { x: frame / 30 * 10 } });
}
assert.deepEqual(times, [0, 59 / 30, 1, 1 / 30, 0]);
for (const frame of [-1, .5, 60, NaN, Infinity])
  assert.throws(() => evaluateFrame(timeline, sample, frame), /Frame must be an integer in 0..59/);
for (const fps of [0, -1, NaN, Infinity])
  assert.throws(() => evaluateFrame({ ...timeline, fps }, sample, 0), /fps/);
for (const durationInFrames of [0, -1, .5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
  assert.throws(() => evaluateFrame({ ...timeline, durationInFrames }, sample, 0), /durationInFrames/);
assert.equal(times.length, 5);
// Positive finite fps alone did not prevent an infinite time reaching the callback.
assert.throws(() => evaluateFrame({ fps: Number.MIN_VALUE, durationInFrames: 2 }, sample, 1), RangeError);
assert.equal(times.length, 5, 'overflow must be rejected before pose evaluation');
assert.equal(evaluateFrame({ fps: Number.MIN_VALUE, durationInFrames: 1 }, t => t, 0).time, 0);
assert(Number.isFinite(evaluateFrame({ fps: 1e-300, durationInFrames: 2 }, t => t, 1).time));
assert.equal(evaluateFrame({ fps: 23.976, durationInFrames: 1 }, sample, 0).time, 0);
console.log('PASS time helpers, configurable frame bounds and deterministic reverse seek');
// Event boundaries are integers even where the corresponding seconds do not round-trip.
for (const fps of [24,25,30,60,24000/1001,30000/1001]) {
  const clock = {fps,durationInFrames:91};
  const sample = (n:number) => evaluateFramePose(clock, ({frame,time}) =>
    ({index:frame,active:frame>=29 && frame<32,position:time*Math.PI}), n);
  const forward = Array.from({length:91},(_,n)=>sample(n));
  for (const n of [...forward.keys()].reverse().concat([0,90,29,28,31,32,58,1,29])) {
    assert.deepEqual(sample(n), forward[n]);
    assert.equal(forward[n].pose.index,n);
    assert.equal(forward[n].pose.active,[29,30,31].includes(n));
    assert.equal(forward[n].pose.position,n/fps*Math.PI);
  }
  for (const n of [-1,.01,NaN,Infinity,91])
    assert.throws(()=>evaluateFramePose(clock,()=>assert.fail('invalid frame evaluated'),n),RangeError);
}
const optional = (time:number,delay=.23)=>time-delay;
assert.equal(evaluateFrame({fps:25,durationInFrames:30},optional,29).pose,29/25-.23);
assert.equal((29/25)*25<29,true);
console.log('PASS exact frame 29/25, six rates, half-open intervals, reverse and random access');
