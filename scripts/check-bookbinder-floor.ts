import assert from 'node:assert/strict';
import { bookbinderSettings } from '../src/examples/bookbinder/settings';
import { route, studioPose } from '../src/examples/bookbinder/scene';
import { benchDepth, floorPoint, laneAt, studioCamera } from '../src/examples/bookbinder/floor';
import { artistHip } from '../src/examples/bookbinder/artist';

// Independent contour evaluation. The two shoe curves meet the flat sole.
function lowestPoint(angle:number) {
  let bottom=-Infinity;
  for(const [a,b,c] of [[[-10,0],[-15,0],[-14,-5]],[[25,-4],[27,-1],[23,0]]]){
    for(let i=0;i<=100;i++){
      const t=i/100,u=1-t;
      const x=u*u*a[0]+2*u*t*b[0]+t*t*c[0];
      const y=u*u*a[1]+2*u*t*b[1]+t*t*c[1];
      bottom=Math.max(bottom,x*Math.sin(angle)+(y+10)*Math.cos(angle));
    }
  }
  return bottom;
}
let supportCount=0, maxContactError=0, maxPenetration=0, maxFlatSlip=0, minimumReachReserve=Infinity;
const lastFlat: Partial<Record<'left'|'right', readonly [number,number]>> = {};
const gaps={front:Infinity,back:Infinity};
const rear=floorPoint(0,benchDepth.back)[1],front=floorPoint(0,benchDepth.front)[1];
for(let tick=0;tick<=4*(bookbinderSettings.durationInFrames-1);tick++) {
  const pose=studioPose(tick/(4*bookbinderSettings.fps));
  for(const layer of ['near','far'] as const) {
    const leg=pose.artist[layer==='near'?'nearLeg':'farLeg']!;
    const side=pose.artist.facing===1 ? (layer==='near'?'right':'left') : (layer==='near'?'left':'right');
    const soleY=pose.y+(leg.ankle[1]+lowestPoint(leg.angle))*studioCamera.scale;
    const groundY=layer==='near'?pose.nearGroundY:pose.farGroundY;
    const hip=artistHip(pose.artist,layer);
    const centreGroundY=floorPoint(0,laneAt(pose.artist.yaw!).z)[1];
    const dz=(groundY-centreGroundY)/(studioCamera.scale*studioCamera.elevation);
    const reach=Math.hypot(leg.ankle[0]-hip[0],leg.ankle[1]-hip[1]-studioCamera.elevation*dz,dz);
    minimumReachReserve=Math.min(minimumReachReserve,80-reach);
    maxPenetration=Math.max(maxPenetration,soleY-groundY);
    const old=lastFlat[side];
    if(leg.contact==='flat'){
      const ankleX=pose.x+pose.artist.facing*leg.ankle[0]*studioCamera.scale;
      if(old)maxFlatSlip=Math.max(maxFlatSlip,Math.hypot(ankleX-old[0],soleY-old[1]));
      lastFlat[side]=[ankleX,soleY];
    }else delete lastFlat[side];
    if(!pose.sample.feet[side].planted)continue;
    maxContactError=Math.max(maxContactError,Math.abs(soleY-groundY));
    if(pose.sample.mode==='outbound'||pose.sample.mode==='return'){
      gaps[pose.behind?'back':'front']=Math.min(gaps[pose.behind?'back':'front'],pose.behind?rear-soleY:soleY-front);
    }
    supportCount++;
  }
}
assert.ok(supportCount>600);
assert.ok(maxContactError<.02,`sole/floor error ${maxContactError}`);
assert.ok(maxPenetration<.02,`sole penetration ${maxPenetration}`);
assert.ok(maxFlatSlip<1e-8,`planted flat sole slips ${maxFlatSlip}`);
assert.ok(minimumReachReserve>.15,`spatial leg reach reserve ${minimumReachReserve}`);
assert.ok(gaps.front>14&&gaps.back>14,`table clearance ${JSON.stringify(gaps)}`);
const restFlexions=[0,route.duration].map(time=>{
  const {artist}=studioPose(time);
  return (['near','far'] as const).map(layer=>{
    const leg=(layer==='near'?artist.nearLeg:artist.farLeg)!;
    const hip=artistHip(artist,layer);
    const a=[leg.knee[0]-hip[0],leg.knee[1]-hip[1]],b=[leg.ankle[0]-leg.knee[0],leg.ankle[1]-leg.knee[1]];
    const flex=Math.acos(Math.min(1,(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b))))*180/Math.PI;
    assert.ok(flex>=6&&flex<=13,`rest flexion ${layer} at ${time}: ${flex}`);
    return flex;
  });
});
// Track the rendered torso origin in screen space, including its lane change.
let maxFrameCurvature=0, maxWalkingFrameCurvature=0,maxWalkingForwardCurvature=0;
const atFrame=(frame:number)=>studioPose(frame/bookbinderSettings.fps);
for(let f=1;f<bookbinderSettings.durationInFrames-1;f++){
  const previous=atFrame(f-1),current=atFrame(f),next=atFrame(f+1);
  const change=Math.abs(next.y-2*current.y+previous.y);
  maxFrameCurvature=Math.max(maxFrameCurvature,change);
  if(current.sample.mode==='outbound'||current.sample.mode==='return'){
    maxWalkingFrameCurvature=Math.max(maxWalkingFrameCurvature,change);
    maxWalkingForwardCurvature=Math.max(maxWalkingForwardCurvature,Math.abs(next.x-2*current.x+previous.x));
  }
}
assert.ok(maxFrameCurvature<1.5,`screen pelvis second difference ${maxFrameCurvature}`);
assert.ok(maxWalkingFrameCurvature<1.5,`walking pelvis second difference ${maxWalkingFrameCurvature}`);
assert.ok(maxWalkingForwardCurvature<.75,`walking pelvis forward second difference ${maxWalkingForwardCurvature}`);
const forwardSpeeds:number[]=[];
for(const passage of route.passages.filter(p=>p.mode!=='turn')){
  const sign=Math.sign(passage.to-passage.from);
  for(let f=1;f<bookbinderSettings.durationInFrames-1;f++){
    const t=f/bookbinderSettings.fps;
    if(t<passage.start+.78||t>passage.end-.78)continue;
    const velocity=(atFrame(f+1).x-atFrame(f-1).x)*sign*bookbinderSettings.fps/(2*studioCamera.scale);
    forwardSpeeds.push(velocity);
  }
}
assert.ok(Math.min(...forwardSpeeds)>64&&Math.max(...forwardSpeeds)<96,`steady forward speeds ${forwardSpeeds}`);

