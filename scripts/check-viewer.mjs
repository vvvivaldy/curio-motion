import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {localOnlyInputs} from './lib/distribution.mjs';
import {readFileSync,statSync} from 'node:fs';
import {examples} from '../src/examples/metadata.ts';
import {exercises} from '../src/examples/exercises.ts';
import {sourceIndex} from './lib/viewer-sources.mjs';

test('Viewer indexes registered, editable modules, including variants and sound',()=>{
 const index=sourceIndex();
 assert.deepEqual(Object.keys(index).sort(),Object.keys(examples).sort());
 for(const [key,paths] of Object.entries(index)){
  assert(paths.length||examples[key].film,key+' has no source or film');
  for(const path of paths)assert.match(path,/^(?:[\w-]+\/)*[\w-]+\.tsx?$/);
 }
 assert(index['carrier-tall'].includes('ivory-carrier/variants.ts'));
 assert(index['case-transfer-sound'].includes('case-transfer/sound.tsx'));
 assert(index['cat-picture-story-v3'].includes('cat-picture-story/run-v3.ts'));
 assert(index['bookbinder-workshop-sound'].includes('bookbinder/workshop-sound.tsx'));
 for(const [key,{file,match,frame}] of Object.entries(exercises)){
  assert(index[key]?.includes(file),key+' → '+file);
  assert(readFileSync('src/examples/'+file,'utf8').includes(match),key+' → '+match);
  assert(frame>=0&&frame<examples[key].settings.durationInFrames);
 }
});

test('Viewer media resolves within the distributed files and study sheets match their movies',async()=>{
 const privateInputs=await localOnlyInputs();
 const stock=JSON.parse(readFileSync('assets/sfx/foley/stock.json','utf8'));
 const pins=new Map(stock.files.map(r=>[r.file,r.sha256]));
 for(const [key,scene] of Object.entries(examples)){
  for(const path of [scene.film,scene.reference].filter(Boolean)){
   assert(!privateInputs.has(path),key+' shows a local-only input');
   assert(statSync(path).isFile(),key+' → '+path);
  }
  if(!scene.film?.startsWith('docs/assets/v2-3/'))continue;
  const sheet=JSON.parse(readFileSync(scene.film+'.foley.json','utf8'));
  assert.equal(sheet.outputSha256,createHash('sha256').update(readFileSync(scene.film)).digest('hex'),key);
  assert.equal(sheet.fps,scene.settings.fps);
  assert.deepEqual(sheet.rangeInclusive,[0,scene.settings.durationInFrames-1]);
  assert(sheet.rows.length>0);
  for(const r of sheet.rows){
   assert(r.source?.license && r.source?.page && r.sha256,key+' → '+r.cue);
   assert.equal(r.sha256,pins.get(r.file),r.file);
  }
 }
});
