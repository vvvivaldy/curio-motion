import assert from 'node:assert/strict';
import {clipConvex} from '../src/core/eye';
import {checkContact,type ObjectGeometry} from '../src/core/relations';
import {retimeTimeline} from '../src/core/time';
import type {Point2} from '../src/core/spatial';
import {handoffFaceFrames,handoffFrames,handoffPose} from '../src/examples/bookbinder/handoff-motion';
import {bookbinderEye} from '../src/examples/bookbinder/face-acting';
import {bookbinderHandoffSettings,bookbinderPressSettings} from '../src/examples/bookbinder/handoff-settings';
import {pressPose,solvePressLinks} from '../src/examples/bookbinder/press-scene';

const {fps,durationInFrames}=bookbinderHandoffSettings,marks=handoffFrames;
const at=(n:number)=>handoffPose(n/fps);
const distance=([a,b]:Point2,[x,y]:Point2)=>Math.hypot(a-x,b-y);
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9);
const world=(id:string,points:Point2[]):ObjectGeometry=>({id,frame:{origin:[0,0],angle:0,scale:1},
  anchors:Object.fromEntries(points.map((point,i)=>[String(i+1),point]))});
function contactScan(frame:number,pose=at(frame)) {
  return (['right','left'] as const).flatMap(side=>{
    const closed=side==='right'?pose.rightClosed:pose.leftClosed;
    if (closed!==1) return [];
    const {expected,actual}=pose.contact[side];
    const atlas=world('atlas',expected),hand=world(side,actual);
    return actual.map((_,index)=>{
      const anchor=String(index+1);
      return {frame,...checkContact('atlas/'+side+'/pad-'+anchor,{object:hand,anchor},{object:atlas,anchor},.12)};
    });
  });
}
const freeze=at(marks.hold).atlas;
let samples=0, overlap=0, maximumPadGap=0, maximumRetreatWristAngle=0;
for(let frame=0;frame<durationInFrames;frame++){
  const pose=at(frame);
  for(const {shoulder,elbow,wrist} of [pose.rightArm,pose.leftArm]){
    close(distance(shoulder,elbow),35);
    close(distance(elbow,wrist),26);
  }
  const owner=frame<marks.pickup || frame>=marks.land?'table':frame<marks.transfer?'right':'left';
  assert.equal(pose.owner,owner);
  if(owner==='left') assert.equal(pose.leftClosed,1);
  if(pose.leftClosed===1) close(distance(pose.contact.left.palm.expected,pose.contact.left.palm.actual),0);
  if(frame>=marks.rightOpens && frame<=144){
    const {elbow,wrist}=pose.rightArm;
    const angle=pose.right.angle-Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0]);
    maximumRetreatWristAngle=Math.max(maximumRetreatWristAngle,Math.abs(angle));
  }
  if(owner==='right') assert.equal(pose.rightClosed,1);
  if(frame>=marks.hold && frame<=marks.lower){
    close(distance(pose.atlas.origin,freeze.origin),0);
    close(pose.atlas.angle,freeze.angle);
    close(pose.atlas.scale,freeze.scale);
  }
  if(pose.leftClosed===1 && pose.rightClosed===1) overlap++;
  for(const side of ['right','left'] as const) {
    if((side==='right'?pose.rightClosed:pose.leftClosed)!==1) continue;
    const {expected,actual}=pose.contact[side];
    for(const [i,point] of actual.entries()) maximumPadGap=Math.max(maximumPadGap,distance(point,expected[i]));
  }
  for(const relation of contactScan(frame,pose)){
    assert.equal(relation.status,'pass',JSON.stringify(relation));
    samples++;
  }
}
assert.equal(overlap,11);
// Screen-space guard for this shot only. Show 23 reached 92° on the same retreat.
assert.ok(maximumRetreatWristAngle<Math.PI/3);
for(const frame of [0,203]){
  const {leftArm,left}=at(frame);
  const {elbow,wrist}=leftArm;
  close(left.angle-Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0]),.09);
  const hand=at(frame).leftHand;
  assert.ok(hand.fingers.every(([x],i)=>x>hand.bases[i][0]));
}
const open=at(85),rest=at(0);
assert.equal(open.leftClosed,0);
assert.ok(distance(open.leftHand.fingers[1],open.leftHand.thumb)
  > distance(rest.leftHand.fingers[1],rest.leftHand.thumb)+3);
