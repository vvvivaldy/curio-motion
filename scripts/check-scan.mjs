import test from 'node:test';
import assert from 'node:assert/strict';
import {createLumaInspector,scanOptions} from './lib/scan-film.mjs';

function scan(values,opts) {
  const inspector=createLumaInspector(24000/1001,scanOptions(opts));
  const bytes=new Uint8Array(320*180);
  for(const value of values)inspector.push(bytes.fill(value));
  return inspector.finish();
}
test('cut boundaries reset context, excluded intervals are half open',()=>{
  const report=scan([5,230,5,100,5,120],{cuts:'1,5',exclude:'2:4'});
  assert.equal(report.frames,6);
  assert.equal(report.excludedPairs,4);
  assert.equal(report.checkedPairs,1);
  assert.deepEqual(report.inspect.map(x=>x.frame),[4]);
  assert.equal(report.inspect[0].seconds,.1668);
});
test('classify a flash and sustained fades separately from a one-way jump',()=>{
  const r=scan([10,210,10,10,20,30,40,40,80,80,70,60,50]);
  assert.deepEqual(r.flashes.map(x=>x.frame),[1,2]);
  assert.deepEqual(r.inspect.map(x=>x.frame),[8]);
  assert.deepEqual(r.fades.map(x=>x.frame),[4,5,6,10,11,12]);
});
test('local patch, last pair, constant and single-frame films',()=>{
  const scanPatch=createLumaInspector(24);
  const a=new Uint8Array(320*180);
  scanPatch.push(a);a[15]=255;scanPatch.push(a);
  assert.equal(scanPatch.finish().inspect[0].reason,'local-change');
  assert.deepEqual(scan([8,8,8]).inspect,[]);
  assert.equal(scan([1]).checkedPairs,0);
  assert.equal(scan([8,5,5,12],{top:'1'}).inspect[0].frame,3);
});
test('bad parameters and incomplete frames fail',()=>{
  for(const opts of [{cuts:'0'},{cuts:'1,1'},{cuts:'1,'},{exclude:'9:2'},{exclude:'1:3:4'},{top:'0'},{top:'101'}])
    assert.throws(()=>scanOptions(opts),RangeError);
  assert.throws(()=>scan([1,2],{cuts:'2'}),RangeError);
  assert.throws(()=>createLumaInspector(0),RangeError);
  assert.throws(()=>createLumaInspector(25).push(Buffer.alloc(1)),RangeError);
  assert.throws(()=>scan([]),/No decoded/);
});
test('moving texture during a global fade and an independent patch of light',()=>{
  const moving=createLumaInspector(24),local=createLumaInspector(24);
  const bytes=new Uint8Array(320*180);
  for(let n=0;n<4;n++){
    for(let i=0;i<bytes.length;i++)bytes[i]=30+12*n+((n+i)%2)*18;
    moving.push(bytes);
    bytes.fill(10);bytes.fill(10+40*n,0,320*20);
    local.push(bytes);
  }
  const global=moving.finish(),lamp=local.finish();
  assert.equal(global.fades.length,3);
  assert.equal(global.inspect.length,0);
  assert.equal(lamp.inspect.length,3);
  assert.equal(lamp.fades.length,0);
});
