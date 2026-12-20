import assert from 'node:assert/strict';
import {createLook,eyelidOpen,gazeEye,type LookCue} from '../src/core/attention';
import {createTrajectory} from '../src/core/trajectory';
import {keeperReaction} from '../src/examples/signal-keeper/reaction';

const base:LookCue={target:[500,-80],origin:[0,0],distance:260,start:.6,duration:.45,
  eyeLead:.1,headDelay:.12,bodyDelay:.22,release:{at:1.7,duration:.6},settle:.8,
  limits:{eyes:[.54,.4],head:[.62,.32],body:[.24,.18]}};
const stationary=createLook(base);
assert(stationary(.58).eyes[0]>0);
assert.equal(stationary(.58).head[0],0);
assert(stationary(.81).head[0]>0);
assert.equal(stationary(.81).body[0],0);
assert.deepEqual(stationary(1.3),stationary(1.6));
assert(stationary(3).eyes.every(n=>n===0)&&stationary(3).body.every(n=>n===0));
assert(createLook({...base,prepare:.15})(.65).head[0]<0);
assert(createLook({...base,target:[0,0]})(1).eyes.every(n=>n===0));
const swap=createTrajectory([{time:.5,position:[580,-80]},{time:1.04,position:[580,-80]},
  {time:1.16,position:[-580,100]},{time:1.7,position:[-580,100]}]);
const fast=createLook({...base,duration:.13,target:t=>swap.sample(t).position});
assert(fast(1.16).eyes[0]<0&&fast(1.16).head[0]>0);
assert(fast(1.37).head[0]<0&&fast(1.37).body[0]<0);
const blink={start:.3,close:.09,open:.13,hold:.06};
assert.equal(eyelidOpen(.3,blink),1);assert.equal(eyelidOpen(.4,blink),0);assert.equal(eyelidOpen(.59,blink),1);
for(const patch of [{start:NaN},{close:0},{open:0},{hold:-.01}])
 assert.throws(()=>eyelidOpen(.41,{...blink,...patch}),RangeError);
for(const patch of [{distance:0},{duration:-1},{start:Infinity},{settle:2},{prepare:-1},{headDelay:.27},
 {release:{at:.9,duration:.5}},{limits:{...base.limits,eyes:[0,0] as const}}])
 assert.throws(()=>createLook({...base,...patch}),RangeError);
assert.throws(()=>createLook({...base,target:[NaN,0]})(0),RangeError);
assert.throws(()=>fast(Infinity),RangeError);
assert.throws(()=>gazeEye([0,0],[5,4],[3,2],[2,0],1),RangeError);
for(let n=0;n<=300;n++){
 const t=n/100,p=fast(t);
 for(const part of ['head','eyes','body'] as const)for(const i of [0,1])
  assert(Math.abs(p[part][i])<=base.limits[part][i]);
 assert(Math.abs(p.neck[0]+p.body[0]-p.head[0])<1e-12);
}
const poses=Array.from({length:216},(_,n)=>keeperReaction(n/24));
for(let n=215;n>=0;n--)assert.deepEqual(keeperReaction(n/24),poses[n]);
for(let n=0;n<=864;n++){
 const p=keeperReaction(n/96);
 assert.deepEqual(p.feet,[[419,619],[553,619]]);
 const {aperture,pupil}=gazeEye([0,0],[33,39],[15,17],p.look.direction,p.open);
 if(p.open===0)assert(!pupil.length);
 for(const [x,y] of pupil)for(let i=0;i<aperture.length;i++){
   const [a,b]=aperture[i],[c,d]=aperture[(i+1)%aperture.length];
   assert((c-a)*(y-b)-(d-b)*(x-a)>-1e-6);
 }
}
assert(poses[24].look.head[0]>poses[96].look.head[0]);
assert(poses[168].shock>.9);
console.log('PASS gaze: lead and delayed follow, return, anticipation, static/rapidly reversing target, 865 eyelid and support samples, reverse seeks');
