import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {placeWalkBoot} from '../src/core/walk-leg';
import {artistShoulder} from '../src/examples/bookbinder/artist';
import {studioCamera} from '../src/examples/bookbinder/floor';
import {forwardJump,heavyForwardJump,powerJump,shortJump} from '../src/examples/bookbinder/jump-motion';
import {bookbinderJumpSettings,bookbinderLandingStudySettings,standingStudyFrames} from '../src/examples/bookbinder/jump-settings';
import {drawnOutsoles} from './lib/bookbinder-outsoles';

const {fps}=bookbinderJumpSettings;
const {scale}=studioCamera;
const subframes=32,epsilon=1e-8;
const sides=['near','far'] as const;
const distance=(a:readonly number[],b:readonly number[])=>Math.hypot(...a.map((value,i)=>value-b[i]));
const flex=(foot:ReturnType<typeof shortJump.sample>['feet']['near'])=>2*Math.acos(distance(foot.hip,foot.ankle)/80)*180/Math.PI;

function checkJump(key:string,jump:typeof shortJump,travel:number,last:number){
  const {takeoff,contact,flat,roll,settled,crouch}=jump.frames;
  const at=(frame:number)=>jump.sample(frame/fps);
  const start=at(0),finish=at(settled);
  assert.ok(Math.abs(finish.x-start.x-travel*scale)<epsilon);
  const flatStart=drawnOutsoles(start.artist),flatFinish=drawnOutsoles(finish.artist);
  const metrics={samplingHz:fps*subframes,samples:last*subframes+1,maxReach:0,minKneeFlexion:Infinity,
    maxKneeFlexion:0,maxFloorPenetrationPx:0,maxSupportGapPx:0,maxFlatDriftPx:0,maxRockerSlipPxPerSecond:0,
    minAirborneClearancePx:Infinity,minLeadInFlight:Infinity,maxLeadInFlight:-Infinity,
    maxCompression:0,peakCompressionFrame:0,maxRebound:0};
  const delta=.00001;
  let rebounded=false;
  for(let tick=0;tick<=last*subframes;tick++){
    const f=tick/subframes,p=at(f),outlines=drawnOutsoles(p.artist);
    const planted=f<=takeoff||f>=contact;
    const anchor=f<=takeoff?start:finish;
    const flatAnchor=f<=takeoff?flatStart:flatFinish;
    for(const s of sides){
      const foot=p.feet[s],sole=outlines[s];
      const gap=foot.groundY-(p.y+scale*sole.bottom);
      assert.equal(sole.vertices.length,8);
      assert.ok(gap>=-epsilon, `Floor penetration at ${f} (${s})`);
      metrics.maxFloorPenetrationPx=Math.max(metrics.maxFloorPenetrationPx,-gap);
      if(planted){
        assert.ok(Math.abs(gap)<epsilon,`Lost support at ${f} (${s})`);
        assert.equal(foot.stationX,anchor.feet[s].stationX,'Neutral sole station stays fixed');
        metrics.maxSupportGapPx=Math.max(metrics.maxSupportGapPx,Math.abs(gap));
        if(f<=roll||f>=flat){
          sole.vertices.forEach(([x,y],i)=>{
            const [restX,restY]=flatAnchor[s].vertices[i];
            const drift=Math.hypot(p.x+x*scale-anchor.x-restX*scale,p.y+y*scale-anchor.y-restY*scale);
            assert.ok(drift<epsilon,`Flat outsole drift at ${f} (${s})`);
            metrics.maxFlatDriftPx=Math.max(metrics.maxFlatDriftPx,drift);
          });
        }
        if(Math.abs(foot.drawing.angle)>1e-7&&f!==takeoff&&f!==contact){
          const angle=foot.drawing.angle;
          const {ankle,contactX}=placeWalkBoot([0,0],angle);
          const x=contactX-ankle[0],y=-ankle[1];
          const localX=x*Math.cos(angle)+y*Math.sin(angle);
          const localY=-x*Math.sin(angle)+y*Math.cos(angle);
          const worldX=(frame:number)=>{
            const p=at(frame),foot=p.feet[s],theta=foot.drawing.angle;
            return p.x+scale*(foot.ankle[0]+localX*Math.cos(theta)-localY*Math.sin(theta));
          };
          const slip=Math.abs(worldX(f+delta)-worldX(f-delta))*fps/(2*delta);
          assert.ok(slip<.001,`Rocker slip at ${f} (${s})`);
          metrics.maxRockerSlipPxPerSecond=Math.max(metrics.maxRockerSlipPxPerSecond,slip);
        }
      } else {
        assert.ok(gap>0,`No flight clearance at ${f} (${s})`);
        if(Number.isInteger(f)) metrics.minAirborneClearancePx=Math.min(metrics.minAirborneClearancePx,gap);
        if(s==='near'){
          const lead=foot.ankle[0]-foot.hip[0];
          metrics.minLeadInFlight=Math.min(metrics.minLeadInFlight,lead);
          metrics.maxLeadInFlight=Math.max(metrics.maxLeadInFlight,lead);
        }
      }
      const reach=distance(foot.hip,foot.ankle),flexion=flex(foot);
      assert.ok(reach<79.8&&flexion<132&&foot.knee[0]>(foot.hip[0]+foot.ankle[0])/2,
        `Extension reserve / knee branch at ${f} (${s})`);
      assert.ok(Math.abs(distance(foot.hip,foot.knee)-40)<epsilon&&Math.abs(distance(foot.knee,foot.ankle)-40)<epsilon);
      metrics.maxReach=Math.max(metrics.maxReach,reach);
      metrics.minKneeFlexion=Math.min(metrics.minKneeFlexion,flexion);
      metrics.maxKneeFlexion=Math.max(metrics.maxKneeFlexion,flexion);
    }
    if(p.spring.offset < -epsilon) rebounded=true;
    if(rebounded) assert.ok(p.spring.offset<=epsilon,'Single damped upward return');
    if(p.spring.offset>metrics.maxCompression){
      metrics.maxCompression=p.spring.offset;
      metrics.peakCompressionFrame=f;
    }
    metrics.maxRebound=Math.max(metrics.maxRebound,-p.spring.offset);
    if(f/fps>=jump.impulse.start+jump.impulse.duration) assert.deepEqual(p.spring,{offset:0,velocity:0});
    if(f>=settled) assert.deepEqual(p,finish);
  }
  const load=at(crouch),release=at(takeoff),land=at(contact);
  const shoulder=artistShoulder(release.artist,'right');
  const drive={kneeAtLoad: flex(load.feet.near),kneeAtRelease:flex(release.feet.near),
    handAheadOfShoulderAtRelease:release.artist.rightArm!.wrist[0]-shoulder[0],
    handRiseAtRelease:shoulder[1]-release.artist.rightArm!.wrist[1],
    contactPitch:land.feet.near.drawing.angle};
  assert.ok(drive.kneeAtLoad-drive.kneeAtRelease>25&&drive.handAheadOfShoulderAtRelease>25);
  assert.ok(at(takeoff).feet.near.drawing.angle>.30);
  for(const f of [takeoff,contact]){
    const a=at(f-delta), b=at(f), c=at(f+delta);
    for(const axis of ['pelvisHeight','pelvisX'] as const){
      assert.ok(Math.abs(2*b[axis]-a[axis]-c[axis])*fps/delta<.03,`Pelvis speed join at ${f} (${axis})`);
    }
    assert.ok(Math.abs(at(f+delta).clearance-at(f-delta).clearance)*fps/(2*delta)<.01);
  }
  const info={metrics,drive,frames:jump.frames,impulse:jump.impulse};
  mkdirSync('qa',{recursive:true});
  writeFileSync(`qa/${key}-support.json`,JSON.stringify(info,null,2));
  console.log(`PASS ${key}: actual soles, rocker slip, leg reserve, speed joins and still hold`,info);
  return info;
}

