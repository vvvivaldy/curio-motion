import {parseArgs} from 'node:util';
import {mkdir,writeFile,readFile,mkdtemp,rm,rename,copyFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {observeRenderer,rendererInput,environment} from './lib/render-environment.mjs';
import {selectComposition,renderFrames,renderMedia} from '@remotion/renderer';
import {findTool,verifyFfmpeg} from './tools.mjs';
import {stages,digest,json,projectPath,loadPlan,sampleFrames,ffmpegFrameSelection,checkDelivery,criterionId,criterionText,needsIndependentReview} from './lib/authoring.mjs';
import {captureDiagnostics} from './lib/diagnostics.mjs';
import {resolveReferenceComparisons} from './lib/reference-timeline.mjs';
const {values}=parseArgs({options:{
  scan:{type:'string'},cuts:{type:'string'},exclude:{type:'string'},top:{type:'string'},out:{type:'string'},
  plan:{type:'string'},stage:{type:'string'},film:{type:'string'},receipt:{type:'string'},check:{type:'boolean'}}});
if(values.scan!==undefined) {
  if(!values.scan||values.plan||values.stage||values.film||values.receipt||values.check)throw Error('Use --scan MP4 independently of authoring passes');
  const {scanFilm}=await import('./lib/scan-film.mjs');
  const {folder,report}=await scanFilm(values);
  console.log(JSON.stringify({report:join(folder,'report.json'),frames:report.frames,
    inspect:report.inspect.map(p=>p.frame),flashes:report.flashes.length,fades:report.fades.length}));
  process.exit(0);
}
if(['cuts','exclude','top','out'].some(k=>values[k]!==undefined))throw Error('Scan options require --scan MP4');
if(!values.plan)throw Error('Use --plan authoring/<example>.json and --stage model|blocking|motion|final|drafts|all, or --check');
const loaded=await loadPlan(values.plan),{plan}=loaded;
const folder=`qa/authoring/${plan.id}`;
if(values.check) {
  const result=await checkDelivery(loaded,folder);
  await writeFile(`${folder}/delivery.json`,JSON.stringify(result,null,2));
  console.log('PASS',plan.id,'four current captures, artifact hashes and recorded visual reviews');
  process.exit(0);
}
const selected=values.stage==='all'?stages:values.stage==='drafts'?stages.slice(0,3):[values.stage];
if(selected.some(s=>!stages.includes(s)))throw Error('Unknown/missing stage');
const comparisons=await resolveReferenceComparisons(plan,loaded.references);
let receipt;
const inputProps=rendererInput();
if(selected.includes('final')) {
  if(!values.film||!values.receipt)throw Error('Final requires --film <official MP4> --receipt <render JSON>');
  receipt=await json(projectPath(values.receipt));
  if(!receipt.renderer?.actual || (inputProps.renderer && inputProps.renderer!==receipt.renderer.actual))
    throw Error('Final receipt needs the same observed renderer as the review');
  inputProps.renderer=receipt.renderer.actual;
  if(receipt.method!=='official @remotion/renderer renderMedia'||receipt.composition!==plan.composition||
    receipt.sourceSha256!==loaded.source.sha256||receipt.outputSha256!==digest(await readFile(projectPath(values.film)))||receipt.pageErrors.length)
    throw Error('Film receipt is stale, mismatched or has browser errors; rerun npm run render');
  for(const [key,receiptKey] of Object.entries({width:'width',height:'height',fps:'fps',durationInFrames:'frames'}))
    if(plan.settings[key]!==receipt[receiptKey])throw Error('Film timebase does not match plan');
}
const browserExecutable=findTool('chrome'),temporary=await mkdtemp(join(tmpdir(),'curio-review-'));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const frameName=frame=>`f${String(frame).padStart(6,'0')}.png`;
const referenceFrameName=(id,frame)=>`reference-frames/${id}-${frameName(frame)}`;
const renderReferenceMedia=ref=>{
  const uri=`data:${esc(ref.mediaType)};base64,${ref.bytes.toString('base64')}`;
  return ref.mediaType.startsWith('video/')?`<video class="ref" controls preload="metadata" src="${uri}"></video>`:
    `<img class="ref" src="${uri}" alt="${esc(ref.role??'Whole reference')}">`;
};
async function pairedReferenceMarkup(dir,stageFrames) {
  const pairs=comparisons.filter(item=>stageFrames.includes(item.targetFrame));
  if(!pairs.length)return {markup:'',files:[]};
  const files=['reference-comparisons.json'];
  const byId=new Map(loaded.references.map(ref=>[ref.id,ref]));
  await writeFile(`${dir}/${files[0]}`,JSON.stringify(pairs,null,2));
  const videos=loaded.references.filter(ref=>pairs.some(item=>item.referenceId===ref.id&&item.sourceFrame!==undefined));
  if(videos.length) {
    const ffmpeg=findTool('ffmpeg');verifyFfmpeg(ffmpeg);
    await mkdir(`${dir}/reference-frames`,{recursive:true});
    for(const ref of videos) {
      const selected=[...new Set(pairs.filter(item=>item.referenceId===ref.id&&item.sourceFrame!==undefined)
        .map(item=>item.sourceFrame))].sort((a,b)=>a-b);
      execFileSync(ffmpeg,['-v','error','-i',ref.file,'-map','0:v:0','-vf',`select=${ffmpegFrameSelection(selected)}`,
        '-fps_mode','vfr','-start_number','0',`${dir}/reference-frames/${ref.id}-decoded-%06d.png`],{stdio:'inherit'});
      for(const [index,frame] of selected.entries()) {
        const path=referenceFrameName(ref.id,frame);
        await rename(`${dir}/reference-frames/${ref.id}-decoded-${String(index).padStart(6,'0')}.png`,`${dir}/${path}`);
        files.push(path);
      }
    }
  }
  const markup=pairs.map(item=>{
    const ref=byId.get(item.referenceId);
    const timing=item.sourceTiming==='presentation'?`f${item.sourceFrame} · ${item.sourceSeconds.toFixed(6)} s`:
      item.sourceTiming==='still'?'Still image':`Source time unknown · ${esc(item.sourceTimeUnknown)}`;
    const source=item.sourceFrame!==undefined?`<img src="${referenceFrameName(ref.id,item.sourceFrame)}" alt="Source frame ${item.sourceFrame}">`:
      item.sourceTiming==='still'?renderReferenceMedia(ref):`<a href="#reference-${ref.id}">Open whole reference</a>`;
    return `<article><h3>${esc(ref.role??ref.id)} · f${item.targetFrame}</h3><div class="pair"><figure>${source}<figcaption>${timing}${item.shot?` · ${esc(item.shot)}`:''}</figcaption></figure>
      <figure><img src="frames/${frameName(item.targetFrame)}" alt="Target frame ${item.targetFrame}"><figcaption>Curio f${item.targetFrame} · ${item.targetSeconds.toFixed(6)} s</figcaption></figure></div>
      <p>${esc(item.observation)}</p><p><strong>Transfer</strong> ${esc(item.transfer)}</p></article>`;
  }).join('');
  return {markup:`<h2>Reference comparisons</h2>${markup}`,files};
}
let serveUrl,composition;
const machine=environment(browserExecutable);
try {
  await mkdir(folder,{recursive:true});
  if(selected.some(s=>s!=='final')) {
    serveUrl=await bundle({entryPoint:resolve('src/remotion/Root.tsx'),outDir:join(temporary,'bundle')});
    composition=await selectComposition({serveUrl,browserExecutable,inputProps,id:plan.composition,chromiumOptions:{gl:'swangle'},
      onBrowserDownload:()=>{throw Error('Browser download disabled. Set CHROME_PATH.');}});
    for(const key of ['width','height','fps','durationInFrames'])if(composition[key]!==plan.settings[key])throw Error('Plan differs from real composition');
  }
  for(const stage of selected) {
    const frames=sampleFrames(plan,stage),run=`${stage}-${new Date().toISOString().replace(/[^0-9]/g,'')}-${loaded.identity.slice(0,8)}`;
    const dir=`${folder}/${run}`;await mkdir(`${dir}/frames`,{recursive:true});
    const errors=[];
    const observed=observeRenderer(inputProps.renderer,errors);
    let previewRenderer;
    const options={serveUrl,browserExecutable,composition,inputProps,chromiumOptions:{gl:'swangle'},concurrency:1,
      onBrowserDownload:()=>{throw Error('Browser download disabled. Set CHROME_PATH.');},
      onBrowserLog:observed.onBrowserLog};
    if(stage==='final') {
      const ffmpeg=findTool('ffmpeg');verifyFfmpeg(ffmpeg);
      execFileSync(ffmpeg,['-v','error','-i',projectPath(values.film),'-vf',`select=${ffmpegFrameSelection(frames)}`,
        '-fps_mode','vfr','-start_number','0',`${dir}/frames/decoded-%06d.png`],{stdio:'inherit'});
      for(const [i,frame] of frames.entries())await rename(`${dir}/frames/decoded-${String(i).padStart(6,'0')}.png`,`${dir}/frames/f${String(frame).padStart(6,'0')}.png`);
      await copyFile(projectPath(values.film),`${dir}/preview.mp4`);
      await copyFile(projectPath(values.receipt),`${dir}/render-receipt.json`);
    } else {
      await renderFrames({...options,frames,outputDir:null,imageFormat:'png',onStart:()=>{},onFrameUpdate:()=>{},
        onFrameBuffer:async(buffer,frame)=>{await writeFile(`${dir}/frames/f${String(frame).padStart(6,'0')}.png`,buffer);}});
      if(stage==='motion') {
        const preview=observeRenderer(observed.result().actual,errors);
        await renderMedia({...options,onBrowserLog:preview.onBrowserLog,codec:'h264',crf:20,pixelFormat:'yuv420p',imageFormat:'png',scale:.5,
          outputLocation:resolve(dir+'/preview.mp4')});
        previewRenderer=preview.result();
      }
    }
    if(errors.length)throw Error(`Browser errors: ${errors.join('; ')}`);
    if((await loadPlan(values.plan)).identity!==loaded.identity)throw Error('Source/input/plan changed during capture; discard this incomplete run and recapture');
    const diagnostics=plan.version===2?captureDiagnostics(plan,stage,loaded.source,frames):null;
    if(diagnostics)await writeFile(`${dir}/diagnostics.json`,JSON.stringify(diagnostics,null,2));
    const diagnosticMarkup=diagnostics?`<h2>Authored geometry diagnostics</h2><p>${esc(diagnostics.method)}. Source: <code>${esc(diagnostics.sourceSha256)}</code></p>${diagnostics.results.length?`<table><thead><tr><th>Relation</th><th>Frame</th><th>Status</th><th>Observation</th></tr></thead><tbody>${diagnostics.results.map(r=>`<tr><td>${esc(r.relation)}</td><td><a href="frames/f${String(r.frame).padStart(6,'0')}.png">f${r.frame}</a></td><td>${esc(r.status)}</td><td>${esc(r.message)}</td></tr>`).join('')}</tbody></table>`:'<p>No geometry relations declared; visual inspection is still required.</p>'}`:'';
    const referenceMarkup=loaded.references.map(ref=>`<figure id="reference-${ref.id}">${renderReferenceMedia(ref)}
      <figcaption>${esc([ref.role,ref.provenance].filter(Boolean).join(' · ')||'Whole reference')}</figcaption></figure>`).join('');
    const paired=await pairedReferenceMarkup(dir,frames);
    const cards=frames.map(frame=>`<figure><img src="frames/f${String(frame).padStart(6,'0')}.png"><figcaption>f${frame} · ${(frame/plan.settings.fps).toFixed(3)}s — ${esc(plan.stages[stage].samples.filter(s=>Math.abs(s.frame-frame)<=(s.radius??0)).map(s=>s.label).join('; '))}</figcaption></figure>`).join('');
    await writeFile(`${dir}/report.html`,`<!doctype html><meta charset="utf-8"><title>${esc(plan.id)} / ${stage}</title><style>body{background:#f7f2e6;color:#263f46;font:16px system-ui;margin:24px}img,video{max-width:100%}.ref{max-height:440px}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:0}figcaption{padding:8px}li{margin:8px}code{overflow-wrap:anywhere}@media(max-width:800px){section,.pair{grid-template-columns:1fr}}</style><h1>${esc(plan.id)} / ${stage}</h1><p>Whole reference → authored source → actual ${stage==='final'?'decoded MP4':'Remotion'} frames. Visual review pending.</p><code>${loaded.identity}</code><div class="pair">${referenceMarkup}</div>${paired.markup}<h2>Review criteria</h2><ul>${plan.stages[stage].criteria.map(c=>`<li>${typeof c==='string'?'':`<strong>${esc(c.id)} · ${c.required?'required':'optional'}</strong> — `}${esc(criterionText(c))}${typeof c==='string'?'':`<br>Inspect frames: ${c.frames.map(f=>`<a href="frames/f${String(f).padStart(6,'0')}.png">f${f}</a>`).join(', ')}${c.relations?.length?` · relations: ${c.relations.map(esc).join(', ')}`:''}`}</li>`).join('')}</ul>${['motion','final'].includes(stage)?'<video controls loop src="preview.mp4"></video><p>Inspect at normal speed and 0.5× in your player.</p>':''}${diagnosticMarkup}<section>${cards}</section>`);
    const names=[...(plan.version===2?['diagnostics.json']:[]),...frames.map(f=>`frames/f${String(f).padStart(6,'0')}.png`),'report.html',...paired.files,...(['motion','final'].includes(stage)?['preview.mp4']:[]),...(stage==='final'?['render-receipt.json']:[])];
    const artifacts=await Promise.all(names.map(async path=>({path,sha256:digest(await readFile(`${dir}/${path}`))})));
    if((await loadPlan(values.plan)).identity!==loaded.identity)throw Error('Source/input/plan changed during diagnostics; recapture');
    const renderer=stage==='final' ? receipt.renderer : observed.result();
    const capture={version:2,renderer,previewRenderer,environment:stage==='final'?receipt.environment:machine,planVersion:plan.version,qa:loaded.qa,stage,identity:loaded.identity,source:loaded.source,plan:values.plan,input:plan.input,
      createdAt:new Date().toISOString(),method:stage==='final'?'Decoded official renderMedia MP4':'Official @remotion/renderer renderFrames',
      settings:plan.settings,frames,criteria:plan.stages[stage].criteria,artifacts,pageErrors:errors,platform:process.platform};
    const captureBytes=JSON.stringify(capture,null,2);await writeFile(`${dir}/capture.json`,captureBytes);
    const pendingReview={captureSha256:digest(captureBytes),decision:'pending',reviewer:'',notes:'',
      checks:capture.criteria.map(c=>({criterion:criterionId(c),verdict:'pending',notes:'',...(plan.version===2?{frames:[]}: {})})),playback:{normal:false,slow:false},issues:[]};
    await writeFile(`${dir}/review.json`,JSON.stringify(pendingReview,null,2));
    if(needsIndependentReview(plan,stage))await writeFile(`${dir}/independent-review.json`,JSON.stringify({...pendingReview,
      role:'independent',authorReviewSha256:'',playback:{...pendingReview.playback,notes:''}},null,2));
    let latest={};try{latest=await json(`${folder}/latest.json`);}catch(e){if(e.code!=='ENOENT')throw e;}
    latest[stage]=run;await writeFile(`${folder}/latest.json`,JSON.stringify(latest,null,2));
    console.log(stage,frames.length,'frames →',`${dir}/report.html`,'(visual review pending)');
  }
} finally {await rm(temporary,{recursive:true,force:true});}
