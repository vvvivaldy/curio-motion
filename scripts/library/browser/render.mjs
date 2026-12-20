import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia,selectComposition} from '@remotion/renderer';
import {findTool} from './tools.mjs';

const id=process.env.COMPOSITION_ID??'NorthStar';
if(!/^[A-Za-z][\w-]*$/.test(id))throw Error('Invalid composition ID');
const browserExecutable=findTool('chrome');
const started=performance.now();
const serveUrl=await bundle({entryPoint:resolve('src/Root.tsx'),outDir:resolve('qa/bundle')});
const bundleMs=performance.now()-started;
const reports=[],errors=[];
const settings={serveUrl,browserExecutable,chromiumOptions:{gl:'swangle'},
  onBrowserDownload:()=>{throw Error('Set CHROME_PATH to an existing local browser');},
  onBrowserLog:({text,type})=>{
    if(text.startsWith('CURIO_RENDERER '))reports.push(JSON.parse(text.slice(15)));
    if(type==='error')errors.push(text);
  }};
const composition=await selectComposition({...settings,id});
mkdirSync('outputs',{recursive:true});
const outputLocation=resolve('outputs',id+'.mp4');
const start=performance.now();
await renderMedia({...settings,composition,codec:'h264',crf:17,pixelFormat:'yuv420p',
  imageFormat:'png',audioCodec:'aac',concurrency:1,outputLocation});
const renderMediaMs=performance.now()-start;
assert.deepEqual(errors,[]);
assert(reports.length&&reports.every(r=>r.actual==='webgl'&&r.requested===r.actual));
const {width,height,fps,durationInFrames}=composition;
const sha256=createHash('sha256').update(readFileSync(outputLocation)).digest('hex');
writeFileSync(outputLocation+'.json',JSON.stringify({id,width,height,fps,durationInFrames,sha256,
  bundleMs,renderMediaMs,renderer:reports[0],errors},null,2)+'\n');
console.log('PASS',id,outputLocation,sha256);
