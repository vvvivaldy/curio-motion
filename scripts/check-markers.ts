import assert from 'node:assert/strict';
import {markerSpan,resolveMarkers,contactFrames,type SceneMarker} from '../src/core/events';
import {evaluateFramePose} from '../src/core/time';
import {pageChecks,pageMarkers,pageMotion} from '../src/examples/last-page/motion';
import {pageMix} from '../src/examples/last-page/sound';

const scene={durationInFrames:80,fps:24000/1001};
const cueSheet=(delay:number)=>resolveMarkers(scene,[
 {id:'rustle',role:'sound',at:{ref:'ticket.enter',offset:-1}},
 {id:'ticket.enter',role:'motion',at:21+delay},
 {id:'check',role:'check',at:{ref:'rustle',offset:1}},
 {id:'push',role:'camera',at:{ref:'ticket.enter',offset:-6}},
 {id:'line',role:'caption',at:{ref:'ticket.enter',offset:8}},
 {id:'end',role:'camera',at:79},
]);
const original=cueSheet(0),later=cueSheet(4);
for(const name of ['ticket.enter','rustle','check','push','line'] as const)
 assert.equal(later.frames[name],original.frames[name]+4);
assert.equal(later.frames.end,original.frames.end);
assert.equal(later.events[2].time,25/scene.fps);
assert.deepEqual(later.events.map(e=>e.id),['push','rustle','ticket.enter','check','line','end']);
assert.deepEqual(JSON.parse(JSON.stringify(later)),later);
assert.deepEqual(contactFrames(scene,later.frames.check),[24,25,26]);
const span=markerSpan(scene,later.frames.line,later.frames.end);
const draw=(frame:number)=>evaluateFramePose(scene,({frame:n})=>({
  label:n>=span.from&&n<span.to, contact:n===later.frames.check, zoom:n>=later.frames.push
}),frame).pose;
const forward=Array.from({length:80},(_,n)=>draw(n));
for(const n of [79,0,25,24,33,78,34,10,33,25])assert.deepEqual(draw(n),forward[n]);
assert(!draw(32).label&&draw(33).label&&draw(78).label&&!draw(79).label);
assert.equal(markerSpan(scene,79).durationInFrames,1);
for(const [from,to] of [[0,0],[0,81],[10,9],[-1,1],[1,2.5]])assert.throws(()=>markerSpan(scene,from,to));
const m=(id:string,at:SceneMarker['at']):SceneMarker=>({id,at,role:'motion'});
for(const bad of [
 [m('',0)],[m('a',1),m('a',2)],[m('a',{ref:'b'})],
 [m('a',{ref:'a'})],[m('a',{ref:'b'}),m('b',{ref:'a'})],
 [m('a',-1)],[m('a',80)],[m('a',.3)],
 [m('a',{ref:'b',offset:1}),m('b',79)],[m('a',{ref:'b',offset:.5}),m('b',1)],
])assert.throws(()=>resolveMarkers(scene,bad),RangeError);
assert.throws(()=>resolveMarkers({...scene,fps:0},[]),RangeError);
assert.equal(resolveMarkers(scene,[m('9',0),m('1',20)]).frames['9'],0);
const d=pageMarkers(4);
assert.equal(d.frames.pass,pageMarkers().frames.pass+4);
for(const name of ['glow','insert','eyes','land','rest'] as const)
 assert.equal(d.frames[name],pageMarkers().frames[name]);
assert(pageChecks(4).includes(d.frames.contact));
assert(pageMix(4).cues.some(e=>e.id==='pass'));
const pose=pageMotion(4);
for(const [n,shot] of [[93,'room'],[94,'crack'],[131,'crack'],[132,'eyes'],[166,'room'],[292,'visitor'],[337,'room']] as const)
 assert.equal(pose(n/24).shot,shot);
console.log('PASS marker links, four-frame delay, independent edit and finale, seeks, fractional rate, mixer JSON, invalid sheets');
