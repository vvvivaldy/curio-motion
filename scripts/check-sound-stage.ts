import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import bank from '../src/examples/sound-stage-catalog.json';
import mix from '../src/examples/sound-mix-catalog.json';
import {applyMixCurve, clipAtContact, defineAudioProgram, distanceGain, resolveContacts, type AudioCue, type SoundBank, type SoundContact} from '../src/audio/timeline';
import {ambienceCue,cueGain} from '../src/audio/track';
import {compileSceneSound} from '../src/audio/scene-sound';
import {riverAudio} from '../src/examples/river-sampling/sound';
import {windowGustAudio} from '../src/examples/window-gust/sound';
import {releaseTime,windowGustPose} from '../src/examples/window-gust/scene';
import {craneAudio} from '../src/examples/yard-crane/sound';
import {craneBeats,cranePose} from '../src/examples/yard-crane/motion';
import {riverBeats, riverFootfalls, riverSamplingPose, seat as riverSeat} from '../src/examples/river-sampling/motion';
import {carrierAudio, carrierContacts, carrierFoley, carrierFootfalls, carrierMaterialCues, carrierRoomAudio, chartSoundCues, deliverySoundCues, doorSeat,
  doorSoundCues, doorUnlatch, robotFoley, robotSeat,
  robotSoundCues, robotWaterWindows} from '../src/examples/sound-stage';
import {handoffFrames} from '../src/examples/bookbinder/handoff-motion';
import {bookbinderAudio} from '../src/examples/bookbinder/workshop-sound';
import {distantExitCues} from '../src/examples/morning-delivery/sound';
import {infographicPose} from '../src/examples/delivery-infographic/motion';
import {morningSegments} from '../src/examples/morning-delivery/motion';
import {courierBagContacts} from '../src/examples/raccoon-courier/sound';
import {workshopDoorPose} from '../src/examples/workshop-door/scene';
import {carrierReviewAt} from '../src/player/carrier-review';

const asset = {id:'a',file:'audio/a.wav',seconds:.5,attack:.083};
const generic: SoundBank = {action:'step',material:'wood',recordings:[asset]};
const exact: SoundBank = {...generic,source:'sneaker',recordings:[asset,{...asset,id:'b',file:'audio/b.wav'}]};
const event: SoundContact = {id:'zero',frame:0,action:'step',material:'wood',source:'sneaker',gain:.65};
const second = {...event,id:'second',frame:8};
const picked = resolveContacts([event,second],[generic,exact],24,'test');
assert.deepEqual(picked,resolveContacts([second,event],[generic,exact],24,'test'));
assert.notEqual(picked[0].recording!.id,picked[1].recording!.id);
assert.equal(picked[0].cue!.from,0);
// 83 ms lies just BEFORE the two-frame boundary (83.333 ms). Keep that sample.
assert.equal(picked[0].cue!.trimBefore,1);
assert.equal(picked[0].cue!.durationInFrames,11);
const aligned = resolveContacts([event],[{...exact,recordings:[{...asset,attack:2/24}]}],24,'test');
assert.equal(aligned[0].cue!.trimBefore,2);
assert.equal(aligned[0].cue!.durationInFrames,10);
assert.equal(resolveContacts([event],[generic],24,'test')[0].warning,'unspecified-source');
assert.equal(resolveContacts([{...event,material:'wrong'}],[generic],24,'test')[0].cue,null);
assert.throws(()=>resolveContacts([event,event],[exact],24,'test'),RangeError);
assert.throws(()=>resolveContacts([{...event,gain:2}],[exact],24,'test'),RangeError);

const sceneSettings = {fps:24,durationInFrames:20};
const atStart = {kind:'contact',id:'start',label:'Contact',role:'contact',frame:0,gain:.65,recording:asset} as const;
const span = {kind:'span',id:'bed',label:'Bed',role:'ambience',from:4,to:14,gain:.62,fadeOut:3,recording:asset} as const;
const pending = {kind:'contact',id:'pending',label:'Цилиндр садится в гнездо',role:'contact',frame:17,gain:.5} as const;
const compiled = compileSceneSound(sceneSettings,[atStart,span,pending]);
assert.deepEqual(compiled.cues[0],{...clipAtContact(atStart,asset,24),label:'Contact',role:'contact'});
assert.deepEqual(compiled.cues[1],{id:'bed',file:asset.file,label:'Bed',role:'ambience',gain:.62,from:4,
  durationInFrames:10,fadeIn:undefined,fadeOut:3,loop:undefined});