assert.ok(maximumPadGap<1e-9);
assert.deepEqual(at(marks.land).atlas,{origin:[482,310],angle:0,scale:1});
const slip=104;
const slips=[slip-1,slip,slip+1].flatMap(frame=>{
  const pose=at(frame);
  if(frame===slip) pose.contact.left.actual[1][0]+=2.4;
  return contactScan(frame,pose).filter(r=>r.status==='fail');
});
assert.deepEqual(slips.map(r=>({frame:r.frame,relation:r.relation})),[{frame:104,relation:'atlas/left/pad-2'}]);
const time=84/fps;
const slow=retimeTimeline(bookbinderHandoffSettings,.75);
const fast=retimeTimeline(bookbinderHandoffSettings,1.5);
const slowArm=handoffPose(slow.actionTime(time/.75)).rightArm;
const fastArm=handoffPose(fast.actionTime(time/1.5)).rightArm;
assert.equal(slowArm.flexion,fastArm.flexion);
assert.equal(slowArm.sleeveCompression,fastArm.sleeveCompression);
assert.ok(slowArm.sleeveCompression>0);

const face=(frame:number)=>at(frame).artist.face;
const eye=(frame:number)=>bookbinderEye(face(frame));
const {spine,palm,blinkClosed,blinkOpens,blinkOpen,settled}=handoffFaceFrames;
assert.deepEqual(at(spine).right.origin,rest.right.origin);
assert.ok(face(spine).gaze[1]>face(0).gaze[1]+.45);
assert.deepEqual(at(palm).left.origin,rest.left.origin);
assert.ok(face(palm).gaze[0]<face(palm-6).gaze[0]-.35);
// Keep the head back during the close pass, then nod towards the table.
assert.ok(at(marks.leftContact).artist.headPitch!<at(marks.pickup).artist.headPitch!);
assert.ok(at(marks.land).artist.headPitch!>at(marks.leftContact).artist.headPitch!);
for(const frame of [marks.rightContact,marks.leftContact,marks.transfer,marks.land]){
  assert.ok(eye(frame).open>.65);
  assert.ok(eye(frame).pupil.length>10);
}
for(const frame of [blinkClosed,blinkOpens]){
  assert.equal(at(frame).owner,'table');
  assert.equal(eye(frame).open,0);
  assert.equal(eye(frame).aperture.length+eye(frame).pupil.length+eye(frame).glint.length,0);
}
assert.ok(eye(blinkOpen).open>.9);
assert.ok(face(marks.land).smile<.1&&face(settled).smile>.6);
assert.deepEqual(face(settled),face(durationInFrames-1));

const polygonArea=(points:Point2[])=>Math.abs(points.reduce((sum,[x,y],i)=>{
  const [a,b]=points[(i+1)%points.length];
  return sum+x*b-y*a;
},0));
for(let frame=0;frame<durationInFrames;frame+=.25){
  const {aperture,pupil,glint}=eye(frame);
  if(aperture.length===0) continue;
  // The aperture and pupil retain the same boundary after clipping,
  // including the narrow opening on each side of the blink.
  for(const [points,boundary] of [[pupil,aperture],[glint,pupil]]){
    if(!points.length) continue;
    const clipped=clipConvex(points,boundary);
    assert.ok(clipped.length>0);
    close(polygonArea(clipped),polygonArea(points));
  }
}
console.log('PASS handoff face: eye lead before each reach, aperture clipping, blink after support and settled expression');

const roots:number[]=[], guide:number[]=[];
for(let frame=0;frame<bookbinderPressSettings.durationInFrames;frame++){
  const p=pressPose(frame/fps);
  close(distance(p.root,p.elbow),p.lengths[0]);
  close(distance(p.elbow,p.target),p.lengths[1]);
  close(p.target[0],603);
  roots.push(p.root[0]);guide.push(p.target[1]);
}
assert.equal(Math.max(...roots)-Math.min(...roots),46);
assert.equal(Math.max(...guide)-Math.min(...guide),77);
const impossible=77;
const invalid=[impossible-1,impossible,impossible+1].flatMap(frame=>{
  const p=pressPose(frame/fps),target:Point2=[p.target[0]+(frame===impossible?122:0),p.target[1]];
  try{solvePressLinks(p.root,target);return [];}
  catch(error){return [{object:'press',frame,reason:(error as Error).message}];}
});
assert.deepEqual(invalid,[{object:'press',frame:77,reason:'Unreachable two-bone target'}]);
console.log('PASS bookbinder-handoff and press: contact intervals, signed frame diagnostics and fixed length links',
  {samples,overlap,maximumPadGap,maximumRetreatWristDegrees:maximumRetreatWristAngle*180/Math.PI,slip:slips[0],invalid:invalid[0],fold:slowArm.sleeveCompression});
