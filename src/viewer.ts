import {files,load} from 'virtual:curio-example-code';
import {exampleChoice,previewFrame,previewRenderer} from './example-choice';
import {examples} from './examples/metadata';
import {exercises} from './examples/exercises';

const element=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const query=new URLSearchParams(location.search);
const key=query.has('example')?exampleChoice(location.search):'lantern-flight';
const scene=examples[key], keys=Object.keys(examples);
const {width,height,durationInFrames:duration,fps}=scene.settings;
const last=duration-1;
const exercise=exercises[key];
const pairs:Partial<Record<keyof typeof examples,[keyof typeof examples,string]>>={
 'case-transfer-heavy':['case-transfer-light','Compare empty'],
 'case-transfer-light':['case-transfer-heavy','Compare loaded'],
 'window-turn':['window-turn-side','Side view'],
 'window-turn-side':['window-turn','Front view'],
};
const pair=pairs[key];
if(pair)element('#compare').textContent=pair[1]+' ↔';
const catalog=element<HTMLDialogElement>('#catalog'),filter=element<HTMLInputElement>('#filter');
element('#count').textContent=String(keys.length);
element('#index').textContent=`Scene ${String(keys.indexOf(key)+1).padStart(2,'0')}`;
element('#title').textContent=scene.title;
document.title=scene.title+' · Curio Motion';
element('#description').textContent=scene.description;
element('#format').textContent=`${width}×${height} · ${fps} fps · ${+(duration/fps).toFixed(2)} s`;
function link(id:string,href:string|null){
 const a=element<HTMLAnchorElement>('#'+id);a.hidden=!href;
 if(href)a.href=href;
}
element('#player').textContent='audio' in scene&&scene.audio?'Play with sound ↗':'Remotion Player ↗';
link('film',scene.film);
link('ref',scene.reference);

function list(){
 const items=element('#items'),text=filter.value.trim().toLocaleLowerCase();
 items.replaceChildren();
 for(const [id,example] of Object.entries(examples)){
  if(![id,example.title,...(files[id]??[])].join(' ').toLocaleLowerCase().includes(text))continue;
  const a=document.createElement('a'),caption=document.createElement('small');
  a.href='viewer.html?example='+encodeURIComponent(id);
  if(id===key)a.setAttribute('aria-current','page');
  a.textContent=example.title;
  caption.textContent=id;
  a.append(caption);items.append(a);
 }
 if(!items.childElementCount)items.textContent='No matching scenes.';
}
filter.oninput=list;
element('#library').onclick=()=>{pause();list();catalog.showModal();filter.select();};
filter.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();element<HTMLAnchorElement>('#items a')?.click();}
};
catalog.onclick=e=>{if(e.target===catalog)catalog.close();};

