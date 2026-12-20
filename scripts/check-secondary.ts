import assert from 'node:assert/strict';
import {followThrough,settle,windResponse} from '../src/core/secondary';
import {localPoint,type Point2} from '../src/core/spatial';
import {pierResponse,caseFoot,caseRest} from '../src/examples/signal-keeper/secondary';

const event={start:1,duration:2,velocity:4,offset:1,frequencyHz:2,dampingRatio:.4};
assert.equal(settle(-2,event),1);
assert.equal(settle(1,event),1);
assert(settle(1.01,event)>1);
assert(Math.abs(settle(2.15,event))<.01);
assert.equal(settle(3,event),0);
for(const change of [{start:NaN},{duration:0},{velocity:Infinity},{frequencyHz:-2},{dampingRatio:0}])
  assert.throws(()=>settle(1,{...event,...change}),RangeError);
assert.equal(followThrough(2,t=>t,.5,.25),1.625);
assert.equal(followThrough(2,t=>3*t,0,2),6);
assert.throws(()=>followThrough(1,()=>Infinity,.2,.3));
assert.throws(()=>followThrough(1,t=>t,-.2,.3));
assert.equal(windResponse(1,.5,t=>t,.25),.4375);
assert.equal(windResponse(1,0,()=>1,.25),0);
assert.equal(windResponse(1,1,t=>t,.25),.75);
assert.throws(()=>windResponse(1,1.1,()=>2,.25));
assert.throws(()=>windResponse(1,.5,()=>Infinity,.25));
assert.throws(()=>windResponse(1,1,()=>1,-1));
let maxDrift=0,maxBelow=0,excursion=0,largestAngle=0;
for(const index of [0,1,2]){
  const rest=pierResponse(0,index),poses=Array.from({length:721},(_,n)=>pierResponse(n/240,index));
  for(let n=720;n>=0;n--){
    const p=poses[n];
    assert.deepEqual(p,pierResponse(n/240,index));
    assert.equal(p.cloth[0],0);
    const frame={origin:p.grip,angle:p.angle,scale:1};
    const contact=localPoint(caseFoot,frame);
    maxDrift=Math.max(maxDrift,Math.hypot(contact[0]-645,contact[1]-619));
    for(const point of [[-106,193],[106,193],[-76,210],[91,210],caseFoot] as Point2[]){
      maxBelow=Math.max(maxBelow,localPoint(point,frame)[1]-619);
    }
    // Outer radius includes the 3 px half-stroke at either corner.
    for(const sign of [-1,1])maxBelow=Math.max(maxBelow,localPoint([sign*83,183],frame)[1]+23-619);
    excursion=Math.max(excursion,Math.abs(p.cloth[3]));
    largestAngle=Math.max(largestAngle,Math.abs(p.angle));
    if(n>=632){
      assert.deepEqual(p,rest);
      assert.deepEqual(p.grip,caseRest);
    }
  }
  assert(poses[240].cloth[1]<0&&poses[240].cloth[3]>poses[240].cloth[1]);
  assert(poses[324].angle<-.03);
  assert(poses[245].shift>poses[170].shift);
  assert(poses[121].chest<0);
}
assert(maxDrift<1e-9 && maxBelow<1e-9);
assert(excursion>48&&largestAngle>.08&&largestAngle<.12);
console.log('PASS 2163 samples, anchored gust, case contact and rest, reverse seek',
  {maxDrift,maxBelow,excursion,largestAngle});
