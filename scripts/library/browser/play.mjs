import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {findTool} from './tools.mjs';
import {preview} from 'vite';
import puppeteer from 'puppeteer-core';

const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const errors=[],warnings=[],remote=[];
const legacy=process.argv.includes('--legacy');
const id=legacy?'Legacy':process.env.COMPOSITION_ID??'NorthStar';
assert(/^[A-Za-z][\w-]*$/.test(id));
const folder='qa/'+id;
mkdirSync(folder,{recursive:true});
let browser;
try {
  browser=await puppeteer.launch({executablePath:findTool('chrome'),headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage();
  await page.setViewport({width:1100,height:860,deviceScaleFactor:1});
  page.on('request',r=>{const u=new URL(r.url());if(/^https?:/.test(u.protocol)&&u.origin!==base)remote.push(r.url());});
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());else if(m.type()==='warn')warnings.push(m.text());});
  await page.goto(base+(legacy?'/scripts/fixtures/public-api.html':'/?check=1&film='+id),{waitUntil:'networkidle0'});
  await page.waitForFunction(()=> (window.apiProbe??window.probe)?.player &&
    document.querySelector('#player [data-testid="code-scene"]')?.dataset.frame==='0');
  const frames=await page.evaluate(()=>{
    window.testScene=window.apiProbe??window.probe;
    return window.testScene.frames??48;
  });
  if(!legacy)assert.equal(await page.evaluate(()=>window.testScene.id),id);
  const seen=new Map(),records=[];
  const sequence=[...Array.from({length:frames},(_,i)=>i),frames-1,3,frames>>1,0,Math.floor(frames*.8),1,0];
  for(const frame of sequence){
    await page.evaluate(f=>{const {direct,player}=window.testScene;direct.draw(f);player.seekTo(f);},frame);
    await page.waitForFunction(f=>document.querySelector('#player [data-testid="code-scene"]').dataset.frame===String(f),{},frame);
    const [direct,player]=await page.evaluate(()=>['direct','player'].map(id=>
      document.querySelector('#'+id+' canvas').toDataURL('image/png').split(',')[1]));
    const hash=s=>createHash('sha256').update(Buffer.from(s,'base64')).digest('hex');
    const sha256=hash(player);
    assert.equal(hash(direct),sha256,'Player vs Pixi at '+frame);
    if(seen.has(frame))assert.equal(sha256,seen.get(frame),'repeat at '+frame);
    records.push({frame,sha256});seen.set(frame,sha256);
    if([0,21,Math.floor(frames/2),frames-1].includes(frame)){
      writeFileSync(folder+'/'+frame+'.png',Buffer.from(player,'base64'));
    }
  }
  assert(new Set(seen.values()).size>8);
  const lifecycle=legacy?await page.evaluate(()=>window.testScene.verifyLifecycle()):undefined;
  await page.evaluate(()=>{
    const {player}=window.testScene;
    player.mute();
    window.played=[];
    player.addEventListener('frameupdate',event=>window.played.push(event.detail.frame));
    player.addEventListener('ended',()=>{window.reachedEnd=true;});
    player.play();
  });
  await page.waitForFunction(()=>window.reachedEnd===true,{timeout:90000});
  const played=await page.evaluate(()=>window.played);
  assert(played.length>3&&Math.max(...played)>=frames-2);
  await page.evaluate(()=>{window.testScene.player.seekTo(0);window.testScene.direct.destroy();});
  await page.waitForFunction(()=>document.querySelector('#player [data-testid="code-scene"]').dataset.frame==='0');
  await page.screenshot({path:folder+'/screen.png'});
  if(legacy){
    await page.evaluate(()=>window.testScene.unmount());
    await page.waitForFunction(()=>!document.querySelector('canvas'));
  }else{
    await page.setViewport({width:390,height:844,deviceScaleFactor:1});
    await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);
    await page.screenshot({path:folder+'/phone.png'});
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(remote,[]);
  writeFileSync(folder+'/result.json',JSON.stringify({id,browser:await browser.version(),frames,records,
    lifecycle,played,warnings,errors,remote},null,2)+'\n');
  console.log('PASS',id,records.length,'Pixi/Player matches, playback ended, last frame event',Math.max(...played));
} finally {
  writeFileSync(folder+'/diagnostics.json',JSON.stringify({errors,warnings,remote},null,2)+'\n');
  await browser?.close();
  await server.close();
}
