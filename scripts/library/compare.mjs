import assert from 'node:assert/strict';
import {lstatSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildLibrary} from './build.mjs';
import {filename} from './archive.mjs';
import {digest} from '../lib/package-files.mjs';

const [dir,id,port,referenceMovie]=process.argv.slice(2);
const legacy=id==='Legacy';
if(!dir||!/^[A-Za-z][\w-]*$/.test(id??'')||!port||!legacy&&!referenceMovie){
  throw Error('Use node scripts/library/compare.mjs BROWSER_DIR ID SOURCE_PORT_JSON [SOURCE_MOVIE]');
}
const json=path=>JSON.parse(readFileSync(path));
const {pkg,files}=buildLibrary();
const destination=join(dir,'node_modules/curio-motion');
assert(!lstatSync(destination).isSymbolicLink());
for(const [file,data] of files)assert(data.equals(readFileSync(join(destination,file))),file);
const item=json(join(dir,'package-lock.json')).packages['node_modules/curio-motion'];
const bytes=readFileSync(join(dir,filename(pkg)));
assert.equal(item.integrity,'sha512-'+createHash('sha512').update(bytes).digest('base64'));
assert.equal(item.resolved,'file:'+filename(pkg));
const result=json(join(dir,'qa',id,'result.json'));
assert.equal(result.id,id);
assert.deepEqual(result.errors,[]);
assert.deepEqual(result.remote,[]);
const ref=json(port);
const source=legacy?ref:ref.examples.find(example=>example.example===id.replace(/[A-Z]/g,'-$&').slice(1).toLowerCase());
assert(source?.records.length,'Expected matching source port evidence');
const installed=new Map(result.records.map(({frame,sha256})=>[frame,sha256]));
assert.equal(installed.size,result.frames);
for(const {frame,sha256} of source.records)assert.equal(installed.get(frame),sha256,'Mismatch at '+frame);
const report={id,packageSha256:digest(bytes),version:pkg.version,installedFiles:files.size,
  frames:result.frames,playerEvents:result.played.length,playerLast:Math.max(...result.played),
  compared:source.records.length,unique:new Set(source.records.map(r=>r.frame)).size};
if(legacy){
  for(const file of ['public-api.html','public-api-scene.ts','public-api-probe.tsx']){
    const name=join('scripts/fixtures',file);
    assert(readFileSync(name).equals(readFileSync(join(dir,name))),file+' changed');
  }
  assert.deepEqual(result.lifecycle,source.lifecycle);
  report.legacyFixtureUnchanged=true;
}else{
  assert.equal(report.unique,result.frames,'Use PORT_ALL_FRAMES=1 to collect every source frame');
  const movie=join(dir,'outputs',id+'.mp4');
  const receipt=json(movie+'.json');
  assert.equal(receipt.durationInFrames,result.frames);
  report.movieSha256=digest(readFileSync(movie));
  assert.equal(report.movieSha256,receipt.sha256);
  assert.equal(report.movieSha256,digest(readFileSync(referenceMovie)),'Different source and package MP4 bytes');
}
console.log(JSON.stringify(report,null,2));
