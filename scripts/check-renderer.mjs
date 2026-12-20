import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import {createServer} from 'vite';
import {findTool} from './tools.mjs';
import {writeFile,mkdir} from 'node:fs/promises';

// Probe the browser's native context and fail if Pixi silently changes renderer.
const server=await createServer({server:{host:'127.0.0.1',port:0,open:false}});
let browser;
try {
  await server.listen();
  browser=await puppeteer.launch({executablePath:findTool('chrome'),headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  const warnings=[];
  page.on('console',msg=>{if(msg.type()==='warn')warnings.push(msg.text());});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?example=tide-mark');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='1',{timeout:35000});
  const result=await page.evaluate(async()=>{
    const {createPixiStage}=await import('/src/core/stage.ts');
    const {tideMarkScene:scene}=await import('/src/examples/tide-mark/scene.ts');
    const {focusScene}=await import('/src/examples/signal-keeper/lens.ts');
    const {portTicketScene}=await import('/src/examples/port-ticket/scene.ts');
    const host=document.createElement('div');
    async function run(def,options) {
      let stage,reported;
      try {
        stage=await createPixiStage(host,def,{...options,onReady:info=>{reported=info;}});
        stage.draw(24);
        const canvas=host.querySelector('canvas');
        const actual=canvas.getContext('2d')?'canvas':canvas.getContext('webgl2')||canvas.getContext('webgl')?'webgl':'unknown';
        return {actual,reported,host:host.dataset.curioRenderer};
      } catch(error) {return {error:String(error)};}
      finally {stage?.destroy();}
    }
    const transparent=[];
    for (const renderer of ['canvas','webgl']) {
      const settings={...portTicketScene.settings,backgroundAlpha:0};
      const stage=await createPixiStage(host,{...portTicketScene,settings},{renderer});
      stage.draw(39);
      const buffer=document.createElement('canvas');
      buffer.width=settings.width;buffer.height=settings.height;
      const context=buffer.getContext('2d');
      context.drawImage(host.querySelector('canvas'),0,0);
      const pixels=context.getImageData(0,0,settings.width,settings.height).data;
      let clear=0,opaque=0,shadow=0;
      for(let i=3;i<pixels.length;i+=4) {
        if (pixels[i]===0)clear++;
        else if (pixels[i]===255)opaque++;
        else if(pixels[i]>15 && pixels[i]<165)shadow++;
      }
      transparent.push({renderer,clear,opaque,shadow,corner:pixels[3]});
      stage.destroy();
    }
    const badAlpha=await Promise.all([-1,1.1,NaN,Infinity].map(backgroundAlpha=>
      run({...scene,settings:{...scene.settings,backgroundAlpha}})));
    const inverse=await run({...scene,renderer:'canvas',prepareRenderer({wall}){
      wall.setMask({mask:wall.parent.children[2],inverse:true});
    }});
    const ready=[];
    const base=await run({...scene,prepareRenderer:(_,info)=>ready.push(info.actual)});
    const optIn=await run({...scene,renderer:'canvas'});
    const override=await run({...scene,renderer:'canvas'},{renderer:'webgl'});
    const invalid=await run({...scene,renderer:'no-such-device'});
    const refusal=await run({...focusScene,renderer:'canvas'});
    const feature=await run({...scene,renderer:'canvas',requiresWebGL:['custom fog shader']});
    return {transparent,badAlpha,inverse,ready,base,optIn,override,invalid,refusal,feature,children:host.children.length};
  });
  console.log(JSON.stringify({result,warnings}));
  for (const sample of result.transparent) {
    assert.equal(sample.corner,0);
    assert.ok(sample.clear>600000 && sample.opaque>200000 && sample.shadow>9000);
  }
  for(const rejection of result.badAlpha)assert.match(rejection.error,/backgroundAlpha/);
  assert.deepEqual(result.ready,['webgl']);
  assert.match(result.inverse.error,/inverse mask/i);
  assert.equal(result.base.actual,'webgl');
  assert.equal(result.optIn.actual,'canvas');
  assert.equal(result.override.actual,'webgl');
  for(const r of [result.base,result.optIn,result.override]) {
    assert.equal(r.actual,r.reported.actual);
    assert.equal(r.actual,r.reported.requested);
    assert.equal(r.host,r.actual);
    assert.ok(r.reported.pixi && r.reported.browser && r.reported.context);
  }
  assert.match(result.invalid.error,/renderer/i);
  assert.match(result.refusal.error,/Canvas.*filter/i);
  assert.match(result.feature.error,/custom fog shader/);
  assert.equal(result.children,0);
  await mkdir('qa',{recursive:true});
  await writeFile('qa/renderer-probe.json',JSON.stringify({result,warnings},null,2)+'\n');
  console.log('PASS native WebGL and Canvas, override, invalid mode, unavailable filter and feature, cleanup');
} finally {await browser?.close();await server.close();}
