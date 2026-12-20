import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {digest,inventory,inventoryHash} from '../lib/package-files.mjs';
import {assertNoCredentials} from '../lib/package-secrets.mjs';
import {buildLibrary,writeLibrary} from './build.mjs';

export const filename=pkg=>pkg.name+'-'+pkg.version+'.tgz';
export const output=resolve('outputs/library');

export function pack({pkg,files}){
  const dir=mkdtempSync(join(tmpdir(),'curio-npm-'));
  try {
    const cwd=join(dir,'package');
    writeLibrary(cwd,files);
    const args=['pack','--json','--offline','--ignore-scripts','--pack-destination',dir];
    const npm=process.env.npm_execpath;
    const [info]=JSON.parse(execFileSync(npm?process.execPath:'npm',npm?[npm,...args]:args,{cwd,encoding:'utf8'}));
    assert.equal(info.filename,filename(pkg));
    assert.deepEqual(info.files.map(f=>f.path).sort(),[...files.keys()].sort());
    const bytes=readFileSync(join(dir,info.filename));
    assert.equal(info.integrity,'sha512-'+createHash('sha512').update(bytes).digest('base64'));
    return bytes;
  } finally {rmSync(dir,{recursive:true,force:true});}
}

export function verify(bytes,{pkg,files},sha256){
  const hash=digest(bytes);
  if(sha256!==undefined)assert.equal(hash,sha256,'Archive checksum mismatch');
  // Read through stdin and stdout only. Reject extra paths, links and duplicate entries.
  const raw=gunzipSync(bytes,{maxOutputLength:8*1024*1024});
  const tar=(...args)=>execFileSync('tar',args,{input:raw,maxBuffer:8*1024*1024});
  const list=flags=>tar(flags,'-').toString().trimEnd().split(/\r?\n/);
  const names=list('-tf');
  assert.deepEqual(names.sort(),[...files.keys()].map(name=>'package/'+name).sort(),'Unexpected package inventory');
  const entries=list('-tvf');
  assert(entries.length===files.size && entries.every(line=>line.startsWith('-')),'Expected regular files only');
  const actual=new Map();
  for(const path of names){
    const name=path.slice('package/'.length);
    assert(/^(?:lib\/[a-z0-9/-]+(?:\.js|\.d\.ts)|LICENSE|README\.md|package\.json)$/.test(name),'Disallowed file '+name);
    const data=tar('-xOf','-',path);
    assert(files.get(name).equals(data),'File differs from current build: '+name);
    actual.set(name,data);
  }
  const metadata=JSON.parse(actual.get('package.json'));
  assert.deepEqual(metadata,pkg);
  assert.equal(metadata.private,true);
  assert(!metadata.dependencies&&!metadata.devDependencies&&!metadata.optionalDependencies&&!metadata.scripts);
  const declarations=names.filter(f=>f.endsWith('.d.ts')).length;
  assert.equal(declarations,names.filter(f=>f.endsWith('.js')).length);
  const scan=assertNoCredentials(actual);
  return {name:pkg.name,version:pkg.version,sha256:hash,bytes:bytes.length,
    unpacked:[...actual.values()].reduce((n,b)=>n+b.length,0),declarations,entries:actual.size,
    peers:pkg.peerDependencies,exports:pkg.exports,scan,inventorySha256:inventoryHash(actual),files:inventory(actual)};
}

// Never replace a previously handed-off artifact with different bytes at the same name.
export function save(bytes,receipt){
  mkdirSync(output,{recursive:true});
  const name=filename(receipt);
  const products=new Map([[name,bytes],[name+'.sha256',Buffer.from(receipt.sha256+'  '+name+'\n')],
    [name+'.json',Buffer.from(JSON.stringify(receipt,null,2)+'\n')]]);
  for(const [path,data] of products)if(existsSync(join(output,path))){
    assert(data.equals(readFileSync(join(output,path))),path+' already exists and differs. Keep it and move it before repacking.');
  }
  for(const [path,data] of products)if(!existsSync(join(output,path)))writeFileSync(join(output,path),data,{flag:'wx'});
}
