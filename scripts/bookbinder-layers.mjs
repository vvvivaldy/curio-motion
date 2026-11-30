import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

// Read files from the caller's machine; decode them in the same installed browser.
export async function verifyLayers(browser,folder,frames){
  const page=await browser.newPage();
  const png=async(name,frame)=>(await readFile(join(folder,name+'-'+frame+'.png'))).toString('base64');
  await page.evaluate(()=>{window.readPixels=async data=>{
    const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);image.close();
    return ctx.getImageData(0,0,canvas.width,canvas.height);
  }});
  await page.evaluate(async files=>{[window.empty,window.bench,window.benchBlack,window.benchWhite]=await Promise.all(files.map(window.readPixels));},await Promise.all(['empty','studio','bench-black','bench-white'].map(name=>png(name,0))));
  const results=[];
  for(const frame of frames){
    const files=await Promise.all(['normal','loose-ribbon','actor'].map(name=>png(name,frame)));
    const front=frame<100;
    const parts=await page.evaluate(async({files,front})=>{
      const [normal,broken,actor]=await Promise.all(files.map(window.readPixels));
      const {empty,bench,benchBlack,benchWhite}=window;
      const delta=(a,b,i)=>Math.max(...[0,1,2].map(k=>Math.abs(a.data[i+k]-b.data[i+k])));
      const output={};
      const regions={table:[370,314,588,425],book:[453,244,507,310],label:[459,266,501,284],ribbon:[490,245,496,287]};
      for(const [part,[left,top,right,bottom]] of Object.entries(regions)){
        const counts={tested:0,wrong:0,negativeWrong:0,partiallyCovered:0};
        for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
          const index=(y*normal.width+x)*4;
          if(part==='label'&&!(bench.data[index]>175&&bench.data[index+1]>135&&bench.data[index+2]<195))continue;
          let interior=true;
          const lo=[255,255,255],hi=[0,0,0];
          for(let yy=y-1;yy<=y+1&&interior;yy++)for(let xx=x-1;xx<=x+1;xx++){
            const i=(yy*normal.width+xx)*4;
            if(delta(bench,empty,i)<=10||delta(actor,empty,i)<=10||delta(actor,bench,i)<=10){interior=false;break;}
            for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],actor.data[i+k]);hi[k]=Math.max(hi[k],actor.data[i+k]);}
          }
          if(!interior||front&&hi.some((v,k)=>v-lo[k]>=4))continue;
          // A subpixel gap between two table legs can lie inside the union of their masks.
          // Black and white backplates measure actual opacity, including these internal edges.
          if(!front && delta(benchBlack,benchWhite,index)>1){counts.partiallyCovered++;continue;}
          counts.tested++;
          const expected=front?actor:bench;
          if(delta(normal,expected,index)>4)counts.wrong++;
          if(delta(broken,expected,index)>4)counts.negativeWrong++;
        }
        output[part]=counts;
      }
      return output;
    },{files,front});
    results.push({frame,order:front?'front':'behind',parts});
  }
  for(const order of ['front','behind'])for(const part of ['table','book','label','ribbon']){
    const counters=results.filter(r=>r.order===order).map(r=>r.parts[part]);
    if(!counters.some(c=>c.tested>0)||counters.some(c=>c.wrong))throw Error(order+' '+part+' does not match the independent layers');
  }
  if(!results.some(r=>r.order==='front'&&r.parts.ribbon.negativeWrong>100))throw Error('Deliberately misplaced ribbon went undetected');
  await writeFile(join(folder,'layer-check.json'),JSON.stringify(results,null,2));
  await page.close();
}