const short=checkJump('bookbinder-jump',shortJump,0,bookbinderJumpSettings.durationInFrames-1);
const forward=checkJump('bookbinder-forward-jump',forwardJump,84,bookbinderJumpSettings.durationInFrames-1);
const heavy=checkJump('bookbinder-heavy-landing',heavyForwardJump,84,bookbinderLandingStudySettings.durationInFrames-1);
const power=checkJump('bookbinder-power-jump',powerJump,146,standingStudyFrames-1);
assert.ok(short.drive.contactPitch>0&&forward.drive.contactPitch<0&&power.drive.contactPitch<forward.drive.contactPitch);
assert.ok(forward.metrics.maxLeadInFlight>10 && short.metrics.maxLeadInFlight<2);
assert.ok(power.metrics.minLeadInFlight<-25 && power.metrics.maxLeadInFlight>27);
assert.ok(power.drive.kneeAtRelease<31&&power.drive.handRiseAtRelease>15&&power.metrics.maxKneeFlexion>105);
assert.ok(heavy.metrics.maxCompression>forward.metrics.maxCompression*1.6&&heavy.metrics.maxRebound===0);
assert.ok(heavy.metrics.peakCompressionFrame>forward.metrics.peakCompressionFrame+2);
assert.ok(short.metrics.maxRebound>1&&forward.metrics.maxRebound>1);
for(let tick=0;tick<=forwardJump.frames.contact*subframes;tick++){
  const t=tick/(subframes*fps);
  assert.deepEqual(heavyForwardJump.sample(t),forwardJump.sample(t),'Both treatments in the landing study match through first contact');
}
assert.deepEqual(heavyForwardJump.sample(4),forwardJump.sample(4),'Both treatments finish in the same stance');
