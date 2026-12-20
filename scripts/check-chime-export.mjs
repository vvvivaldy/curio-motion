// Run against the encoded MP4, not the score or source WAVs.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const input=process.argv[2] ?? 'outputs/chime-bench.mp4';
const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-print_format','json',input]));
const video=streams.find(s=>s.codec_type==='video');
assert.deepEqual([video.width,video.height,video.avg_frame_rate,Number(video.nb_frames)],[960,540,'24/1',72]);
assert.deepEqual(streams.filter(s=>s.codec_type==='audio').map(s=>s.codec_name),['aac']);
function decode(...options){
  return execFileSync('ffmpeg',['-v','error','-i',input,...options,'pipe:1'],{maxBuffer:2**21});
}
const luma=decode('-map','0:v:0','-vf','crop=8:8:60:450,scale=1:1:flags=area','-pix_fmt','gray','-f','rawvideo');
const markers=[...luma.keys()].filter(i=>luma[i]>205);
assert.equal(luma.length,72);
assert.deepEqual(markers,[0,12,24,36,48,60,71]);
const rate=48000, spf=rate/24;
const raw=decode('-map','0:a:0','-ac','1','-ar',String(rate),'-f','f32le');
const pcm=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4);
function rms(a,b) {
  const samples=pcm.subarray(Math.max(0,Math.round(a*spf)),Math.round(b*spf));
  return Math.sqrt(samples.reduce((v,s)=>v+s*s,0)/samples.length);
}
// Require an audible onset, not a low-level AAC pre-echo. Do not reuse
// the next attack if one of the short sounds has disappeared.
const runs=markers.map((frame,index)=>{
  const from=Math.max(0,(frame-2)*spf),stop=Math.min(pcm.length,(frame+2)*spf);
  const onset=pcm.subarray(from,stop).findIndex(s=>Math.abs(s)>.04);
  const seconds=onset<0 ? null : (from+onset)/rate;
  const deltaFrames=onset<0 ? null : (from+onset)/spf-frame;
  const level=rms(frame-1,frame+1);
  const gap=index ? rms(markers[index-1]+7,frame-1) : null;
  return {frame,seconds,deltaFrames,level,gap};
});
const fourth=Array.from({length:6},(_,i)=>rms(36+i,37+i));
console.log(JSON.stringify({rate,markers,runs,fourth},null,2));
for(const {frame,deltaFrames,level,gap} of runs) {
  assert(deltaFrames!==null && Math.abs(deltaFrames)<=1 && level>.01,'Missing or late impact '+frame);
  assert(gap===null || gap<.003,'Unexpected sound between strikes at '+frame);
}
assert(fourth[2]>.01 && fourth[4]<fourth[2] && fourth[5]<.005,'Expected a soft, explicit release');
