import {inspectChimes} from '../src/examples/chime-bench/inspection';
import type {AxisAlignedBox3} from '../src/core/surface-clearance';
import assert from 'node:assert/strict';
import {checkSolid, coveredSurface, inspectMotion, type MotionFrame, type TrackedObject} from '../src/core/motion-inspection';
import {sampleStep} from '../src/core/contacts';
import {checkContact, type AnchorRef} from '../src/core/relations';
import type {PaperTriangle3} from '../src/core/paper-visibility';
import type {Point2} from '../src/core/spatial';

const rules={width:200,height:160,maxTravel:10,maxSizeRatio:1.5};
function item(x=20,scale=1,visible=true):TrackedObject {
  return {id:'lamp',visible,bounds:{x,y:10*scale,width:6*scale,height:9*scale},
    transform:{origin:[x,10*scale],angle:0,scale},edgeX:x};
}
const first={frame:0,objects:[item()]};
function pair(after:TrackedObject[],override:Partial<MotionFrame>={}) {
  return inspectMotion([first,{frame:1,objects:after,...override}],rules).findings;
}
assert.equal(pair([])[0].reason,'disappearance');
assert.equal(pair([item(20,1,false)])[0].reason,'disappearance');
assert.deepEqual(pair([item(201,1,false)]),[]);
assert.deepEqual(pair([item(-10,1,false)]),[]);
assert.deepEqual(pair([{...item(20,1,false),hiddenReason:'authored'}]),[]);
assert.deepEqual(pair([],{frame:3}),[]);
assert.deepEqual(inspectMotion([first,{frame:1,objects:[]}],{...rules,cuts:[1]}).findings,[]);
assert.deepEqual(pair([item(75)]).map(r=>r.reason),['position']);
assert.deepEqual(pair([item(20,2)]).map(r=>r.reason),['size']);
assert.deepEqual(pair([item(115,2)],{camera:{origin:[75,0],scale:2}}),[]);
function edge(xs:number[]){
  return inspectMotion(xs.map((x,frame)=>({frame,objects:[item(x)]})),rules).findings;
}
assert.deepEqual(edge([20,23,20]).map(r=>[r.frame,r.reason]),[[1,'edge-reversal']]);
assert.deepEqual(edge([20,23,26]),[]);
assert.throws(()=>pair([item(),item()]),RangeError);
assert.throws(()=>pair([item(20,0)]),RangeError);
assert.throws(()=>pair([item()],{frame:0}),RangeError);
const surface=(id:string,z:number):PaperTriangle3=>({id,owner:'cover',vertices:[[0,0,z],[6,0,z],[0,6,z]]});
const view={origin:[40,40] as Point2,yaw:0,elevation:0,scale:1};
const lamp=surface('lamp',0);
assert.equal(coveredSurface(lamp,[surface('front',1)],view),true);
assert.equal(coveredSurface(lamp,[surface('back',-1)],view),false);
assert.deepEqual(pair([{...item(20,1,false),hiddenReason:coveredSurface(lamp,[surface('front',1)],view)?'occluded':undefined}]),[]);
assert.equal(pair([{...item(20,1,false),hiddenReason:coveredSurface(lamp,[surface('back',-1)],view)?'occluded':undefined}])[0].severity,'suspect');
const box:AxisAlignedBox3={min:[1,1,0],max:[3,3,2]};
const contact=checkSolid('cover/box',[lamp],box);
const through=checkSolid('cover/box',[surface('page',1)],box);
assert.deepEqual(pair([item()],{constraints:[contact]}),[]);
assert.equal(pair([item()],{constraints:[through]})[0].severity,'violation');
const anchor=(id:string,origin:Point2):AnchorRef=>({anchor:'pad',object:{id,
  frame:{origin,scale:1,angle:0},anchors:{pad:[0,0]},regions:{}}});
const step={from:[10,20] as Point2,to:[24,20] as Point2,start:0,end:1,lift:10};
function foot(time:number,slip:number) {
  const {position,planted}=sampleStep(time,step);
  const checks=planted?[checkContact('sole/tread',anchor('foot',[position[0]+slip,position[1]]),
    anchor('tread',time<=step.start?step.from:step.to),.01)]:[];
  return pair([item()],{constraints:checks});
}
assert.equal(foot(1,2)[0].severity,'violation');
assert.deepEqual(foot(.5,0),[]);
assert.deepEqual(foot(1,0),[]);
assert.equal(pair([item()],{constraints:[{relation:'look',status:'needs-review',message:'Check eye'}]})[0].severity,'suspect');
console.log('PASS motion: visibility, occlusion, edge exit, cut, position, scale, camera, edge jitter, support and depth');

const chimes=inspectChimes();
assert.equal(chimes.samples.length,72);
assert.equal(chimes.samples.flatMap(f=>f.constraints ?? []).length,7);
assert.deepEqual(chimes.findings,[]);