assert.deepEqual(compiled.missingSounds,[{id:pending.id,label:pending.label,frame:17}]);
assert.throws(()=>compileSceneSound(sceneSettings,[pending,pending]),RangeError);
assert.throws(()=>compileSceneSound(sceneSettings,[{...pending,frame:20}]),RangeError);
assert.throws(()=>compileSceneSound(sceneSettings,[{...span,to:17}]),RangeError);
assert.throws(()=>compileSceneSound(sceneSettings,[{...span,fadeOut:10}]),RangeError);
assert.equal(compileSceneSound(sceneSettings,[{...span,to:20,loop:true}]).cues[0].durationInFrames,16);

const place = {kind:'bed',id:'place',label:'Фон места',recording:asset,gain:.62} as const;
assert.throws(()=>compileSceneSound(sceneSettings,[place]),RangeError);
const placeCue = compileSceneSound(sceneSettings,[{...place,loop:true},atStart]).cues[0];
assert.deepEqual([placeCue.role,placeCue.from,placeCue.durationInFrames,placeCue.fadeIn,placeCue.fadeOut],
  ['ambience',0,20,3,0]);
assert.equal(cueGain(placeCue,19),.62);
const deliberateFade = compileSceneSound(sceneSettings,[{...place,loop:true,fadeOut:4}]).cues[0];
assert.equal(cueGain(deliberateFade,19),0);
assert.equal(compileSceneSound({...sceneSettings,durationInFrames:1},[place]).cues[0].fadeIn,0);
assert.deepEqual(compileSceneSound(sceneSettings,[{...place,recording:null}]).missingSounds,
  [{id:'place',label:'Фон места',frame:0}]);

assert.equal(distanceGain(0,180),1);
assert.equal(distanceGain(180,180),.5);
assert.throws(()=>distanceGain(Infinity,180),RangeError);
assert.throws(()=>distanceGain(1,0),RangeError);
assert.deepEqual(distantExitCues.map(cue=>cue.attackFrame),[409,413,418,422,426]);
for (const cue of distantExitCues) {
  assert.equal(cue.gain,.5 / (1 + ((cue.station! - 1370) / 180) ** 2));
}
const trimmed = clipAtContact(event,asset,24);
const automated = {...trimmed,gainEnvelope:[{frame:0,gain:.2},{frame:2,gain:.8}],fadeOut:0,perspectiveGain:.5};
assert.equal(trimmed.attackOffset,0);
assert.equal(cueGain(automated,1),event.gain*.5*.5);
assert.equal(cueGain(automated,9),event.gain*.5*.8);
const shifted = {...automated,from:20};
const ducked = applyMixCurve(shifted,[{frame:20,gain:1},{frame:21,gain:.5},{frame:23,gain:1}]);
assert.equal(cueGain(ducked,1),cueGain(shifted,1)*.5);
assert.equal(cueGain(ducked,3),cueGain(shifted,3));
assert.equal(ducked.perspectiveGain,shifted.perspectiveGain);
assert.equal(ducked.attackOffset,shifted.attackOffset);
assert.equal(applyMixCurve(shifted,[{frame:4,gain:1},{frame:6,gain:0},{frame:9,gain:1}]),shifted);

assert.throws(()=>defineAudioProgram([{...automated,gainEnvelope:[{frame:5,gain:1},{frame:5,gain:.5}]}]),RangeError);
assert.throws(()=>defineAudioProgram([{...automated,gainEnvelope:[{frame:automated.durationInFrames,gain:1}]}]),RangeError);
assert.throws(()=>defineAudioProgram([{...automated,gainEnvelope:[{frame:0,gain:NaN}]}]),RangeError);
const reference = bookbinderAudio.reference!.cues;
assert.deepEqual(bookbinderAudio.cues.map(cue=>[cue.file,cue.from,cue.durationInFrames,cue.attackOffset]),
  reference.map(cue=>[cue.file,cue.from,cue.durationInFrames,cue.attackOffset]));
