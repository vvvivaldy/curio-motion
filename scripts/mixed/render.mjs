import {mkdtemp,mkdir,copyFile,rm,rename,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia} from '@remotion/renderer';
import {root,json,describe,checksum,probe} from './files.mjs';
import {tracks,project,imageName} from './timeline.mjs';
import {bake,baked,geometryHash} from './bake.mjs';
import {findTool} from '../tools.mjs';
import {snapshotFiles} from '../lib/authoring.mjs';
import {environment,observeRenderer} from '../lib/render-environment.mjs';

const snapshot=()=>snapshotFiles([
  'package.json','package-lock.json','src/core/stage.ts','src/core/time.ts',
  'src/remotion/create-scene.tsx','src/examples/paint.ts',
  ...['scene','motion','type','settings'].map(s=>'src/examples/port-ticket/'+s+'.ts'),
  ...['render.mjs','files.mjs','timeline.mjs','film.tsx','camera.ts','Table.tsx','Cached.tsx',
    'png-root.ts','live-root.ts','geometry/Live.tsx','geometry/top.ts','geometry/sticker.ts',
    'geometry/package-lock.json','bake.mjs'].map(s=>'scripts/mixed/'+s),
]);

export async function withAssets(options,fn) {
  const {mode,move,proxy,rebuild}=options;
  const edit=json(join(root,'edit.json'));
  if(JSON.stringify(edit.tracks)!==JSON.stringify(tracks) || JSON.stringify(edit.project)!==JSON.stringify(project))
    throw Error('Stale edit list. Generate inputs in a new HARBOR_DIR.');
  const temp=await mkdtemp(join(tmpdir(),'curio-harbor-'));
  const publicDir=join(temp,'public');
  let layer;
  try {
    await mkdir(publicDir);
    const stage=async (from,to,digest)=>{
      await copyFile(from,to);
      if(!digest || checksum(to)!==digest)throw Error('Unverified media: '+from);
    };
    const media=proxy?tracks.plate.proxy:tracks.plate.input;
    const inputs={};
    for(const [from,to] of [[media,'coast.mp4'],[tracks.mix.input,'master.wav']]){
      inputs[from]=edit.media.find(item=>item.name===from)?.sha256;
      await stage(join(root,from),join(publicDir,to),inputs[from]);
    }
    if(mode==='png'){
      layer=rebuild?await bake(move,{temporary:true}):baked(move);
      await mkdir(join(publicDir,'layer'));
      for(const [i,sha] of layer.frames.entries())
        await stage(join(layer.folder,imageName(i)),join(publicDir,'layer',imageName(i)),sha);
    }
    return await fn({temp,publicDir,inputs,layer});
  } finally {
    await rm(temp,{recursive:true,force:true});
    if(rebuild && layer) await rm(layer.folder,{recursive:true,force:true});
  }
}

export function key({mode,move,proxy}) {
  return 'harbor-'+mode+'-'+move+(proxy?'-proxy':'');
}

export async function render(options) {
  const {mode,move,proxy,rebuild}=options;
  const start=performance.now(),source=await snapshot();
  const exports=join(root,'exports'),name=key(options);
  await mkdir(exports,{recursive:true});
  const staging=await mkdtemp(join(exports,'.render-'));
  try {
    return await withAssets(options,async ({publicDir,temp,inputs,layer})=>{
      const outputLocation=join(staging,name+'.mp4');
      const browserExecutable=findTool('chrome');
      const inputProps={move};
      const errors=[],renderer=observeRenderer('canvas',errors);
      let device,observedCamera;
      const bundleStart=performance.now();
      const serveUrl=await bundle({entryPoint:resolve('scripts/mixed/'+mode+'-root.ts'),publicDir,
        outDir:join(temp,'bundle')});
      const bundleMs=performance.now()-bundleStart;
      const common={serveUrl,browserExecutable,inputProps,chromiumOptions:{gl:'swangle'},
        onBrowserDownload:()=>{throw Error('Set CHROME_PATH to a local Chrome.');},
        onBrowserLog:log=>{
          renderer.onBrowserLog(log);
          if (log.text.startsWith('CURIO_CAMERA ')) observedCamera=log.text.slice('CURIO_CAMERA '.length);
          if (log.text.startsWith('CURIO_GEOMETRY ')) device=log.text.slice('CURIO_GEOMETRY '.length);
        }};
      const composition=await selectComposition({...common,id:'Harbor'});
      const renderStart=performance.now();
      let next=48;
      await renderMedia({...common,composition,onProgress:progress=>{
        if(progress.renderedFrames>=next){console.log('Rendered',next);next+=48;}
      },codec:'h264',crf:17,pixelFormat:'yuv420p',
        imageFormat:'png',outputLocation,concurrency:1,audioCodec:'aac',sampleRate:48000,
        audioBitrate:'192k',colorSpace:'bt709',offthreadVideoThreads:1,
        offthreadVideoCacheSizeInBytes:64*1024*1024});
      const renderMediaMs=performance.now()-renderStart;
      if(observedCamera!==move) throw Error('Wrong camera in the browser');
      if(mode==='live' && !device)throw Error('No live GPU observation');
      if((await snapshot()).sha256!==source.sha256)throw Error('Source changed during render');
      const {streams}=probe(outputLocation);
      const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
      if(streams.length!==2 || video?.codec_name!=='h264' || video.nb_frames!=='288' ||
        video.width!==1280 || video.height!==720 || video.r_frame_rate!=='24/1' ||
        audio?.codec_name!=='aac' || audio.channels!==2 || audio.sample_rate!=='48000')
        throw Error('Unexpected streams in master');
      const result={mode,move,observedCamera,proxy,rebuild,frames:288,fps:24,width:1280,height:720,concurrency:1,
        sourceSha256:source.sha256,inputs,geometry:geometryHash(),device:device??layer?.device,
        renderer:renderer.result(),environment:{...environment(browserExecutable),chromiumGL:'swangle'},
        outputSha256:checksum(outputLocation),pageErrors:errors,bakeMs:rebuild?layer.bakeMs:0,
        bundleMs,renderMediaMs,editMs:performance.now()-start};
      await writeFile(join(staging,name+'.json'),describe(result));
      for(const ext of ['.mp4','.json'])await rename(join(staging,name+ext),join(exports,name+ext));
      console.log(name,result);
      return result;
    });
  } finally {await rm(staging,{recursive:true,force:true});}
}
