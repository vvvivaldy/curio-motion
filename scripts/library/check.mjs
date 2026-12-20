import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {buildLibrary,writeLibrary} from './build.mjs';
import {checkImports} from './imports.mjs';

const dir=mkdtempSync(join(tmpdir(),'curio-boundary-'));
try {
  const {files,pkg}=buildLibrary();
  assert.equal(pkg.private,true);
  assert.equal(pkg.dependencies,undefined);
  assert.deepEqual(Object.keys(pkg.peerDependencies).sort(),['pixi.js','react','react-dom','remotion']);
  for(const name of Object.keys(pkg.peerDependencies))assert.equal(pkg.peerDependenciesMeta[name]?.optional,true);
  assert.throws(()=>checkImports('core/time.js',"export * from 'pixi.js';"),/not allowed/);
  assert.throws(()=>checkImports('core/trajectory.d.ts',"export type A=import('../examples/bird').A;"),/not allowed/);
  assert.throws(()=>checkImports('audio/timeline.js',"const load = import('./track');"),/not allowed/);
  assert.throws(()=>checkImports('core/stage.js','const a=import(x);'),/literal/);
  assert.throws(()=>checkImports('core/time.js',"const a=require('pixi.js');"),/require/);
  const registry=JSON.parse(readFileSync('docs/API_STABILITY.json'));
  let stable=0;
  const types=[];
  for(const [src,rule] of Object.entries(registry.modules)){
    if(!rule.stable.length)continue;
    const base=src.replace(/\.tsx?$/,'');
    for(const path of [base,src,base+'.js']){
      const entry=pkg.exports['./'+path];
      assert(entry,`No compatibility export for ${path}`);
      types.push(`import type {${rule.stable.map(n=>n+' as X'+types.length+n).join(',')}} from 'curio-motion/${path}';`);
      for(const f of Object.values(entry))assert(files.has(f.slice(2)),f);
    }
    stable+=rule.stable.length;
  }
  assert.equal(stable,20);
  writeLibrary(dir,files);
  // Self resolution exercises package.json exports without any node_modules.
  writeFileSync(join(dir,'check.mjs'),`
    import assert from 'node:assert/strict';
    import * as root from 'curio-motion';
    import * as math from 'curio-motion/math';
    import {evaluateFrame} from 'curio-motion/time';
    import {createTrajectory} from 'curio-motion/trajectory';
    import {inspectReadability} from 'curio-motion/diagnostics';
    import {compileSceneSound} from 'curio-motion/audio';
    import {sampleStep} from 'curio-motion/src/core/contacts.ts';
    import {transformPoint} from 'curio-motion/src/core/spatial.js';
    import {mix} from 'curio-motion/src/core/time';
    assert.equal(globalThis.document,undefined);
    assert.equal(globalThis.window,undefined);
    for(const peer of ['pixi.js','react','remotion','three','@remotion/player','d3-scale']) {
      assert.throws(()=>import.meta.resolve(peer),{code:'ERR_MODULE_NOT_FOUND'});
    }
    for(const id of ['src/core/debug','lib/core/time.js','examples','audio/foley','package.json']) {
      assert.throws(()=>import.meta.resolve('curio-motion/'+id),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
    }
    assert.equal(math,root);
    assert.equal(mix,root.mix);
    assert.equal(evaluateFrame,root.evaluateFrame);
    assert.equal(createTrajectory,root.createTrajectory);
    assert.equal(sampleStep,root.sampleStep);
    assert.equal(transformPoint,root.transformPoint);
    assert.equal(typeof inspectReadability,'function');
    assert.equal(typeof compileSceneSound,'function');
    assert(!('createPixiStage' in root || 'inspectReadability' in root || 'createRemotionScene' in root));
    const path=createTrajectory([{time:0,position:[0,8]},{time:1,position:[8,4]}]);
    const pose=f=>evaluateFrame({fps:24,durationInFrames:25},path.sample,f).pose.position;
    assert.deepEqual([24,12,0,12].map(pose),[[8,4],[4,6],[0,8],[4,6]]);
    console.log('PASS isolated ESM, no browser peers or DOM, reverse seek, '+Object.keys(root).length+' math values');
  `);
  const run=(args)=>execFileSync(process.execPath,args,{cwd:dir,stdio:'inherit'});
  run(['check.mjs']);
  const tsc=resolve('node_modules/typescript/bin/tsc');
  const strict=[tsc,'--strict','--noEmit','--target','ES2022','--module','NodeNext','--lib','ES2022'];
  writeFileSync(join(dir,'no-dom.mts'),`
    import {createTrajectory, type Point2} from 'curio-motion/math';
    import {type FrameContext,evaluateFrame} from 'curio-motion/time';
    import {sampleStep} from 'curio-motion/contacts';
    import {transformPoint} from 'curio-motion/spatial';
    import {inspectMotion} from 'curio-motion/diagnostics';
    import {compileSceneSound} from 'curio-motion/audio';
    const point:Point2=createTrajectory([{time:0,position:[1,2]},{time:1,position:[5,4]}]).sample(.5).position;
    // @ts-expect-error The math declarations must not bring a DOM into scope.
    document.body;
    // @ts-expect-error A Point2 is a tuple of two coordinates.
    const bad:Point2=[1,2,3];
  `);
  run([...strict,'no-dom.mts']);
  // A separate browser type pass resolves only the peers pinned by the source checkout.
  writeFileSync(join(dir,'stable.mts'),types.join('\n'));
  const options={
    strict:true,noEmit:true,skipLibCheck:true,target:'ES2022',module:'NodeNext',types:[],
    paths:Object.fromEntries(['pixi.js','remotion','react','react/*','react-dom'].map(name=>
      [name,[resolve('node_modules',name.startsWith('react')?'@types/'+name:name)]])),
  };
  writeFileSync(join(dir,'tsconfig.json'),JSON.stringify({compilerOptions:options,files:['stable.mts']}));
  run([tsc,'-p','.']);
  console.log(`PASS ${stable} stable names × 3 alias spellings. ES2022 declarations without DOM. ${files.size} allowed files.`);
} finally {rmSync(dir,{recursive:true,force:true});}
