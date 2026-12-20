// Adjacent decoded frames. Keep three transitions and bounded ranked lists, never the movie.
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir, mkdtemp, readdir, rename, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';

const width=320, height=180, size=width*height;
const round=x=>Number(x.toFixed(4));
export function scanOptions({cuts='',exclude='',top='8'}={}) {
  const integer=value=>{
    if(!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))throw new RangeError('Expected a non-negative frame number');
    return Number(value);
  };
  const limit=integer(top);
  if(limit<1 || limit>100)throw new RangeError('Use --top 1 through 100');
  const shotStarts=cuts==='' ? [] : cuts.split(',').map(integer);
  if(shotStarts.includes(0)||new Set(shotStarts).size!==shotStarts.length)throw new RangeError('Cuts must be unique and positive');
  const ranges=exclude==='' ? [] : exclude.split(',').map(text=>{
    const bounds=text.split(':').map(integer);
    if(bounds.length!==2 || bounds[1]<=bounds[0])throw new RangeError('Exclusions use first:exclusiveEnd');
    return bounds;
  });
  return {cuts:shotStarts.sort((a,b)=>a-b),ranges,limit};
}

function measure(a,b,frame) {
  const tiles=new Uint32Array(8*6),signedTiles=new Int32Array(8*6);
  let sum=0,signed=0;
  for(let y=0;y<height;y++) {
    const row=Math.floor(y/30)*8;
    for(let x=0,i=y*width;x<width;x++,i++) {
      const d=b[i]-a[i],v=Math.abs(d);
      const k=row+Math.floor(x/40);
      sum+=v;signed+=d;tiles[k]+=v;signedTiles[k]+=d;
    }
  }
  const peak=Math.max(...tiles),tile=tiles.indexOf(peak);
  const delta=signed/size;
  // Broad, coherent changes can coexist with a moving pattern. A local
  // light becoming brighter for several frames is not a global fade.
  const threshold=Math.max(.25,Math.abs(delta)*.08)*1200;
  const agreement=signedTiles.filter(value=>value*Math.sign(signed)>threshold).length/tiles.length;
  return {frame,change:sum/size,delta,agreement,peak:peak/1200,tile:[tile%8,Math.floor(tile/8)]};
}
function directional(d) {
  return d && d.change>.25 && d.agreement>=.9 && Math.abs(d.delta)>.4*d.change;
}
function flash(a,b) {
  return directional(a) && directional(b) && a.change>=15 && a.delta*b.delta<0 &&
    Math.abs(a.delta+b.delta)<.25*Math.max(a.change,b.change);
}

export function createLumaInspector(fps,{cuts,ranges,limit}=scanOptions()) {
  if(!Number.isFinite(fps)||fps<=0)throw new RangeError('Expected positive fps');
  const starts=new Set(cuts),inspect=[],flashes=[],fades=[];
  const ranked=(items,row)=>{
    items.push(row);
    items.sort((a,b)=>b.score-a.score || a.frame-b.frame);
    if(items.length>limit)items.pop();
  };
  let previous, prior, current, frames=0, excluded=0, checked=0;
  const processPair=next=>{
    if(!current)return;
    checked++;
    const {frame,change,peak,delta,tile}=current;
    if(change===0)return;
    const row={frame,previous:frame-1,seconds:round(frame/fps),meanAbsoluteLumaChange:round(change),
      meanSignedChange:round(delta),directionalTileFraction:round(current.agreement),peakTile:tile,peakTileChange:round(peak)};
    if(flash(prior,current)||flash(current,next)) {
      ranked(flashes,{...row,reason:'flash-reversal',score:round(change)});
    }else if(directional(current)&&[prior,next].some(d=>directional(d)&&d.delta*delta>0)) {
      ranked(fades,{...row,reason:delta>0?'sustained-brightening':'sustained-darkening',score:round(change)});
    }else{
      ranked(inspect,{...row,reason:peak>6*change?'local-change':'frame-change',score:round(change+.055*(peak-change))});
    }
  };
  return {
    // Caller may reuse the input buffer on the next call.
    push(bytes) {
      if(bytes.length!==size)throw new RangeError('Expected a complete 320 x 180 luma plane');
      if(previous){
        const skip=starts.has(frames)||ranges.some(([a,b])=>frames>=a&&frames<b);
        const next=skip?undefined:measure(previous,bytes,frames);
        processPair(next);
        prior=skip?undefined:current;current=next;
        if(skip)excluded++;
      }
      previous??=new Uint8Array(size);
      previous.set(bytes);frames++;
    },
    finish(){
      if(!frames)throw new Error('No decoded video frames');
      if(cuts.some(f=>f>=frames)||ranges.some(([,end])=>end>frames))throw new RangeError('Exclusion beyond film');
      processPair(undefined);current=undefined;
      return {version:1,fps,frames,checkedPairs:checked,excludedPairs:excluded,excludedCuts:cuts,excludedRanges:ranges,
        sampling:{width,height,columns:8,rows:6},inspect,flashes,fades};
    }
  };
}

