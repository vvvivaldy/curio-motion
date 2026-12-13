import assert from 'node:assert/strict';
import {eventFrames,contactFrames} from '../src/examples/event-frames';
import {previewFrame} from '../src/example-choice';
import {transferMotion,transferEvents,transferChecks} from '../src/examples/case-transfer/weight-motion';
import {transferSound,lightStudy,heavyStudy} from '../src/examples/case-transfer/weight-sound';
import {pageMotion,pageChecks,pageEvents,width} from '../src/examples/last-page/motion';
import {pageMix,lastPageSound} from '../src/examples/last-page/sound';
import {dropEvents,dropPose,glass} from '../src/examples/raindrop/motion';
import {dropSound} from '../src/examples/raindrop/sound';
import {windowPose,windowEvents,sashViews,projectWindow} from '../src/examples/window-turn/motion';
import {frontSound,sideSound} from '../src/examples/window-turn/sound';
import {currentContacts} from './scene-contacts';
import {pointInFrame3,vectorFromFrame3,sub3} from '../src/core/frame3';
import {mixedCue,selectedMix,mixRecord} from '../src/audio/choice';
import {masterGain, type AudioProgram} from '../src/audio/timeline';
import {buildFoleyManifest} from '../src/audio/foley';

const at=(program:AudioProgram,id:string)=>{
 const sound=program.cues.find(cue=>cue.id===id);
 assert(sound,id);
 return sound.from+(sound.attackOffset??0);
};
const close=(a:number,b:number)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b);
assert.equal(masterGain(),1);
close(masterGain(20),10);close(masterGain(-20),.1);
for(const value of [25,-61,Infinity,NaN])assert.throws(()=>masterGain(value));
assert.equal(heavyStudy.audioReview.masterDb,lightStudy.audioReview.masterDb);
assert.equal(frontSound.audioReview.masterDb,sideSound.audioReview.masterDb);
const testTime={fps:24,durationInFrames:10};
for(const n of [10,-1,1.1,NaN])assert.throws(()=>eventFrames(testTime,{invalid:n}));
assert.throws(()=>eventFrames(testTime,{first:7,last:6}));
assert.deepEqual(contactFrames(testTime,0,9,9),[0,1,8,9]);
assert.equal(previewFrame('?frame=40',10),9);
for(const value of ['abc','-2','0.3','Infinity',''])assert.equal(previewFrame('?frame='+value,10,6),6);

for(const kind of ['light','heavy'] as const){
 const start=transferEvents(kind);
 for(const d of [0,3,5]){
  const pose=transferMotion(kind,d),e=transferEvents(kind,d),checks=transferChecks(kind,d);
  const sound=transferSound(kind,d);
  assert.equal(e.grip,start.grip);
  for(const field of ['lift','glance','pass','seat','relief'] as const)assert.equal(e[field],start[field]+d);
  for(const [id,n] of Object.entries({air:0,grip:e.grip,load:e.lift,transfer:e.pass,seat:e.seat}))assert.equal(at(sound,id),n);
  for(const n of [e.lift,e.pass,e.seat])for(const offset of [-1,0,1])assert(checks.includes(n+offset));
  const baseline=pose(0);
  for(let f=0;f<=119;f+=.25){
   const p=pose(f/24);
   assert.deepEqual(p.left,baseline.left);assert.deepEqual(p.right,baseline.right);
   if(f>=e.touch&&f<=e.seat){
    close(p.handle[0]-p.wrist[0],17);close(p.handle[1]-p.wrist[1],4);
   }
   if(f<=e.lift)assert.deepEqual(p.object,baseline.object);
   if(f>=e.seat)assert.deepEqual(p.object,[525,410]);
  }
  assert.deepEqual([...checks].reverse().map(f=>pose(f/24)),checks.map(f=>pose(f/24)).reverse());
 }
}
assert(transferMotion('heavy')(46/24).hip[1]>transferMotion('light')(32/24).hip[1]+17);

