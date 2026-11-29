import assert from 'node:assert/strict';
import {pointInFrame3,sub3,vectorFromFrame3} from '../src/core/frame3';
import type {Vec3} from '../src/core/spatial';
import {doorJamb,doorLeafBounds,workshopDoorPose} from '../src/examples/workshop-door/scene';
import {cargoSize,craneBeats,cranePose,pads,slewPivot} from '../src/examples/yard-crane/motion';

const distance=(a:Vec3,b:Vec3)=>Math.hypot(...sub3(a,b));
const close=(a:Vec3,b:Vec3)=>assert.ok(distance(a,b)<1e-7);
const initial=workshopDoorPose(0);
const radius=distance(initial.tip,initial.leaf.origin);
for(let i=0;i<=143*8;i++){
  const pose=workshopDoorPose(i/(24*8));
  assert.deepEqual(pose.hinges,initial.hinges);
  assert.ok(Math.abs(distance(pose.tip,pose.leaf.origin)-radius)<1e-7);
  for(const x of [doorLeafBounds.lo[0],doorLeafBounds.hi[0]]){
    for(const z of [doorLeafBounds.lo[2],doorLeafBounds.hi[2]]){
      const [worldX]=pointInFrame3(pose.leaf,[x,doorLeafBounds.lo[1],z]);
      assert.ok(worldX>doorJamb.left&&worldX<doorJamb.right);
    }
  }
}
assert.notEqual(workshopDoorPose(65/24).tip[2],initial.tip[2]);
assert.notEqual(workshopDoorPose(143/24).camera.x,initial.camera.x);
assert.deepEqual(workshopDoorPose(143/24).tip,initial.tip);

const source=cranePose(0),placed=cranePose(craneBeats.planted/24),final=cranePose(263/24);
for(let i=0;i<=263*8;i++){
  const pose=cranePose(i/(24*8));
  close(pose.boom.origin,slewPivot);
  close(vectorFromFrame3(pose.boom,sub3(pose.trolley.origin,slewPivot)),[pose.travel,0,0]);
  close(pose.ropeStart,pointInFrame3(pose.trolley,[0,-9,0]));
  assert.ok(pose.ropeLength>0&&Math.abs(distance(pose.ropeStart,pose.ropeEnd)-pose.ropeLength)<1e-7);
  if(pose.attached)close(pose.eye,pose.hook);
  if(pose.support!=='hook')assert.deepEqual(pose.cargo,pose.support==='source'?source.cargo:placed.cargo);
}
const pickup=cranePose(craneBeats.pickup/24),release=cranePose(craneBeats.release/24);
close(pickup.cargo.origin,source.cargo.origin);
close(placed.cargo.origin,[pads[1].centre[0],pads[1].top,pads[1].centre[2]]);
close(release.eye,release.hook);
assert.equal(placed.support,'destination');
assert.equal(placed.attached,true);
assert.equal(final.attached,false);
assert.deepEqual(final.cargo,placed.cargo);
assert.ok(final.hook[1]>final.cargo.origin[1]+cargoSize.eyeHeight+80);
assert.notEqual(source.travel,placed.travel);
console.log('PASS workshop door axis and crane rail, rope, pickup and placement');