const [workshopAir, workshopPickup, workshopHandoff, workshopLanding] = bookbinderAudio.cues;
assert.deepEqual(bookbinderAudio.cues.slice(1).map(cue=>cue.from+cue.attackOffset!),[54,98,163]);
assert.ok(bookbinderAudio.cues.slice(1).every(cue=>cue.from>handoffFrames.rightContact));
assert.deepEqual([workshopPickup.from,workshopPickup.durationInFrames],[53,4]);
assert.ok(workshopPickup.gainEnvelope![0].gain < workshopPickup.gainEnvelope![1].gain);
assert.deepEqual([workshopHandoff.id,workshopHandoff.file,workshopHandoff.from,workshopHandoff.durationInFrames],
  ['atlas-left-support',workshopPickup.file,97,workshopPickup.durationInFrames]);
assert.deepEqual([workshopHandoff.attackOffset,workshopHandoff.fadeOut],[workshopPickup.attackOffset,workshopPickup.fadeOut]);
assert.ok(workshopHandoff.perspectiveGain! > .99);
assert.ok(workshopLanding.perspectiveGain! > .99);
assert.equal(workshopAir,reference[0]);
for (const recording of [mix.designed['atlas-pickup'],mix.designed['atlas-to-table']]) {
  assert.equal(createHash('sha256').update(readFileSync(recording.sourceFile)).digest('hex'),recording.sourceSha256);
}