for(const d of [0,4,5]){
 const e=pageEvents(d),pose=pageMotion(d),sound=pageMix(d);
 assert.equal(e.glance,64+d);assert.equal(e.release,84+d);
 assert.equal(at(sound,'pass'),78+d);assert.equal(at(sound,'release'),84+d);
 assert.equal(at(sound,'score'),0);assert.equal(at(sound,'air'),0);
 assert.equal(at(sound,'seat'),397);assert.equal(at(sound,'warn'),101);
 assert.equal(pose(100/24).lit,0);assert(pose(101/24).lit>0);
 const checks=pageChecks(d);
 for(const n of [e.pass,e.release,e.launch,e.land])for(const offset of [-1,0,1])assert(checks.includes(n+offset));
 for(let f=0;f<=431;f++){
  const p=pose(f/24);
  assert(p.angle>=0&&p.angle<=164);
  if(f>=e.catch&&f<=e.off){
   const [x,y,z]=pointInFrame3(p.lid,[width-9,24,235]);
   const scale=p.lens.focal/(z-p.lens.z);
   close(p.back[0],p.centre[0]+(x-p.lens.x)*scale);
   close(p.back[1],p.centre[1]+((p.lens.y??0)-y)*scale);
  }
  if(f>=e.hover&&f<=e.decision)close(p.angle,6.1);
  if(f>=e.glow&&f<=e.launch)assert(284*p.sn>20,'the light needs room');
  if(f>=e.land)assert.deepEqual(p.fly,p.perched);
  if(f>=e.release+25)assert.deepEqual(p.front,[521,555]);
 }
 const rush=pose(103/24).angle-pose(104/24).angle;
 const landing=pose(396/24).angle-pose(397/24).angle;
 assert(rush>4&&landing<.35);
 for(const f of [0,113,166,200,217,311,397,431])assert.deepEqual(pose(f/24).fly,pageMotion(0)(f/24).fly);
 assert.deepEqual(checks.map(f=>pose(f/24)).reverse(),[...checks].reverse().map(f=>pose(f/24)));
}
assert.equal(currentContacts('last-page').length,pageChecks().length);
assert(currentContacts('case-transfer-heavy').includes(28));

for(const delay of [0,5]){
 for(let f=dropEvents.stick;f<=dropEvents.snap;f+=.25){
  const p=dropPose(f/24,delay);
  assert(p.anchored);close(p.tipX,glass);close(p.tipY,309);
 }
 assert(!dropPose((dropEvents.snap+1)/24,delay).anchored);
 const landing=dropPose(dropEvents.land/24,delay);
 close(landing.y+landing.ry,landing.leaf);
}
for(const view of sashViews){
 for(const degrees of [20,32,52,58]){
  const rest=windowPose(0,view,degrees);
  for(let f=windowEvents.grip;f<=windowEvents.release;f++){
   const p=windowPose(f/24,view,degrees);
   assert.deepEqual(projectWindow(p,p.hingeTop),projectWindow(rest,rest.hingeTop));
   for(const q of p.shadow.flat()){
    close(q[1],-265);assert(q[2]>=-147.0001&&q[2]<=44.0001);
   }
   const local=(point:typeof p.thumb)=>vectorFromFrame3(p.frame,sub3(point,p.frame.origin));
   close(local(p.thumb)[2],-22);
   for(const {tip} of p.fingers)close(local(tip)[2],28);
  }
 }
}
assert.notDeepEqual(projectWindow(windowPose(0,'front'),windowPose(0).corner),
  projectWindow(windowPose(0,'side'),windowPose(0).corner));

for(const {audioReview,soundChoices} of [lastPageSound,dropSound]){
 const [first,second]=soundChoices;
 const one=first.options[1].cue,two=second.options[1].cue;
 const legacy=selectedMix(soundChoices,{version:1,composition:'Film',event:one.id,file:one.file},'Film');
 assert.deepEqual(legacy.cues,[one,second.original]);assert(legacy.music);
 const record=mixRecord(soundChoices,{cues:[one,two],music:false},'Film');
 assert(record&&record.version===2);
 const mix=selectedMix(soundChoices,record,'Film');
 assert.deepEqual(mix,{cues:[one,two],music:false});
 assert.throws(()=>selectedMix(soundChoices,record,'Another'));
 assert.throws(()=>selectedMix(soundChoices,{...record,events:[record.events[0],record.events[0]]},'Film'));
 assert.throws(()=>selectedMix(soundChoices,{...record,events:[{event:one.id,file:'unknown.wav'}]},'Film'));
 for(const group of soundChoices)for(const {cue} of group.options){
  assert.equal(cue.from+(cue.attackOffset??0),at(audioReview,group.original.id));
 }
 const cues=audioReview.cues.filter(cue=>cue.role!=='music').map(cue=>mixedCue(cue,mix));
 assert.equal(at({cues},one.id),at(audioReview,one.id));assert.equal(at({cues},two.id),at(audioReview,two.id));
 assert(cues.some(c=>c.file===one.file)&&cues.some(c=>c.file===two.file));
}
for(const program of [lastPageSound.audioReview,dropSound.audioReview,transferSound('heavy'),frontSound.audioReview]){
 const manifest=buildFoleyManifest(program.cues,24,432);
 for(const cue of program.cues){
  const rows=manifest.rows.filter(r=>r.cue===cue.id);
  assert(rows.length&&rows.every(r=>r.source?.license&&r.sha256),cue.id+' needs rights and recording bytes');
 }
}
console.log('2.3 studies · supports, grips, retiming, camera, contact, sound variants and source trace passed');