const file=element<HTMLSelectElement>('#file'),code=element('code'),scroll=element('pre');
const copy=element<HTMLButtonElement>('#copy'),paths=files[key]??[];
let current='';
async function showFile(path:string){
 if(!paths.includes(path))return;
 file.value=path;
 element('#path').textContent='src/examples/'+path;
 copy.textContent='Copy';copy.disabled=true;
 try{
  const value=await load[path]();
  if(file.value!==path)return;
  current=value;
  let focus:HTMLElement|undefined;
  const fragment=document.createDocumentFragment();
  for(const text of value.split('\n')){
   const span=document.createElement('span');
   span.textContent=text;
   if(!focus&&exercise?.file===path&&text.includes(exercise.match)){
    span.className='focus';focus=span;
   }
   fragment.append(span);
  }
  code.replaceChildren(fragment);
  scroll.scrollTop=focus?focus.offsetTop-code.offsetTop-70:0;
  scroll.scrollLeft=0;copy.disabled=false;
 }catch{if(file.value===path)code.textContent='Could not load the source. Reload to try again.';}
}
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(current);copy.textContent='Copied';}
 catch{copy.textContent='Select code';const range=document.createRange();range.selectNodeContents(code);
 const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);}
};
const firstFile=exercise?.file??paths[0];
if(paths.length){
 // Shared sets may contain several files named motion.ts or sound.tsx.
 const names=paths.map(path=>path.split('/').pop()!);
 for(const [i,path] of paths.entries()){
  const name=names[i];
  file.add(new Option(names.indexOf(name)===names.lastIndexOf(name)?name:path,path));
 }
 file.onchange=()=>{void showFile(file.value);bookmark();};
 const requested=query.get('source');
 void showFile(requested&&paths.includes(requested)?requested:firstFile);
}else{
 element('.filebar').hidden=true;scroll.hidden=true;
 element('#path').textContent='Film only · No editable source is included.';
}
const counter=element('#counter'), play=element<HTMLButtonElement>('#play'),seek=element<HTMLInputElement>('#seek');
const host=element('#canvas'),status=element('#status');
host.style.setProperty('--ratio',String(width/height));
let frame=0,playing=false,tick=0,draw:((f:number)=>unknown)|undefined;
seek.max=String(last);
// A source save can reload Vite. Keep the stopped frame and the selected
// module shareable without filling history on every tick of playback.
let pending=0;
function bookmark(){
 clearTimeout(pending);
 const url=new URL(location.href);
 url.searchParams.set('example',key);
 url.searchParams.set('frame',String(frame));
 if(file.value&&file.value!==firstFile)url.searchParams.set('source',file.value);
 else url.searchParams.delete('source');
 if(url.href!==location.href)history.replaceState(history.state,'',url);
}
function seekTo(n:number){
 frame=Math.min(last,Math.max(0,Math.round(n)));
 seek.value=String(frame);counter.textContent=String(frame).padStart(3,'0')+' / '+last;
 const search='?example='+key+'&frame='+frame;
 link('player','player.html'+search);
 link('direct','index.html'+search);
 if(pair)link('compare','viewer.html?example='+pair[0]+'&frame='+frame);
 draw?.(frame);
}
function pause(){
 const wasPlaying=playing;
 playing=false;cancelAnimationFrame(tick);
 if(wasPlaying)bookmark();
 play.setAttribute('aria-label','Play');
 element('#play path').setAttribute('d','M4 2L18 10 4 18Z');
}
function toggle(){
 if(playing)return pause();
 if(!draw)return;
 if(frame===last)seekTo(0);
 clearTimeout(pending);
 playing=true;
 play.setAttribute('aria-label','Pause');
 element('#play path').setAttribute('d','M4 2H8V18H4Z M12 2H16V18H12Z');
 const start=performance.now(),from=frame;
 const run=(time:number)=>{
  if(!playing)return;
  const target=from+Math.floor(Math.max(0,time-start)*fps/1000);
  if(target!==frame)seekTo(target);
  if(target>=last)pause();
  else tick=requestAnimationFrame(run);
 };
 tick=requestAnimationFrame(run);
}
function step(n:number){
 pause();seekTo(frame+n);
 clearTimeout(pending);pending=window.setTimeout(bookmark,80);
}
play.onclick=toggle;
element('#prev').onclick=()=>step(-1);
element('#next').onclick=()=>step(1);
seek.oninput=()=>{pause();seekTo(seek.valueAsNumber);};
seek.onchange=bookmark;
document.onkeydown=e=>{
 if(catalog.open||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement)return;
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();toggle();}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();step(e.code==='ArrowRight'?1:-1);}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
if(exercise&&paths.includes(exercise.file)){
 element('#exercise').hidden=false;
 element('#exercise p').textContent=exercise.text;
 element('#jump').textContent='Inspect frame '+exercise.frame+' →';
 element('#jump').onclick=()=>{pause();seekTo(exercise.frame);void showFile(exercise.file);bookmark();};
}
seekTo(previewFrame(location.search,duration));
try{
 const {scenes}=await import('./examples/scenes');
 const stage=await scenes[key].createStage(host,previewRenderer(location.search));
 draw=stage.draw;
 seekTo(frame);play.disabled=false;status.hidden=true;
 window.addEventListener('pagehide',e=>{pause();if(!e.persisted)stage.destroy();});
}catch{
 status.textContent=scene.film?'Live preview unavailable. Open the film below.':'Preview unavailable. Check WebGL or open the Player.';
}