const newFiles = new Map<string,{file:string;source?:string;seconds:number;attack:number;sha256:string}>([...Object.values(bank.recordings),...Object.values(mix.recorded),...Object.values(mix.designed)].map(r=>[r.file,r] as const));
for (const recording of newFiles.values()) {
  const file = readFileSync('public/'+recording.file);
  assert.equal(createHash('sha256').update(file).digest('hex'),recording.sha256);
  assert.ok(recording.attack >= 0 && recording.attack < recording.seconds);
}
const materials = ['wood','tile','concrete'];
assert.deepEqual(materials.map(material=>carrierContacts.filter(c=>c.event.action==='step'&&c.event.material===material).length),[4,5,3]);
assert.deepEqual(carrierAudio.cues.map(({label,role,...cue})=>cue),carrierMaterialCues);
assert.equal(carrierRoomAudio.reference?.cues,carrierAudio.cues);
assert.deepEqual(carrierRoomAudio.cues.slice(0,-1),carrierAudio.cues);
assert.equal(cueGain(carrierRoomAudio.cues.at(-1)!,239),.66);
for(const step of carrierFootfalls){
  const {feet,contact,activeCues}=carrierReviewAt(step.frame);
  assert.equal(contact?.id,step.id);
  assert.deepEqual(feet[step.side].sole,step.sole);
  assert.equal(feet[step.side].planted,true);
  assert.equal(feet[step.side].material,step.material);
  const cue=activeCues.find(cue=>cue.id===step.id)!;
  assert.equal(cue.from+(cue.attackOffset??0),step.frame);
  assert.equal(cue.file,carrierMaterialCues.find(item=>item.id===step.id)!.file);
}
for(const [frame,side,material] of [[121,1,'tile'],[165,0,'concrete']] as const){
  assert.equal(carrierReviewAt(frame-1).feet[side].planted,false);
  assert.equal(carrierReviewAt(frame).feet[side].material,material);
  assert.equal(carrierReviewAt(frame+1).feet[side].planted,true);
}
assert.equal(carrierReviewAt(156).feet[1].crossesSeam,true);
assert.equal(carrierReviewAt(156).feet[1].material,'tile');
for(const material of materials){
  const clips = carrierContacts.filter(c=>c.event.material===material&&c.event.action==='step');
  assert.ok(new Set(clips.map(c=>c.recording!.id)).size===Math.min(clips.length,4));
  assert.ok(clips.every(c=>newFiles.get(c.cue!.file)?.source===material && c.warning===null));
}
assert.deepEqual(carrierFoley.map(hit=>[hit.cue.id,hit.frame]), [
  ['cardboard-grip',79], ['cardboard-off-floor',86],
]);
assert.deepEqual(robotFoley.map(hit=>[hit.cue.id,hit.frame]), [
  ['jaw-closes-on-handle',56], ['can-takes-load',67], ['jaw-releases-handle',225],
]);
assert.ok(robotFoley.every(hit=>hit.cue.fadeOut===0));
assert.ok(robotFoley[0].cue.from+robotFoley[0].cue.durationInFrames<robotFoley[1].cue.from);
assert.ok(robotFoley[2].cue.from>robotSeat[0].event.frame);
assert.equal(chartSoundCues.length,1);
const lastWoodStep = carrierMaterialCues.find(cue=>cue.id==='step-0-1')!;
assert.equal(lastWoodStep.file,mix.designed['carrier-last-step-tail'].file);
assert.equal(lastWoodStep.fadeOut,0);
const [phrase] = chartSoundCues;
assert.equal(phrase.from,35);
const resolution = phrase.from+mix.designed['chart-rhythm-phrase'].resolutionOffsetFrames;
assert.equal(resolution,119);
assert.ok(infographicPose(resolution/24).totals>=.58);
assert.ok(infographicPose((resolution-1)/24).totals<.58);
assert.ok(phrase.from+phrase.durationInFrames<=136);
const embedded = deliverySoundCues.find(cue=>cue.id===phrase.id);
assert.deepEqual(embedded,{...phrase,from:morningSegments.infographic.from+phrase.from});
const bed = ambienceCue(mix.designed.air.file,864,24,.60);
assert.equal(cueGain(bed,0),0);
assert.equal(cueGain(bed,143),.60);
assert.equal(cueGain(bed,144),.60);
assert.equal(cueGain(bed,863),0);
const shortEffect = {id:'effect',file:'clip.wav',from:0,durationInFrames:10,gain:.5};
assert.equal(cueGain(shortEffect,0),.5);
assert.equal(cueGain(shortEffect,9),0);
assert.equal(doorUnlatch.frame,16);
assert.ok(doorSoundCues.every(c=>!c.file.includes('/hinge-')));
assert.deepEqual(doorSoundCues.filter(c=>c.id.endsWith('-swing')).map(c=>c.durationInFrames),[10,6]);
assert.deepEqual(courierBagContacts.map(hit=>[hit.id,hit.frame]), [
  ['bag-lip-flex',217], ['bag-weight-settles',252],
]);
for (const hit of courierBagContacts) {
  const embedded = deliverySoundCues.find(cue=>cue.id==='courier-'+hit.id)!;
  assert.equal(embedded.from,morningSegments.courier.from+hit.from);
  assert.equal(embedded.file,hit.asset);
  assert.equal(embedded.fadeOut,0);
  assert.ok(Math.abs((hit.from-hit.frame)/24+hit.technicalActivityAnchorSeconds)<=1/24);
}
assert.ok(!deliverySoundCues.some(c=>c.id.includes('paper')&&c.from+c.durationInFrames>289));
assert.ok(deliverySoundCues.some(c=>c.id==='courier-paper-turn'));
for(const [fps,hits] of [[24,carrierFoley],[30,robotFoley],[24,[doorUnlatch]]] as const) {
  for(const {cue,frame,attack} of hits) assert.ok(Math.abs((cue.from-frame)/fps+attack)<=1/fps);
}
assert.deepEqual(robotWaterWindows.map(w=>[w.firstRelease,w.lastRelease,w.firstSoil,w.lastSoil]),
  [[106,140,121,155],[161,193,175,207]]);
for(const [i,w] of robotWaterWindows.entries()){
  const source = robotSoundCues.find(c=>c.id==='flow-'+i)!;
  const soil = robotSoundCues.find(c=>c.id==='soil-'+i)!;
  assert.equal(source.from,w.firstRelease);
  assert.equal(source.from+source.durationInFrames,w.lastRelease);
  assert.equal(soil.from,w.firstSoil);
  assert.ok(soil.from+soil.durationInFrames>w.lastSoil);
  assert.equal(cueGain(soil,soil.durationInFrames-1),0);
}
assert.equal(robotSeat[0].event.frame,213);
assert.equal(doorSeat[0].event.frame,129);
assert.ok(workshopDoorPose(128/24).angle>0);
assert.equal(workshopDoorPose(129/24).angle,0);

