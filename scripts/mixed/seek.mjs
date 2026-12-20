import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build,preview} from 'vite';
import puppeteer from 'puppeteer-core';
import {root,chrome,hash,describe} from './files.mjs';
import {withAssets,key} from './render.mjs';
import {imageName} from './timeline.mjs';

export async function seek(options){
  await withAssets(options,async ({temp,publicDir})=>{
    const outDir=join(temp,'dist'),dir=join(root,'seek',key(options));
    await mkdir(dir,{recursive:true});
    const moduleId=resolve('scripts/mixed/player.tsx');
    const Top=options.mode==='live'?'geometry/Live':'Cached';
    const component=Top.split('/').at(-1);
    // Compile just the requested path. A PNG-only installation has no Three.
    await build({configFile:false,publicDir,logLevel:'error',
      define:{'process.env.NODE_ENV':'"production"'},
      plugins:[{name:'harbor-probe',transform(code,id){
        if(id===moduleId)return code+'\nimport {'+component+'} from "./'+Top+'";mount('+component+',"'+options.move+'");';
      }}],build:{outDir,copyPublicDir:true,lib:{entry:moduleId,name:'Study',formats:['iife'],fileName:()=> 'study.js'}}});
    await writeFile(join(outDir,'index.html'),'<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head><body style="margin:0"><div id="study"></div><script src="/study.js"></script></body></html>');
    const host=await preview({configFile:false,build:{outDir},preview:{port:0,host:'127.0.0.1',open:false}});
    let browser;
    try {
      browser=await puppeteer.launch(chrome());
      const page=await browser.newPage();
      const errors=[],frames=[];
      page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
      page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400));});
      page.on('response',r=>{if(!r.ok() && r.status()!==304 && !r.url().endsWith('/favicon.ico'))errors.push(r.url());});
      await page.setViewport({width:1280,height:720,deviceScaleFactor:1});
      await page.goto('http://127.0.0.1:'+host.httpServer.address().port);
      await page.waitForFunction(()=>window.harbor?.getCurrentFrame()===0,{timeout:7500}).catch(async err=>{
        console.error(await page.evaluate(()=>document.body.innerText.slice(0,350)),errors);
        throw err;
      });
      for (const frame of [224,48,224,71,72,73,120,167,168,169,263,264,265,120]) {
        await page.evaluate(f=>window.harbor.seekTo(f),frame);
        await page.waitForFunction((f,file)=>{
          if(window.harbor.getCurrentFrame()!==f)return false;
          const scene=document.querySelector('[data-testid="code-scene"]');
          const video=document.querySelector('video');
          if(f<168)return video && video.readyState>=2 && !video.seeking &&
            video.currentTime>=f/24 && video.currentTime<(f+1)/24 &&
            (f<72?!scene:scene?.dataset.frame===String(f-72));
          if(f>=264)return !scene && !video && document.body.innerText.includes('До маяка');
          const img=document.querySelector('img[data-frame]');
          if (img) return img.complete && img.naturalWidth===1280 && img.src.endsWith(file);
          return document.querySelector('canvas[data-frame]')?.dataset.frame===String(f-168);
        },{timeout:15000},frame,imageName(frame-168));
        await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(done=>
          requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))));
        const sample=await page.evaluate(()=>{
          const video=document.querySelector('video');
          if(!video)return {};
          const canvas=document.createElement('canvas');
          canvas.width=1280;canvas.height=720;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(video,0,0,1280,720);
          let ordinal=0;
          for(let i=0;i<8;i++)if(ctx.getImageData(123+15*i,60,1,1).data[0]>150)ordinal|=1<<i;
          return {ordinal,position:video.currentTime};
        });
        const name=String(frames.length).padStart(2,'0')+'-'+frame+'.png';
        const bytes=await page.screenshot({path:join(dir,name)});
        frames.push({frame,name,...sample,sha256:hash(bytes)});
        await writeFile(join(dir,'seek.json'),describe({frames,errors}));
        if(frame<168)assert.equal(sample.ordinal,frame,'Decoded source frame at '+frame);
      }
      assert.deepEqual(errors,[]);
      assert.equal(frames[0].sha256,frames[2].sha256,'Top changed after seek');
      assert.equal(frames[6].sha256,frames.at(-1).sha256,'Ticket changed after seek');
      console.log('PASS',key(options),'Player seeks, barcode, top and pass exact on return',frames.length);
    } finally {
      await browser?.close();
      await host.close();
    }
  });
}
