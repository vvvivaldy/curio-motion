import assert from 'node:assert/strict';
import {localPoint,transformPoint,type Point2,type Vec3} from '../src/core/spatial';
import {artistNearEye} from '../src/examples/bookbinder/artist';
import {handoffArtist,handoffPose} from '../src/examples/bookbinder/handoff-motion';
import {gripPose} from '../src/examples/bookbinder/grip-scene';
import {deskRange, roomStockDepth, windowFloorPoint} from '../src/examples/bookbinder/room-art';
import {cameraForTrial, cameraForWorkshop, inversePan, lensTrials, projectAligned, projectThroughLens} from '../src/examples/bookbinder/room-camera';
import {gripCameraPose, roomWalkLayout, walkCameraPose} from '../src/examples/bookbinder/room-camera-scene';
import {cameraOverscan} from '../src/examples/bookbinder/room-pan';
import {ground, roomUnproject, worktop} from '../src/examples/bookbinder/room-perspective';
import {drawnOutsoles} from './lib/bookbinder-outsoles';

const distance=([ax,ay]:Point2,[bx,by]:Point2)=>Math.hypot(ax-bx,ay-by);
const span=(z:number,camera:Parameters<typeof projectAligned>[1])=>distance(
  projectAligned([0,0,z],camera),projectAligned([0,92,z],camera));
for(const trial of lensTrials) {
  const first=cameraForTrial(0,trial),last=cameraForTrial(3.9,trial);
  const near=span(0,last)/span(0,first),far=span(650,last)/span(650,first);
  if(trial==='dolly') assert.ok(near>1.25&&far>1.1&&far<near);
  if(trial==='zoom') assert.ok(near>1.25&&Math.abs(far-near)<1e-12);
  if(trial==='dolly-zoom') assert.ok(Math.abs(near-1)<1e-12&&far<.91);
}

const corners:Point2[]=[[0,0],[960,0],[960,540],[0,540]];
const checkPan=(camera:Parameters<typeof projectAligned>[1])=>{
  for(const corner of corners) {
    const [x,y]=inversePan(corner,camera);
    assert.ok(x>=-cameraOverscan && x<=960+cameraOverscan && y>=-cameraOverscan && y<=540+cameraOverscan);
  }
  for(const point of [[-990,-250,650],[740,135,340],[21,worktop,0],[-100,ground,0],[-450,ground,-225]] as Vec3[]) {
    assert.ok(distance(inversePan(projectThroughLens(point,camera),camera),projectAligned(point,camera))<1e-10);
  }
};
for(const point of [[74,47],[279,47],[74,269],[279,269]] as Point2[]) {
  const [x,y,z]=windowFloorPoint(point,650);
  const [wx,wy]=roomUnproject(point,650);
  assert.equal(y,ground);
  assert.ok(x>wx&&wy>ground&&z<650&&z>-600);
}

for(let frame=0;frame<144;frame++){
  const {camera,grip}=gripCameraPose(frame/24);
  assert.deepEqual(grip,gripPose(frame/24));
  checkPan(camera);
  if(grip.supported){
    const base=projectThroughLens(roomUnproject(grip.atlas.origin,0),camera);
    const surface=projectThroughLens([grip.atlas.origin[0]-480,worktop,0],camera);
    assert.ok(distance(base,surface)<1e-10);
  }
}

const workshopStart=cameraForWorkshop(0),workshopEnd=cameraForWorkshop(203/24);
const actionGrowth=span(0,workshopEnd)/span(0,workshopStart);
const wallGrowth=span(650,workshopEnd)/span(650,workshopStart);
assert.ok(actionGrowth>2&&wallGrowth>1.4&&wallGrowth<actionGrowth);
assert.equal(workshopStart.focal,workshopEnd.focal);
assert.deepEqual(cameraForWorkshop(4.75),workshopEnd);
for(let frame=0;frame<204;frame++){
  const camera=cameraForWorkshop(frame/24),pose=handoffPose(frame/24);
  checkPan(camera);
  const place=(point:Point2)=>projectThroughLens(roomUnproject(point,0),camera);
  const details=[localPoint([-35,-74],pose.atlas),localPoint([27,0],pose.atlas),
    pose.right.origin,pose.left.origin,transformPoint(artistNearEye(pose.artist),handoffArtist)];
  assert.ok(details.map(place).every(([x,y])=>x>28&&x<932&&y>28&&y<512),`Details out of frame at ${frame}`);
  const pads=[...pose.rightPads.fingers.map(p=>localPoint(p,pose.right)),
    ...pose.leftHand.fingers.map(p=>localPoint(p,pose.left))];
  assert.ok(pads.map(place).every(([x,y])=>x>20&&x<940&&y>20&&y<523),`Hands too close to the frame edge at ${frame}`);
  if(pose.owner==='table'){
    const [x]=roomUnproject(pose.atlas.origin,0);
    assert.ok(distance(place(pose.atlas.origin),projectThroughLens([x,worktop,0],camera))<1e-10);
  }
}
console.log('PASS bookbinder-workshop-finish: framed handoff, fixed focal length and book supports',{actionGrowth,wallGrowth});

let nearCount=0,farCount=0,flatSamples=0,crossings=0,maxSoleGap=0;
let last=walkCameraPose(0).behind;
for(let frame=0;frame<288;frame++){
  const pose=walkCameraPose(frame/24);
  checkPan(pose.camera);
  if(pose.behind!==last) {
    assert.ok(pose.x>deskRange.right+61,'Change the drawing order only during the clear turn.');
    last=pose.behind;
    crossings++;
  }
  if(pose.x>deskRange.left&&pose.x<deskRange.right) {
    if(pose.behind) farCount++;
    else {assert.ok(pose.z<deskRange.front);nearCount++;}
  }
  const shape=roomWalkLayout(pose);
  assert.ok(shape.floor.every(point=>roomStockDepth-point[2]>35),
    'Keep the paper stock clear of both walking lanes and the turn.');
  const {nearLeg,farLeg}=shape.actor;
  const outlines=drawnOutsoles(shape.actor);
  const nearFirst=nearLeg.footDepth<farLeg.footDepth;
  for(const [index,leg] of [nearLeg,farLeg].entries()){
    if(leg.contact!=='flat') continue;
    const bottom=( (index===0)===nearFirst ? outlines.far : outlines.near).bottom;
    const gap=Math.abs(shape.origin[1]+bottom*shape.scale-projectAligned(shape.floor[index],pose.camera)[1]);
    maxSoleGap=Math.max(maxSoleGap,gap);
    flatSamples++;
  }
}
assert.ok(nearCount>25&&farCount>25&&crossings===1&&flatSamples>200);
assert.ok(maxSoleGap<1.2,'Flat drawn sole must follow the perspective floor; gap was '+maxSoleGap);
console.log('PASS bookbinder-room-camera: three lens paths, pan/overscan, grip and walking silhouettes',
  {nearCount,farCount,flatSamples,crossings,maxSoleGap});