assert.equal(robotSoundCues.length,9);
assert.equal(riverAudio.cues.length,11);
assert.equal(riverAudio.missingSounds,undefined);
assert.deepEqual(riverFootfalls.map(({frame})=>frame),[13,21,29,38,46,54,63]);
const riverSteps = riverAudio.cues.filter(cue=>cue.id.startsWith('river-step-'));
for (const [{frame,foot}, cue] of riverFootfalls.map((step,i)=>[step,riverSteps[i]] as const)) {
  assert.equal(riverSamplingPose((frame-1)/24).person.stance.feet[foot].planted,false);
  assert.equal(riverSamplingPose(frame/24).person.stance.feet[foot].planted,true);
  assert.equal(cue.from+(cue.attackOffset ?? 0),frame);
}
assert.equal(new Set(riverSteps.map(cue=>cue.file)).size,4);
assert.ok(riverSteps.every((cue,i)=>i===0||cue.file!==riverSteps[i-1].file));
assert.notDeepEqual(riverSamplingPose((riverBeats.contact-1)/24).cylinder,riverSeat);
assert.deepEqual(riverSamplingPose(riverBeats.contact/24).cylinder,riverSeat);
assert.equal(riverSamplingPose((riverBeats.signal-1)/24).accepted,false);
assert.equal(riverSamplingPose(riverBeats.signal/24).accepted,true);
assert.deepEqual(riverAudio.cues.slice(-2).map(cue=>cue.from),[riverBeats.contact,riverBeats.signal]);
assert.deepEqual(riverAudio.cues.filter(cue=>cue.from+cue.durationInFrames>riverBeats.wait).map(cue=>cue.id),
  ['river-background','river-shore-bed']);
const riverBed = riverAudio.cues.find(cue=>cue.id==='river-shore-bed')!;
assert.deepEqual([riverBed.role,riverBed.from,riverBed.durationInFrames],['ambience',0,144]);
assert.equal(cueGain(riverBed,143),riverBed.gain);

assert.equal(craneAudio.missingSounds,undefined);
const craneReference = craneAudio.reference!.cues;
assert.deepEqual(craneAudio.cues.map(({gainEnvelope,perspectiveGain,...cue})=>cue),
  craneReference.map(({gainEnvelope,perspectiveGain,...cue})=>cue));
assert.equal(craneAudio.cues[0],craneReference[0]);
const craneTravel = craneAudio.cues.find(cue=>cue.id==='loaded-travel')!;
const craneTravelFlat = craneReference.find(cue=>cue.id==='loaded-travel')!;
const [nearKey, farKey] = [8,73];
const travelGainAt = (frame:number) => craneTravel.gainEnvelope![frame].gain/craneTravelFlat.gainEnvelope![frame].gain;
assert.ok(travelGainAt(nearKey) > .98 && travelGainAt(farKey) < .72);
assert.equal(craneAudio.cues.find(cue=>cue.id==='hook-engage')!.perspectiveGain,1);
assert.ok(craneAudio.cues.find(cue=>cue.id==='pallet-set-down')!.perspectiveGain! < .74);
assert.equal(craneAudio.cues.length,10);
const craneMotion = craneAudio.cues.filter(cue=>cue.role==='motion');
assert.deepEqual(craneMotion.map(cue=>[cue.from,cue.from+cue.durationInFrames]),
  [[11,39],[44,73],[76,157],[166,198],[211,246],[223,246]]);
