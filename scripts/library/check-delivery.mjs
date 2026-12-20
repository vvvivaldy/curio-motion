import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildLibrary} from './build.mjs';
import {filename,output,pack,verify} from './archive.mjs';

const build=buildLibrary();
const bytes=readFileSync(join(output,filename(build.pkg)));
const {sha256}=verify(bytes,build);
assert(bytes.equals(pack(build)),'Two packs in this environment must match');
assert.throws(()=>verify(bytes,build,'0'.repeat(64)),/checksum mismatch/);
assert.throws(()=>verify(bytes.subarray(0,77),build));
const tampered=(name,data)=>{
  const files=new Map(build.files);
  if(data===null)files.delete(name);
  else files.set(name,Buffer.from(data));
  return pack({...build,files});
};
for(const path of ['lib/examples/scene.js','lib/fixtures/test.js','private/input.mp4','lib/core/time.d.ts']){
  assert.throws(()=>verify(tampered(path,path.endsWith('.d.ts')?null:'unlisted'),build),/inventory/);
}
assert.throws(()=>verify(tampered('lib/math.js','export const broken=true;'),build),/differs/);
assert.throws(()=>verify(tampered('package.json',JSON.stringify({...build.pkg,dependencies:{three:'0.0.0'}})),build),/differs/);
const injected=new Map(build.files);
injected.set('README.md',Buffer.from('gh'+'p_'+'x'.repeat(40)));
assert.throws(()=>verify(tampered('README.md',injected.get('README.md')),{...build,files:injected}),/Known credential pattern/);
console.log('PASS repeated local pack, 9 negative checks, sha256 '+sha256);
