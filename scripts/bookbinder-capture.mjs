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
 const overlap=[39,44,48,51,53,55,57,60,64,69,181,186,190,194,198,202,206,210,215];
 for(const [variant,frames] of Object.entries({poses:[0,1,2,3,4,5,6,7],normal:overlap,'loose-ribbon':overlap,studio:[0],empty:[0],actor:overlap,'force-front':overlap,'force-behind':overlap})){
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
 await verifyLayers(browser,dst,overlap);
}finally{await browser?.close();await server.close();}
