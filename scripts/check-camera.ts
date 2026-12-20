import {harborView,card,keeperBoundary} from '../src/examples/signal-keeper/camera';
import {keeperReaction} from '../src/examples/signal-keeper/reaction';
import {signalKeeperSettings} from '../src/examples/signal-keeper/settings';
import assert from 'node:assert/strict';
import {cameraView,createCameraTrack,dolly,zoom,orbit,followTarget,shakeCamera,type CameraPose} from '../src/core/camera';
import {inspectFraming} from '../src/core/framing';
import {dot3,sub3,validateFrame3} from '../src/core/frame3';
import {projectPerspective} from '../src/core/perspective';
import type {Point2,Vec3} from '../src/core/spatial';

const centre:Point2=[320,180],base:CameraPose={position:[0,0,-800],target:[0,0,0],focal:800};
const view=cameraView(base,centre);
const near=(x:number,y:number)=>assert(Math.abs(x-y)<1e-7,x+' ≠ '+y);
const stationary:Vec3=[100,90,160];
assert.deepEqual(view.project(stationary),projectPerspective(stationary,{x:0,z:-800,focal:800},centre));
assert.throws(()=>view.project([3,0,-800]));
assert.throws(()=>view.project([4,0,-810]));
assert.throws(()=>view.scaleAt([0,0,-801]));
assert.throws(()=>cameraView({...base,position:base.target},centre));
assert.throws(()=>cameraView({...base,focal:0},centre));
assert.throws(()=>cameraView({...base,focal:Infinity},centre));
assert.throws(()=>cameraView({...base,target:[0,0,NaN]},centre));
const vertical:CameraPose={...base,position:[0,-1,0]};
assert.throws(()=>cameraView(vertical,centre),/parallel/);
validateFrame3(cameraView(vertical,centre,[0,0,1]).frame);
assert.throws(()=>dolly(base,800));
assert.throws(()=>zoom(base,0));
assert.throws(()=>orbit(base,Infinity));
const push=cameraView(dolly(base,400),centre),lens=cameraView(zoom(base,1600),centre);
near(push.scaleAt(base.target),lens.scaleAt(base.target));
assert(push.scaleAt([0,0,800])<lens.scaleAt([0,0,800]));
near(cameraView(dolly(base,-400),centre).focusDistance,1200);
const subject=(t:number):Vec3=>[40*t,50,80];
assert.deepEqual(followTarget(base,3,subject,.75).target,subject(2.25));
assert.throws(()=>followTarget(base,0,subject,-1));
const track=createCameraTrack([{...base,time:0},{...dolly(base,100),time:2},{...orbit(zoom(base,625),.44),time:4}]);
near(track(1).position[2],-750);
assert.deepEqual(track(-5),track(0));
assert.deepEqual(track(4),track(20));
assert.throws(()=>createCameraTrack([{...base,time:0},{...base,time:0}]));
const singular=createCameraTrack([{...base,time:0},{...base,time:2,position:[0,0,800]}]);
assert.throws(()=>singular(1));
const shake={seed:91,start:1,duration:2,amplitude:[2,1] as Point2,frequencyHz:12};
assert.deepEqual(shakeCamera(base,.9,shake),base);
assert.deepEqual(shakeCamera(base,3,shake),base);
assert.notDeepEqual(shakeCamera(base,2,shake),shakeCamera(base,2,{...shake,seed:12}));
assert.throws(()=>shakeCamera(base,1,{...shake,seed:1.5}));
const frames=Array.from({length:193},(_,i)=>shakeCamera(track(i/48),i/48,shake));
for(let i=192;i>=0;i--){
  assert.deepEqual(frames[i],shakeCamera(track(i/48),i/48,shake));
  const camera=cameraView(frames[i],centre);
  near(camera.project(frames[i].target)[0],320);
  near(camera.project(frames[i].target)[1],180);
  assert(Math.hypot(...sub3(frames[i].position,track(i/48).position))<2.237);
}
let previous=view.frame;
for(let n=0;n<=720;n++){
  const {frame,focusDistance}=cameraView(orbit(base,n*Math.PI/360),centre);
  near(focusDistance,800);
  assert(dot3(previous.x,frame.x)>.9999&&dot3(previous.y,frame.y)>.9999);
  previous=frame;
}
const settings={width:640,height:360,fps:24,durationInFrames:64};
const window={from:4,through:44,margin:20,subject:'head'};
const result=inspectFraming(settings,window,({frame})=>({view,points:[[0,6*frame,0],[10,6*frame-5,0]]}));
assert.deepEqual(result.first,{frame:27,framesAhead:23,edge:'top',subject:'head',overBy:2,clipped:false});
assert.equal(result.firstClip?.frame,31);
assert.equal(result.warnings.length,18);
assert(inspectFraming(settings,window,()=>({view,points:[[0,160,0]]})).pass);
assert.equal(inspectFraming(settings,window,()=>({view,points:[[0,0,-800]]})).first?.edge,'near');
for(const opt of [{from:-1},{through:64},{margin:200},{near:NaN},{subject:''}])
 assert.throws(()=>inspectFraming(settings,{...window,...opt},()=>({view,points:[[0,0,0]]})));
assert.throws(()=>inspectFraming(settings,window,()=>({view,points:[]})));
console.log('PASS dolly and zoom, 721 orbit samples, tracking, poles, 193 seeded reverse seeks, head enters margin f27 and clips f31');


const safety=inspectFraming(signalKeeperSettings,{from:0,through:215,margin:16,subject:'owl, scarf, supports and lamp'},
  ({time})=>{
    const p=keeperReaction(time),view=harborView(p);
    const front=card(view,0),lamp=card(view,132);
    return {view,points:[...keeperBoundary(view,p),front.world(31,384+p.movement.cloth[3]),
      front.world(419,619),front.world(553,619),front.world(827,619),
      lamp.world(1010,54),lamp.world(1134,148)]};
  });
assert.equal(safety.first,null,JSON.stringify(safety.first));
const pushed=harborView(keeperReaction(32/24)),changed=harborView(keeperReaction(104/24));
near(card(pushed,0).scale,card(changed,0).scale);
assert(card(pushed,930).scale+.05<card(changed,930).scale);
console.log('PASS 216 frame boundary and parallax check');