for (const cue of craneMotion) {
  const end = cue.durationInFrames - 1;
  assert.equal(cueGain(cue,0),0);
  assert.ok(cueGain(cue,Math.floor(end/2)) > cue.gain*.6);
  assert.equal(cueGain(cue,end),0);
  assert.equal(cue.gainEnvelope!.length,cue.durationInFrames);
}
assert.deepEqual(craneAudio.cues.filter(cue=>cue.role==='contact').map(cue=>cue.from+cue.attackOffset!),[39,198,212]);
assert.equal(cranePose((craneBeats.planted-1)/24).support,'hook');
assert.equal(cranePose(craneBeats.planted/24).support,'destination');
assert.equal(cranePose(craneBeats.release/24).attached,true);
assert.equal(cranePose((craneBeats.release+1)/24).attached,false);
for(const frame of [4,74,163,206,251,263]) {
  assert.deepEqual(craneAudio.cues.filter(cue=>cue.from<=frame&&frame<cue.from+cue.durationInFrames)
    .map(cue=>cue.id),['crane-yard']);
}
assert.equal(cueGain(craneAudio.cues[0],263),.81);

assert.equal(windowGustAudio.missingSounds,undefined);
const [windowRoom,naturalWindowWind] = windowGustAudio.cues;
const [comparisonRoom,windowWind,windowLeaves] = windowGustAudio.reference!.cues;
assert.deepEqual(windowRoom,comparisonRoom);
assert.deepEqual(windowGustAudio.cues.map(cue=>cue.role),['ambience','motion']);
assert.equal(naturalWindowWind.gainEnvelope,undefined);
assert.deepEqual([naturalWindowWind.from,naturalWindowWind.durationInFrames],[0,120]);
assert.equal(cueGain(naturalWindowWind,83),.72);
assert.equal(cueGain(naturalWindowWind,119),.72);
assert.equal(windowRoom.durationInFrames,120);
assert.equal(cueGain(windowRoom,119),.57);
assert.equal(windowGustPose(53/24).attached,true);
assert.equal(windowGustPose(releaseTime).attached,false);
for(const frame of [24,54,57,66,83,104,119]) {
  const local = frame-windowWind.from;
  assert.equal(cueGain(windowWind,local),windowWind.gain*windowGustPose(frame/24).force);
}
assert.equal(cueGain(windowWind,83-windowWind.from),0);
assert.equal(cueGain(windowLeaves,83-windowLeaves.from),0);
assert.ok(cueGain(windowWind,11-windowWind.from)>0);
assert.equal(cueGain(windowLeaves,11-windowLeaves.from),0);
assert.ok(cueGain(windowLeaves,12-windowLeaves.from)>0);

const groups: readonly [name:string,fps:number,frames:number,cues:readonly AudioCue[]][] = [
  ['carrier',24,240,carrierMaterialCues], ['carrier-room',24,240,carrierRoomAudio.cues], ['robot',30,300,robotSoundCues],
  ['river',24,144,riverAudio.cues], ['window',24,120,windowGustAudio.cues], ['crane',24,264,craneAudio.cues], ['door',24,144,doorSoundCues], ['delivery',24,864,deliverySoundCues], ['chart',24,288,chartSoundCues],
];
for (const [name,fps,frames,cues] of groups) {
  const ambience = cues.filter(cue=>cue.loop);
  if(name==='chart'||name==='carrier'||name==='river'||name==='crane'||name==='window') {
    assert.equal(ambience.length,0);
  } else {
    assert.equal(ambience.length,1);
    assert.equal(ambience[0].from,0);
    assert.equal(ambience[0].durationInFrames,frames);
  }
  let peak = 0;
  for(let f=0;f<frames;f++)peak=Math.max(peak,cues.filter(c=>f>=c.from&&f<c.from+c.durationInFrames).length);
  assert.ok(peak*2<=8,name+' must fit the Player audio pool, allowing overlap during seeks');
  for(const cue of cues){
    const recording = newFiles.get(cue.file);
    if(recording && !cue.loop) assert.ok(cue.durationInFrames/fps <= recording.seconds+1/fps);
    assert.ok(cue.from>=0&&cue.from+cue.durationInFrames<=frames);
    assert.ok(cueGain(cue,0)>=0 && cueGain(cue,0)<=1);
    readFileSync('public/'+cue.file);
  }
  console.log('PASS sound stage',name,cues.length,'cues, peak simultaneous',peak);
}
