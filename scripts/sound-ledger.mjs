// Run from the repository root. Only --write updates the reviewed byte pins.
// Source notices name the contributors. Seconds refer to the distributed mix,
// never to the upstream master unless a detailed Foley layer supplies the offset.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const ledgerPath='assets/sfx/foley/stock.json';
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sources=new Map();
const files=new Map();
const licenseUrls={
 'CC0-1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
 'CC-BY-3.0':'https://creativecommons.org/licenses/by/3.0/',
 'CC-BY-4.0':'https://creativecommons.org/licenses/by/4.0/',
 'MIT':'LICENSE',
 'project-original':'ASSETS.md',
 'project-mix':'docs/NOVEMBER_CANCELLED.md',
};
function source(author,page,license='CC0-1.0',method='unknown'){
 assert(author&&page&&Object.hasOwn(licenseUrls,license),JSON.stringify({author,page,license}));
 const key=author+'|'+page+'|'+license;
 if(!sources.has(key))sources.set(key,{author,page,license,licenseUrl:licenseUrls[license],method});
 return key;
}
const ext=(author,id,license)=>source(author,`https://freesound.org/people/${author}/sounds/${id}/`,license);
const synth=(recipe,license='project-original')=>source('Curio Motion',recipe,license,'synthesized');
function put(file,credit,notice,expected,seconds){
 assert(!files.has(file),'Duplicate audio '+file);
 assert(existsSync(notice),notice);
 const bytes=readFileSync(join('public',file));
 const sha256=digest(bytes);
 if(expected)assert.equal(sha256,expected,file);
 const list=Array.isArray(credit)?credit:[credit];
 assert(list.length&&list.every(key=>sources.has(key)),file);
 if(file.endsWith('.wav')){
  assert.equal(bytes.toString('ascii',8,12),'WAVE',file);
  let byteRate=0,size=0;
  for(let i=12;i+8<=bytes.length;){
   const kind=bytes.toString('ascii',i,i+4),length=bytes.readUInt32LE(i+4);
   if(kind==='fmt ')byteRate=bytes.readUInt32LE(i+16);
   if(kind==='data')size=length;
   i+=8+length+(length%2);
  }
  seconds=size/byteRate;
 }
 assert(Number.isFinite(seconds)&&seconds>0,file+' duration');
 files.set(file,{file,seconds,sha256,notice,sources:list});
}
function from(original,hash){
 const base=files.get(original);
 assert(base,'No parent credit for '+original);
 if(hash)assert.equal(base.sha256,hash,original);
 return base.sources;
}
const prefix='audio/sfx/';
const catalog=json('public/audio/sfx/catalog.json');
for(const a of catalog.entries){
 const license=a.licenseAsDistributed.split(/[; ]/)[0];
 const notice=a.materialLicenseNotice??'public/audio/sfx/CREDITS.md';
 if(a.materialLicenseNoticeSha256)assert.equal(digest(readFileSync(notice)),a.materialLicenseNoticeSha256,notice);
 put(a.staticFilePath,source([a.compiler,...a.authors].filter(Boolean).join(', '),a.sourcePage,license),
  notice,a.sha256,a.durationSeconds);
}
for(let i=0;i<9;i++){
 const orig=prefix+'footsteps/tile/'+i+'.ogg';
 put(orig.replace('.ogg','.wav'),from(orig),files.get(orig).notice);
}
const story=json('public/audio/sfx/story/catalog.json');
for(const a of story.assets){
 const item=story.sources.find(x=>x.id===a.sourceId);
 put(a.file,source(item.author,item.page,item.license),'public/audio/sfx/story/CREDITS.md',a.sha256);
}
const synthetic=json('public/audio/human-chair/provenance.json');
for(const a of synthetic.assets)put('audio/human-chair/'+a.file,synth('public/audio/human-chair/provenance.json'),
 'public/audio/human-chair/provenance.json',a.sha256);
put('audio/november-cancelled/english.flac',source('CurioWorks · Kokoro voices','docs/NOVEMBER_CANCELLED.md','project-mix'),
 'docs/NOVEMBER_CANCELLED.md',null,50);
