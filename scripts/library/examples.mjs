import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {buildLibrary} from './build.mjs';
import {filename,output,verify} from './archive.mjs';

const [target,...extra]=process.argv.slice(2);
if(!target||extra.length)throw Error('Usage: node scripts/library/examples.mjs NEW_DIRECTORY');
const dir=resolve(target),build=buildLibrary(),archive=filename(build.pkg);
const bytes=readFileSync(join(output,archive));
const receipt=verify(bytes,build);
const pkg=JSON.parse(readFileSync('package.json'));
const select=(from,names)=>Object.fromEntries(names.map(key=>[key,from[key]]));
const dep={'curio-motion':'file:./'+archive};

const applications={
  math:{scripts:{test:'node trajectory.mjs'},dependencies:dep},
  browser:{
    scripts:{
      dev:'vite --host 127.0.0.1',
      check:'tsc -p tsconfig.library.json && tsc --noEmit && vite build',
      'check:port':'node play.mjs',
      'check:legacy':'node play.mjs --legacy',
      render:'node render.mjs',
    },
    dependencies:{...dep,...select(pkg.dependencies,['pixi.js','react','react-dom','remotion','@remotion/player'])},
    devDependencies:select(pkg.devDependencies,['typescript','vite','puppeteer-core','@types/node','@types/react',
      '@types/react-dom','@remotion/renderer','@remotion/bundler']),
    overrides:pkg.overrides,
  },
};
const put=(path,bytes)=>{
  mkdirSync(dirname(join(dir,path)),{recursive:true});
  writeFileSync(join(dir,path),bytes,{flag:'wx'});
};
const copy=(src,dst)=>put(dst,readFileSync(src));
const json=obj=>JSON.stringify(obj,null,2)+'\n';
mkdirSync(dir);
for(const [id,recipe] of Object.entries(applications)){
  put(id+'/package.json',json({name:'curio-'+id+'-consumer',version:'1.0.0',private:true,type:'module',engines:pkg.engines,...recipe}));
  put(id+'/'+archive,bytes);
  put(id+'/'+archive+'.sha256',receipt.sha256+'  '+archive+'\n');
  copy('LICENSE',id+'/LICENSE');
}
copy('scripts/library/trajectory.mjs','math/trajectory.mjs');
for(const file of ['index.html','render.mjs','play.mjs','tsconfig.json','tsconfig.library.json','vite.config.mjs','src/Root.tsx','src/main.tsx','src/films.ts']){
  copy('scripts/library/browser/'+file,'browser/'+file);
}
copy('scripts/tools.mjs','browser/tools.mjs');
// Preserve the old consumer byte for byte. These five local shims are the entire adaptation.
for(const file of ['public-api-scene.ts','public-api-probe.tsx','public-api.html']){
  copy('scripts/fixtures/'+file,'browser/scripts/fixtures/'+file);
}
for(const name of ['core/time','core/contacts','core/spatial','core/stage','remotion/create-scene']){
  put('browser/src/'+name+'.ts',"export * from 'curio-motion/src/"+name+"';\n");
}
const paths={
  'core/stage':'pixi','core/time':'time','core/trajectory':'trajectory',
  'audio/scene-sound':'audio','audio/track':'audio/remotion','remotion/create-scene':'remotion',
};
function migrate(file){
  const text=readFileSync('src/examples/'+file,'utf8');
  const updated=text.replace(/from '(\.\.\/\.\.\/)(core|audio|remotion)\/([^']+)'/g,(_,prefix,group,name)=>{
    const entry=paths[group+'/'+name];
    if(!entry)throw Error('Unmapped path '+group+'/'+name);
    return "from 'curio-motion/"+entry+"'";
  });
  put('browser/src/examples/'+file,updated);
}
migrate('paint.ts');
for(const name of ['chart','dial','motion','scene','settings'])migrate('north-star/'+name+'.ts');

for(const name of ['cabin.ts','motion.ts','scene.ts','settings.ts','sound.tsx'])migrate('tide-mark/'+name);
for(const name of ['motion','scene','settings','type'])migrate('port-ticket/'+name+'.ts');
copy('src/examples/tide-mark/audio.json','browser/src/examples/tide-mark/audio.json');
for(const name of ['hollow-bell.wav','CREDITS.txt']){
  const path='public/audio/projects/tide-mark/'+name;
  copy(path,'browser/'+path);
}
copy('scripts/library/CONSUMERS.md','README.md');

// Start from pinned source resolutions, prune unused tools and lock the local tgz.
// Lock generation uses cached metadata only. No install, lifecycle scripts or browser downloads.
copy('package-lock.json','browser/package-lock.json');
for(const id of Object.keys(applications)){
  const cwd=join(dir,id);
  execFileSync('npm',['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund','--offline'],
    {cwd,stdio:'inherit'});
  const {packages}=JSON.parse(readFileSync(join(cwd,'package-lock.json')));
  assert.equal(packages['node_modules/curio-motion'].resolved,'file:'+archive);
  assert.equal(packages['node_modules/curio-motion'].version,build.pkg.version);
  if(id==='math')assert.deepEqual(Object.keys(packages),['','node_modules/curio-motion']);
  console.log('PASS',id,cwd,Object.keys(packages).length-1,'locked packages');
}
