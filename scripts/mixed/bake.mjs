import {readFileSync} from 'node:fs';
import {mkdir,mkdtemp,rename,rm,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import puppeteer from 'puppeteer-core';
import {build} from 'vite';
import {root,hash,chrome,describe,json} from './files.mjs';
import {imageName} from './timeline.mjs';

export const geometryHash=()=>hash(Buffer.concat(['camera.ts','timeline.mjs','geometry/top.ts',
  'geometry/sticker.ts','geometry/package-lock.json','bake.mjs'].map(name=>readFileSync('scripts/mixed/'+name))));
export const rack=()=>join(root,'bakes');
const entry=move=>join(rack(),'camera-'+move+'.json');

export function baked(move) {
  const info=json(entry(move));
  if(info.camera!==move || info.source!==geometryHash() || info.frames?.length!==96 ||
    !/^top-[a-z0-9]+$/i.test(info.sequence)) throw Error('Missing or obsolete top. Run bake for camera '+move);
  return {...info,folder:join(rack(),info.sequence)};
}

// Prerender the isolated, transparent layer. The same GPU code runs live.
export async function bake(move,{temporary=false}={}) {
  const started=performance.now();
  const built=await build({configFile:false,publicDir:false,logLevel:'error',build:{
    write:false,target:'es2022',lib:{entry:resolve('scripts/mixed/geometry/top.ts'),name:'HarborTop',formats:['iife']},
  }});
  const [{code}]=(Array.isArray(built)?built[0]:built).output;
  const source=geometryHash();
  await mkdir(rack(),{recursive:true});
  const folder=await mkdtemp(join(rack(),'top-'));
  let success=false;
  const errors=[];
  try {
    const browser=await puppeteer.launch(chrome());
    try {
      const page=await browser.newPage();
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text());});
      await page.setContent('<canvas width="1280" height="720"></canvas>');
      await page.addScriptTag({content:code});
      const device=await page.evaluate(()=>{
        window.topShot=HarborTop.makeTop(document.querySelector('canvas'));
        return window.topShot.device;
      });
      let projectionMaxPx=0;
      const frames=[];
      for(let f=0;f<96;f++) {
        const {data,error}=await page.evaluate((frame,camera)=>{
          const error=window.topShot.draw(frame,camera);
          return {data:document.querySelector('canvas').toDataURL('image/png').split(',')[1],error};
        },f,move);
        if(errors.length) throw Error(errors.join('\n'));
        const png=Buffer.from(data,'base64');
        if(png.length<20000 || png[25]!==6)throw Error('Empty or non-RGBA frame '+f);
        await writeFile(join(folder,imageName(f)),png,{flag:'wx'});
        frames.push(hash(png));
        projectionMaxPx=Math.max(projectionMaxPx,error);
      }
      await page.evaluate(()=>window.topShot.dispose());
      if (source!==geometryHash()) throw Error('Geometry changed while preparing frames.');
      const result={camera:move,source,sequence:folder.slice(rack().length+1),frames,
        device,projectionMaxPx,anchors:5,bakeMs:performance.now()-started};
      await writeFile(join(folder,'layer.json'),describe(result));
      if(!temporary) {
        const name=join(folder,'pointer.json');
        await writeFile(name,describe(result));await rename(name,entry(move));
      }
      success=true;
      return {...result,folder};
    } finally {await browser.close();}
  } finally {
    if(!success) await rm(folder,{recursive:true,force:true});
  }
}