// Measure both one-sided derivatives at lift, land, mode changes and facing exchange.
const boundaries=[...route.steps.flatMap(s=>[s.start,s.liftOff,s.land]),
  ...route.passages.flatMap(p=>[p.start,p.end]),(route.passages[1].start+route.passages[1].end)/2];
const h=1/4800;
let maxJoinVelocity=0,maxJoinAcceleration=0;
for(const t of boundaries){
  const y=[-3,-2,-1,0,1,2,3].map(i=>studioPose(t+i*h).y);
  const leftVelocity=(3*y[3]-4*y[2]+y[1])/(2*h),rightVelocity=(-3*y[3]+4*y[4]-y[5])/(2*h);
  const leftAcceleration=(2*y[3]-5*y[2]+4*y[1]-y[0])/(h*h);
  const rightAcceleration=(2*y[3]-5*y[4]+4*y[5]-y[6])/(h*h);
  maxJoinVelocity=Math.max(maxJoinVelocity,Math.abs(leftVelocity-rightVelocity));
  maxJoinAcceleration=Math.max(maxJoinAcceleration,Math.abs(leftAcceleration-rightAcceleration));
}
assert.ok(maxJoinVelocity<.02,`screen pelvis join speed ${maxJoinVelocity}`);
assert.ok(maxJoinAcceleration<4,`screen pelvis join acceleration ${maxJoinAcceleration}`);
console.log('Bookbinder grounded poses',JSON.stringify({supportCount,maxContactError,maxPenetration,maxFlatSlip,
  gaps,restFlexions,minimumReachReserve,maxFrameCurvature,maxWalkingFrameCurvature,maxWalkingForwardCurvature,
  steadyForwardSpeed:[Math.min(...forwardSpeeds),Math.max(...forwardSpeeds)],maxJoinVelocity,maxJoinAcceleration}));

// Swing and contact share a stride clock. The small pitch belongs to the upper
// body: even at its extrema both hip anchors must stay in the same place.
for (const passage of route.passages) {
  if (passage.mode === 'turn') {
    assert.equal(studioPose((passage.start + passage.end) / 2).artist.torsoPitch, 0);
    continue;
  }
  const angles: number[] = [];
  for (let frame = Math.ceil(passage.start * bookbinderSettings.fps); frame < passage.end * bookbinderSettings.fps; frame++) {
    const {artist} = atFrame(frame);
    assert.ok(artist.torsoPitch !== undefined);
    angles.push(artist.torsoPitch * 180 / Math.PI);
    for (const layer of ['near', 'far'] as const) {
      assert.deepEqual(artistHip(artist, layer), artistHip({...artist, torsoPitch: 0}, layer));
    }
  }
  assert.ok(Math.max(...angles) - Math.min(...angles) > 2 && Math.max(...angles) < 4);
  assert.equal(studioPose(passage.start).artist.torsoPitch, 0);
  assert.equal(studioPose(passage.end).artist.torsoPitch, 0);
}
