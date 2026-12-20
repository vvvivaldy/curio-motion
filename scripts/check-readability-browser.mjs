import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import {createServer} from 'vite';
import {findTool} from './tools.mjs';

const folder='qa/readability';
await mkdir(folder,{recursive:true});
await writeFile(folder+'/index.html',`<!doctype html><meta charset="utf-8"><body style="margin:0">
<script type="module">
import {Application} from 'pixi.js';
import {projectedTextCorners} from '/src/core/objects.ts';
import {inspectReadability} from '/src/core/readability.ts';
import {deliveryInfographicScene as scene} from '/src/examples/delivery-infographic/scene.ts';
const app=new Application(),s=scene.settings;
await app.init({width:s.width,height:s.height,autoStart:false,antialias:true,preference:'webgl',preserveDrawingBuffer:true});
app.stop();document.body.append(app.canvas);
const drawing=scene.createDrawing(app.stage),value=drawing.values[2];
window.measure=scale=>{
  const profile={from:36,to:156,targetWidth:360,minHeight:9,maxSpeed:25,maxAngleDeg:3,minFrames:36};
  const report=inspectReadability(s,profile,frame=>{
    const time=frame/s.fps;
    scene.draw(drawing,scene.pose(time),{frame,time});
    value.scale.set(scale);
    return {corners:projectedTextCorners(value)};
  });
  app.render();
  return {font:value.style.fontSize,scale,report};
};
</script>`);
const server=await createServer({server:{host:'127.0.0.1',port:0,open:false}});
let browser;
try {
  await server.listen();
  browser=await puppeteer.launch({executablePath:findTool('chrome'),headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width:1280,height:720,deviceScaleFactor:1});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/'+folder+'/index.html');
  await page.waitForFunction(()=>window.measure!==undefined);
  const results=[];
  for(const scale of [1,.25]){
    const info=await page.evaluate(s=>window.measure(s),scale);
    results.push(info);
    await page.screenshot({path:folder+'/chart-'+scale+'.png'});
    console.log('Chart',scale,'height',info.report.frames.at(-1).heightPx,'hold',info.report.longest);
  }
  await writeFile(folder+'/report.json',JSON.stringify(results,null,2)+'\n');
  assert.deepEqual(errors,[]);
  assert.equal(results[0].font,results[1].font);
  assert(results[0].report.frames.some(f=>f.reasons.includes('speed')));
  assert(results[0].report.pass && !results[1].report.pass);
  assert.equal(results[0].report.frames.at(-1).heightPx,results[1].report.frames.at(-1).heightPx*4);
}finally{await browser?.close();await server.close()}
