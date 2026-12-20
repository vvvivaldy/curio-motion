import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import ts from 'typescript';
import {assertNoCredentials} from '../lib/package-secrets.mjs';
import {checkImports,layers,stem} from './imports.mjs';

const targets=path=>({types:'./lib/'+path+'.d.ts',import:'./lib/'+path+'.js'});

function manifest(){
  const {name,version,engines,license,dependencies,private:local}=JSON.parse(readFileSync('package.json'));
  if(!local||name!=='curio-motion')throw Error('Expected the private Curio Motion checkout');
  const peers=['pixi.js','react','react-dom','remotion'];
  const exports={'.':targets('math')};
  for(const layer of Object.keys(layers))exports['./'+layer]=targets(layer);
  for(const id of ['time','trajectory','contacts','spatial'])exports['./'+id]=targets('core/'+id);
  for(const file of ['core/time.ts','core/spatial.ts','core/contacts.ts','core/stage.ts','remotion/create-scene.tsx']){
    for(const alias of [stem(file),file,stem(file)+'.js'])exports['./src/'+alias]=targets(stem(file));
  }
  return {name,version,private:true,type:'module',license,engines,types:exports['.'].types,exports,
    peerDependencies:Object.fromEntries(peers.map(name=>[name,dependencies[name]])),
    peerDependenciesMeta:Object.fromEntries(peers.map(name=>[name,{optional:true}]))};
}

/** Build in memory. No recursive copying and no dependency on the exhibition or its media. */
export function buildLibrary(){
  const sources=Object.values(layers).flat();
  const allowed=new Set(sources.flatMap(f=>[stem(f)+'.js',stem(f)+'.d.ts']));
  if(allowed.size!==sources.length*2)throw Error('Duplicate module in delivery layers');
  const rootDir=resolve('src'),outDir=resolve('qa/library/lib');
  const program=ts.createProgram(sources.map(f=>join(rootDir,f)),{
    rootDir,outDir,declaration:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
    moduleResolution:ts.ModuleResolutionKind.Bundler,jsx:ts.JsxEmit.ReactJSX,
    strict:true,types:[],skipLibCheck:true,newLine:ts.NewLineKind.LineFeed,
  });
  const files=new Map();
  const diagnostics=ts.getPreEmitDiagnostics(program);
  const result=program.emit(undefined,(path,code)=>{
    const file=relative(outDir,path).replaceAll('\\','/');
    if(!allowed.delete(file))throw Error('Unexpected emitted module '+file);
    files.set('lib/'+file,Buffer.from(checkImports(file,code)));
  });
  diagnostics.push(...result.diagnostics);
  if(diagnostics.length)throw Error(ts.formatDiagnostics(diagnostics,{
    getCanonicalFileName:x=>x,getCurrentDirectory:process.cwd,getNewLine:()=>'\n',
  }));
  if(result.emitSkipped||allowed.size)throw Error('Missing emitted modules '+[...allowed].join(', '));

  for(const [layer,members] of Object.entries(layers)){
    const prefix=layer.includes('/')?'../':'./';
    const index=members.map(file=>`export * from '${prefix}${stem(file)}.js';\n`).join('');
    for(const ext of ['.js','.d.ts'])files.set('lib/'+layer+ext,Buffer.from(index));
  }
  const pkg=manifest();
  files.set('LICENSE',readFileSync('LICENSE'));
  files.set('README.md',readFileSync('scripts/library/README.md'));
  files.set('package.json',Buffer.from(JSON.stringify(pkg,null,2)+'\n'));
  for(const entry of Object.values(pkg.exports))for(const path of Object.values(entry)){
    if(!files.has(path.slice(2)))throw Error('Missing export '+path);
  }
  assertNoCredentials(files);
  return {pkg,files};
}

export function writeLibrary(dir,files){
  for(const [name,bytes] of files){
    const path=join(dir,name);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,bytes,{flag:'wx'});
  }
}
