import assert from 'node:assert/strict';
import {pointInFrame3,sub3,vectorFromFrame3} from '../src/core/frame3';
import type {Vec3} from '../src/core/spatial';
import {doorJamb,doorLeafBounds,workshopDoorPose} from '../src/examples/workshop-door/scene';
import {cargoSize,craneBeats,cranePose,pads,slewPivot} from '../src/examples/yard-crane/motion';

import {bench,greenhousePose,placement,traySize,vent,ventTiming} from '../src/examples/greenhouse-vent/motion';
import {greenhouseVentSettings} from '../src/examples/greenhouse-vent/settings';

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
const greenhouseStart=greenhousePose(0);
const seatedTray=greenhousePose(placement.contact/greenhouseVentSettings.fps).tray;
const openVent=greenhousePose(ventTiming.hold/greenhouseVentSettings.fps).opening;
assert.equal(openVent.angle,vent.maximumAngle);
assert.ok(openVent.tip[1]>greenhouseStart.opening.tip[1]&&openVent.tip[2]>greenhouseStart.opening.tip[2]);
assert.equal(seatedTray[1],bench.top);
assert.ok(seatedTray[0]-traySize.halfWidth>bench.left&&seatedTray[0]+traySize.halfWidth<bench.right);
assert.ok(seatedTray[2]-traySize.halfDepth>bench.near&&seatedTray[2]+traySize.halfDepth<bench.far);
const {durationInFrames,fps}=greenhouseVentSettings;
for(let sample=0;sample<=(durationInFrames-1)*8;sample++){
  const frame=sample/8;
  const {opening,tray,gardener,grips}=greenhousePose(frame/fps);
  assert.deepEqual(opening.pins,greenhouseStart.opening.pins);
  assert.ok(Math.abs(distance(opening.tip,pointInFrame3(opening.leaf,[vent.width/2,0,0]))-vent.depth)<1e-7);
  assert.deepEqual(gardener.stance.feet,greenhouseStart.gardener.stance.feet);
  assert.ok(tray[1]>=bench.top);
  if(frame>=placement.contact)assert.deepEqual(tray,seatedTray);
  for(const [i,{hand}] of gardener.limbs.entries()){
    if(frame<=placement.release)close(hand,grips[i]);
    else {
      const clearance=Math.hypot(Math.max(bench.left-hand[0],0),Math.max(hand[1]-bench.top,0));
      assert.ok(clearance>7,'Move the hand clear of the drawn table edge before lowering it');
    }
  }
}
assert.ok(greenhousePose(placement.contact/fps).opening.angle>0);
assert.ok(greenhousePose(placement.contact/fps).opening.angle<vent.maximumAngle);
console.log('PASS workshop door and greenhouse vent axes, tray support and release, crane rail, rope, pickup and placement');
