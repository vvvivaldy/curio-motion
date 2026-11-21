import {verifyLayers} from './bookbinder-layers.mjs';
import {createServer} from 'vite';
import puppeteer from 'puppeteer-core';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {findTool} from './tools.mjs';
const dst=process.argv[2];
await mkdir(dst,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:0},cacheDir:'.vite-bookbinder-qa'});
let browser;
try {
 await server.listen();
 const port=server.httpServer.address().port;
 browser=await puppeteer.launch({executablePath:findTool('chrome'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const overlap=[39,44,48,51,53,55,57,60,64,69,205,210,214,218,222,226,230,234,239];
 const gait=[0,16,26,28,31,35,36,38,39,40,41,42,43,44,45,46,47,48,49,50,75,90,101,102,103,104,111,113,114,118,119,124,126,129,132,134,138,139,142,144,148,149,154,159,163,164,165,170,176,209,222,226,247,249,252,255,259,264,265,266,268,270,272,276,287];
 const study=[...new Set([...gait,...overlap])].sort((a,b)=>a-b);
 const variants=process.argv.includes('--blocking') ? {poses:[0,1,2,3,4,5,6,7],normal:gait} : {poses:[0,1,2,3,4,5,6,7],normal:study,'loose-ribbon':overlap,studio:[0],empty:[0],'bench-black':[0],'bench-white':[0],actor:study,'force-front':overlap,'force-behind':overlap};
 for(const [variant,frames] of Object.entries(variants)){
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));
  await page.goto('http://127.0.0.1:'+port+'/scripts/bookbinder-proof.html?'+(variant==='poses'?'poses':'variant='+variant));
  await page.waitForFunction(()=>window.getFrame!==undefined,{timeout:120000});
  for(const n of frames){
   const png=await page.evaluate(f=>window.getFrame(f),n);
   await writeFile(join(dst,variant+'-'+n+'.png'),Buffer.from(png,'base64'));
  }
  await page.close();
 }
 if(!process.argv.includes('--blocking'))await verifyLayers(browser,dst,overlap);
}finally{await browser?.close();await server.close();}
