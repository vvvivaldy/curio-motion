import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cameraAt,screenPoint} from './mixed/camera';
import {ticketPose} from '../src/examples/port-ticket/motion';
import {portTicketSettings as settings} from '../src/examples/port-ticket/settings';

assert.deepEqual([settings.fps,settings.durationInFrames,settings.width,settings.height],[24,96,1280,720]);
const pass=Array.from({length:96},(_,f)=>ticketPose(f/24));
assert.ok(pass.slice(0,8).every(p=>p.back));
assert.ok(pass.slice(9).every(p=>!p.back));
assert.ok(pass[8].width*740>2 && pass[8].width*740<4);
assert.ok(pass.every(p=>p.width>0 && p.height>0 && Number.isFinite(p.roll)));
for (let frame=27;frame<=78;frame++)assert.deepEqual(pass[frame],pass[27]);
assert.ok(pass[0].y>pass[27].y && pass[95].x>1280);
for(const f of [56,0,95,10,56])assert.deepEqual(pass[f],ticketPose(f/24));

for(const move of ['A','B'] as const){
  for(let frame=0;frame<96;frame++){
    const lens=cameraAt(frame,move);
    assert.deepEqual(screenPoint(lens,[0,lens.aim,0]),[640,360]);
    const [x,y]=screenPoint(lens,[0,0,0]);
    assert.ok(Math.abs(x-640)<1e-9 && y>530 && y<620);
    const [a,b,c]=lens.eye;
    assert.throws(()=>screenPoint(lens,[2*a,2*b,2*c]),/behind/);
  }
}
assert.notDeepEqual(cameraAt(56,'A'),cameraAt(56,'B'));
for(const f of [-1,.5,96,NaN])assert.throws(()=>cameraAt(f,'A'),/Invalid/);
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
assert.ok(!Object.keys(lock.packages).some(p=>p.endsWith('/three')),'Geometry must stay outside the base install');
console.log('PASS port ticket back, edge and 52-frame reading hold, projected contact and optional geometry');