const material='assets/sfx/material-study/README.md';
const stage=json('src/examples/sound-stage-catalog.json'),mix=json('src/examples/sound-mix-catalog.json');
for(const a of Object.values(stage.recordings)){
 const item=stage.sources[a.source];
 put(a.file,source(item.author,item.page,item.license),material,a.sha256);
}
for(const a of [...Object.values(mix.recorded),...Object.values(mix.designed)]){
 let credit;
 if(a.sourcePage){
  assert.equal(digest(readFileSync(a.sourceFile)),a.sourceSha256,a.sourceFile);
  credit=source(a.sourceCreator,a.sourcePage,a.license);
 }else if(a.sourceFile)credit=from(a.sourceFile,a.sourceSha256);
 else{
  assert(a.recipe,a.id);
  credit=synth('assets/sfx/material-study/prepare_mix.py');
 }
 put(a.file,credit,material,a.sha256);
}
function pack(dir,entries){
 for(const [names,credit] of entries)
  for(const name of names.split(' '))put(prefix+dir+'/'+name+'.wav',credit,'public/'+prefix+dir.split('/')[0]+'/CREDITS.md');
}
pack('small-hours',[['curiosity last-light dew glass pop pearl skip spark leaf strain oak rush',synth('scripts/compose-small-hours.mjs')]]);
pack('case-transfer',[
 ['glove-carry glove-grip glove-load',from(prefix+'courier/bag-leather-flex.wav')],
 ['metal-on-wood',ext('BathroomCrooner',242548,'CC-BY-4.0')],
]);
pack('craft-yard',[
 ['saw-1 saw-2',ext('RdmnPrd',841708)],['spit-1 spit-2',ext('KVV_Audio',715478)],
 ['stone-step-1 stone-step-2 stone-step-3 stone-step-4 stone-step-5 stone-step-6',ext('SiriusS19YT',868548)],
]);
pack('stone-yard',[
 ['strike-1 strike-2',ext('Shamewap',389692)],['chips-1 chips-2',ext('Sheyvan',569740)],
 ['strike-steel-1 strike-steel-2',[ext('achats57',812116),ext('petebuchwald',351312)]],
]);
pack('yard-crane',[
 ['yard-air',ext('ahriik',481964)],['hoist-empty',ext('cartoonrob',327900)],['hoist-loaded',ext('zaphod1984',186731)],
 ['trolley',ext('onursamli',846904)],['pallet',ext('1urker',456977)],
]);
pack('river-sampling',[
 ['shore-bed backwash swash',ext('Alex_hears_things',352356)],['shore',ext('TRP',577323)],['stream',ext('lsedelmeier',726379)],
 ['seat',ext('BenjaminNelan',410363)],['signal',synth('assets/sfx/river-sampling/prepare.py')],
]);
pack('rain-station',[
 ['canopy-rain',ext('Andron827',142936)],['train-departure',ext('C-V',528427)],['card-tap',ext('honeybunny_',588325)],
]);
pack('voice-mix',[['look-out',ext('unfa',187359)],['yard-score',synth('assets/sfx/voice-mix/compose-bed.py','MIT')]]);
pack('window-gust',[['natural-wind wind',ext('TRP',574556)],['foliage',ext('Borgory',751473)]]);
const courier=name=>from(prefix+'courier/'+name+'.wav');
pack('chart-foley',[
 ['ratchet-four ratchet-eight leader',courier('wood-desk-touch')],['title',courier('paper-soft-brush')],
 ['stop',courier('wood-table-touch')],['axes',courier('paper-finger-pass')],
 ['cards',[...courier('envelope-desk-slide'),...courier('paper-finger-pass')]],
]);
pack('chart-foley/choices',[
 ['bubble pluck',synth('assets/sfx/material-study/prepare_mix.py')],['wood',courier('wood-desk-touch')],
 ['pickup',courier('paper-pickup-note')],['turn',courier('paper-turn-book')],['slide',courier('envelope-desk-slide')],
 ['pass',courier('paper-finger-pass')],['brush',courier('paper-soft-brush')],['tap',from(prefix+'rain-station/card-tap.wav')],
]);
for(const a of json('assets/sfx/foley/flight.json')){
 put(prefix+'lantern-flight/'+a.id+'.wav',source(a.author,a.page,'CC0-1.0','recorded'),'public/audio/sfx/lantern-flight/CREDITS.md',a.sha256);
}
pack('chime-bench',[['sol la do re mi sol-high la-high',synth('scripts/compose-chimes.mjs','MIT')]]);
const inventory=readdirSync('public/audio',{recursive:true})
 .filter(f=>/\.(?:wav|ogg|mp3|m4a|flac|aac)$/i.test(f)).map(f=>'audio/'+f.replaceAll('\\','/')).sort();
assert.deepEqual([...files.keys()].sort(),inventory,'Missing notice or unregistered public audio');
const keys=[...sources.keys()];
const stock={version:1,sources:[...sources.values()],files:inventory.map(file=>{
 const a=files.get(file);return {...a,sources:a.sources.map(key=>keys.indexOf(key))};
})};
if(process.argv.includes('--write'))writeFileSync(ledgerPath,JSON.stringify(stock,null,2)+'\n');
else assert.deepEqual(json(ledgerPath),stock,'Sound bytes or notices changed. Inspect before updating the ledger.');
console.log('Audio inventory verified · '+inventory.length+' delivered files · '+keys.length+' credits');