async function decode(file,ffmpeg,inspector){
  const child=spawn(ffmpeg,['-nostdin','-v','error','-i',file,'-map','0:v:0','-vf','scale=320:180:flags=area',
    '-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','pipe:1'],{stdio:['ignore','pipe','inherit']});
  const done=once(child,'close');
  const buffer=Buffer.allocUnsafe(size);
  let offset=0;
  try {
    for await(const chunk of child.stdout) {
      for(let i=0;i<chunk.length;){
        const n=Math.min(chunk.length-i,size-offset);
        chunk.copy(buffer,offset,i,i+n);i+=n;offset+=n;
        if(offset===size){inspector.push(buffer);offset=0}
      }
    }
    const [code]=await done;
    if(code!==0||offset)throw new Error('Incomplete video decode');
    return inspector.finish();
  }finally{if(child.exitCode===null)child.kill()}
}

async function thumbnails(report,file,folder,ffmpeg) {
  const frames=new Set();
  const name=n=>'frame-'+String(n).padStart(6,'0')+'.jpg';
  for(const item of [...report.inspect,...report.flashes,...report.fades]){
    item.thumbnails=[];
    for(let n=Math.max(0,item.previous-2);n<=Math.min(report.frames-1,item.frame+2);n++){
      frames.add(n);item.thumbnails.push({frame:n,file:name(n)});
    }
  }
  const selected=[...frames].sort((a,b)=>a-b);
  if(!selected.length)return;
  const filter=selected.map(n=>'eq(n\\,'+n+')').join('+');
  execFileSync(ffmpeg,['-nostdin','-v','error','-i',file,'-map','0:v:0','-vf',
    'select='+filter+',scale=360:-2:flags=area','-fps_mode','passthrough','-start_number','0',
    '-q:v','3',join(folder,'sample-%06d.jpg')],{stdio:'inherit'});
  if((await readdir(folder)).length!==selected.length)throw new Error('Incomplete thumbnail pass');
  for(const [i,n] of selected.entries())await rename(join(folder,'sample-'+String(i).padStart(6,'0')+'.jpg'),join(folder,name(n)));
}

export async function scanFilm(options) {
  const file=resolve(options.scan);
  const settings=scanOptions(options);
  const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg',probe=process.env.FFPROBE_PATH||'ffprobe';
  const stream=JSON.parse(execFileSync(probe,['-v','error','-select_streams','v:0','-show_entries',
    'stream=avg_frame_rate,r_frame_rate,nb_frames','-of','json',file],{encoding:'utf8'})).streams[0];
  if(!stream)throw new Error('No video stream');
  const [n,d]=stream.avg_frame_rate.split('/').map(Number);
  const report=await decode(file,ffmpeg,createLumaInspector(n/d,settings));
  if(Number.isSafeInteger(Number(stream.nb_frames))&&Number(stream.nb_frames)!==report.frames)
    throw new Error('Decoded frame count differs from container metadata');
  report.film=basename(file);
  report.timebase={rate:stream.avg_frame_rate,nominalRate:stream.r_frame_rate,
    note:'Frame indices are decoded order. Seconds assume constant frame rate. Warnings need visual review.'};
  const root=resolve(options.out??'qa/scans');
  await mkdir(root,{recursive:true});
  const folder=await mkdtemp(join(root,'scan-'));
  await thumbnails(report,file,folder,ffmpeg);
  await writeFile(join(folder,'report.json'),JSON.stringify(report,null,2)+'\n');
  return {folder,report};
}
