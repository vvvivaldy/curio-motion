// Decode the files the viewer receives. Do not infer frame identity from PTS
// alone. A restart of the video layer or duplicated sound must be observable.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {root,probe,checksum,describe,json} from './files.mjs';
import {findTool} from '../tools.mjs';
import {key} from './render.mjs';

function decode(file,...args) {
  return execFileSync(findTool('ffmpeg'),['-v','error','-xerror','-i',file,...args,'pipe:1'],
    {maxBuffer:32*1024*1024});
}

function picture(file,kind) {
  const {streams}=probe(file);
  assert.equal(streams.length,2);
  const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
  const width=kind==='proxy'?640:1280,frames=kind==='movie'?288:168;
  assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,v.r_frame_rate,Number(v.nb_frames)],
    ['h264',width,width*9/16,'24/1','24/1',frames]);
  assert.deepEqual([a.codec_name,Number(a.sample_rate),a.channels],['aac',48000,2]);
  assert.ok(Math.abs(Number(v.duration)-frames/24)<.0001);
  assert.ok(Math.abs(Number(a.duration)-frames/24)<1/24);
  const slate=decode(file,'-frames:v','168','-vf','scale=1280:720,crop=256:96:0:0,format=gray','-f','rawvideo');
  assert.equal(slate.length,168*256*96);
  const flashes=[],ordinals=[];
  for(let f=0;f<168;f++) {
    const cell=x=>slate[256*(f*96+60)+x];
    let number=0;
    for(let i=0;i<8;i++)if(cell(123+i*15)>145) number|=1<<i;
    assert.equal(number,f,'Video discontinuity at '+f+' in '+kind);
    if(cell(246)>210)flashes.push(f);
    ordinals.push(number);
  }
  assert.deepEqual(flashes,[72]);
  return {width,frames,flashes,ordinals,color:v.color_space,video:v.duration,audio:a.duration};
}

function pcm(file){
  const b=decode(file,'-map','0:a:0','-ac','1','-ar','48000','-f','f32le');
  return new Float32Array(b.buffer,b.byteOffset,b.length/4);
}
function tone(samples,start,hz,length){
  let x=0,y=0;
  for(let j=0;j<length;j++){
    const angle=2*Math.PI*hz*j/48000;
    x+=samples[start+j]*Math.cos(angle);y+=samples[start+j]*Math.sin(angle);
  }
  return 2*Math.hypot(x,y)/length;
}
function audio(file,master){
  const samples=pcm(file);
  const test=tone(samples,144000,880,3840);
  if(!master) {
    const attack=samples.findIndex(x=>Math.abs(x)>.02)/2000;
    assert.ok(Math.abs(attack-72)<1 && test>.12);
    return {attack,tone880:test};
  }
  const windows=[];
  for(let i=142000;i<146000;i+=120)windows.push({level:tone(samples,i,2730,240),frame:i/2000});
  const peak=windows.reduce((a,b)=>a.level>b.level?a:b);
  const n=Math.min(master.length,samples.length);
  let dot=0,power=0,reference=0,abs=0;
  for(let i=0;i<n;i++){
    dot+=samples[i]*master[i];
    power+=samples[i]**2;
    reference+=master[i]**2;
    abs=Math.max(abs,Math.abs(samples[i]));
  }
  const correlation=dot/Math.sqrt(power*reference),gain=Math.sqrt(power/reference);
  assert.ok(Math.abs(peak.frame-72)<=1 && peak.level>.08,'Missing pass on frame 72');
  assert.ok(test<.012,'880 Hz tone leaked into mix');
  assert.ok(correlation>.98 && Math.abs(gain-1)<.05 && abs<1,'Unexpected mix, gain or clipping');
  return {attack:peak.frame,impulse:peak.level,tone880:test,correlation,gain,abs};
}

// Inspect the dark enamel belt below the two bright rings. An empty texture
// would show the warm sky or window here. Inspect the bookend separately.
function detail(file) {
  const bytes=decode(file,'-vf','scale=160:90,format=rgb24','-f','rawvideo');
  const stride=160*90*3;
  assert.equal(bytes.length,288*stride);
  const belt=[];
  for(let f=168;f<264;f++){
    let dark=0;
    for(let y=34;y<62;y++)for(let x=57;x<103;x++){
      const i=f*stride+(y*160+x)*3;
      if(bytes[i]<45 && bytes[i+1]<95 && bytes[i+2]>bytes[i]+20) dark++;
    }
    assert.ok(dark>85,'Empty top at '+f);
    belt.push(dark);
  }
  const average=f=>bytes.subarray(f*stride,(f+1)*stride).reduce((s,n)=>s+n,0)/stride;
  const fade=Array.from({length:14},(_,i)=>average(274+i));
  assert.ok(fade[0]>35 && fade.at(-1)<2 && fade.every((v,i)=>!i || v<=fade[i-1]+.4));
  return {minimumBelt:Math.min(...belt),fade};
}

export async function verify(options) {
  const name=key(options),prefix=join(root,'exports',name);
  const edit=json(join(root,'edit.json')),receipt=json(prefix+'.json');
  const file=prefix+'.mp4';
  assert.equal(receipt.outputSha256,checksum(file));
  for(const row of edit.media)assert.equal(checksum(join(root,row.name)),row.sha256);
  const {plate,mix}=edit.tracks;
  const selected=options.proxy?plate.proxy:plate.input;
  assert.deepEqual(receipt.inputs,{[selected]:checksum(join(root,selected)),[mix.input]:checksum(join(root,mix.input))});
  const report={name,source:receipt.sourceSha256,output:receipt.outputSha256,selected};
  for(const [kind,input] of [['original',plate.input],['proxy',plate.proxy],['movie',null]]){
    const path=input?join(root,input):file;
    report[kind]={picture:picture(path,kind),sound:audio(path,input?null:pcm(join(root,mix.input)))};
  }
  report.detail=detail(file);
  await writeFile(prefix+'.checks.json',describe(report));
  console.log('PASS',name,report.detail.minimumBelt,report.movie.sound);
}
