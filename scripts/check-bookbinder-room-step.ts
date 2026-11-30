import assert from 'node:assert/strict';
import type {Vec3} from '../src/core/spatial';
import {inversePan,projectAligned,projectThroughLens} from '../src/examples/bookbinder/room-camera';
import {ground,roomEye} from '../src/examples/bookbinder/room-perspective';
import {roomStepFrames,sideStepDrawing,sideStepPose,stepCameraOverscan} from '../src/examples/bookbinder/room-step-motion';
import {bookbinderRoomStepSettings} from '../src/examples/bookbinder/room-step-settings';
import {drawnOutsoles} from './lib/bookbinder-outsoles';

const {fps,durationInFrames}=bookbinderRoomStepSettings;
const poseAt=(frame:number)=>sideStepPose(frame/fps);
const f=roomStepFrames;
const base=poseAt(0),wide=poseAt(f.leftLand),final=poseAt(f.stand);
const close=(a:number,b:number,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,JSON.stringify({a,b,tolerance}));
const distance=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const dx=final.root[0]-base.root[0],dz=final.root[2]-base.root[2];
close(dx*Math.cos(base.heading)-dz*Math.sin(base.heading),0);
assert.ok(Math.hypot(dx,dz)>60);
assert.ok(distance(wide.feet.left.sole,wide.feet.right.sole)>105);
assert.ok(distance(final.feet.left.sole,final.feet.right.sole)<52);

let previous=base;
let flatSamples=0;
let airborneSamples=0;
let maximumGap=0;
let maxLeadBootAngle=0;
for(let frame=0;frame<durationInFrames;frame++){
  const p=poseAt(frame);
  const {camera,feet}=p;
  assert.equal(p.heading,base.heading);
  if(frame<=f.orbit) assert.deepEqual(camera,base.camera);
  if(frame>=f.stand) assert.deepEqual({root:p.root,lean:p.lean,gaze:p.gaze,armBalance:p.armBalance,feet},
    {root:final.root,lean:final.lean,gaze:final.gaze,armBalance:final.armBalance,feet:final.feet});
  assert.ok(feet.right.planted||feet.left.planted);
  close(Math.hypot(camera.x-p.pivot[0],camera.z-p.pivot[2]),944);
  close(projectThroughLens(p.pivot,camera)[0],roomEye[0]);
  for(const corner of [[0,0],[960,0],[960,540],[0,540]] as const){
    const [x,y]=inversePan([...corner],camera);
    assert.ok(x>-stepCameraOverscan&&x<960+stepCameraOverscan&&y>-stepCameraOverscan&&y<540+stepCameraOverscan);
  }
  const {origin,scale,artist}=sideStepDrawing(p);
  const contours=drawnOutsoles(artist);
  const rightFirst=artist.nearLeg!.footDepth!<artist.farLeg!.footDepth!;
  for(const side of ['right','left'] as const) {
    const foot=feet[side];
    if(foot.planted&&previous.feet[side].planted) assert.deepEqual(foot.sole,previous.feet[side].sole);
    close(distance(foot.hip,foot.knee),42*1.53);
    close(distance(foot.knee,foot.ankle),41*1.53);
    const outline=(side==='right')===rightFirst?contours.far:contours.near;
    const [x,y]=projectAligned(foot.sole,camera);
    const ySole=origin[1]+outline.bottom*scale;
    const gap=Math.abs(y-ySole);
    maxLeadBootAngle=Math.max(maxLeadBootAngle,Math.abs(foot.angle));
    assert.ok(x>origin[0]+outline.left*scale&&x<origin[0]+outline.right*scale);
    if(foot.planted){
      assert.equal(foot.sole[1],ground);
      assert.equal(foot.angle,0);
      maximumGap=Math.max(gap,maximumGap);
      close(gap,0,1e-7);
      flatSamples++;
    } else {
      assert.ok(foot.sole[1]>ground);
      assert.ok(ySole<projectAligned([foot.sole[0],ground,foot.sole[2]],camera)[1],
        'The actual tilted outsole clears the floor throughout swing.');
      airborneSamples++;
    }
  }
  previous=p;
}
assert.equal(airborneSamples,25);
assert.ok(maxLeadBootAngle>.18&&maxLeadBootAngle<=.185);
assert.ok(poseAt(18).gaze<base.gaze-.20);
assert.deepEqual(poseAt(18).feet.left.sole,base.feet.left.sole);
assert.ok(poseAt(27).armBalance.right>poseAt(27).armBalance.left);
assert.ok(poseAt(48).armBalance.left>poseAt(48).armBalance.right);
assert.deepEqual(final.armBalance,{right:0,left:0});
assert.equal(final.gaze,base.gaze);
const arc=(poseAt(f.orbit).camera.yaw-poseAt(f.stop).camera.yaw)*180/Math.PI;
assert.ok(arc>8.7&&arc<8.9);
console.log('PASS bookbinder-room-step: lateral direction, drawn outsole support and invariant pose on orbit',
  {frames:durationInFrames,flatSamples,airborneSamples,maximumGap,maxLeadBootAngle,arc});
