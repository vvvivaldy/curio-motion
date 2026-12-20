import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const path=process.argv[2]??'outputs/tide-mark.mp4';
const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',path])).streams;
assert.deepEqual(streams.filter(s=>s.codec_type==='audio').map(s=>s.codec_name),['aac']);
const video=streams.find(s=>s.codec_type==='video');
assert.deepEqual([video.width,video.height,Number(video.nb_frames),video.avg_frame_rate],[960,540,96,'24/1']);
const rows=JSON.parse(readFileSync(path+'.foley.json'));
assert.equal(rows.outputSha256,createHash('sha256').update(readFileSync(path)).digest('hex'));
assert.equal(rows.rows.length,2);
for(const row of rows.rows) {
  assert.equal(row.source.author,'Curio Motion');
  assert.equal(row.source.license,'MIT');
  assert.equal(row.source.method,'synthesized');
}
const decode = (...args)=>execFileSync('ffmpeg',['-v','error','-i',path,...args,'pipe:1'],{maxBuffer:8*1024*1024});
// A small crop excludes moon, rim and reflections. Locate white lamp pixels
// from the movie, without consulting the animation function or score.
const luma=decode('-vf','crop=100:116:430:104','-pix_fmt','gray','-f','rawvideo');
const peaks=Array.from({length:96},(_,i)=>luma.subarray(i*11600,(i+1)*11600).filter(y=>y>242).length);
const flashes=peaks.flatMap((p,i)=>p>110&&p>peaks[i-1]&&p>peaks[i+1]?[i]:[]);
const raw=decode('-map','0:a:0','-ac','1','-ar','48000','-f','f32le');
const samples=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
const attacks=[];
let last=-Infinity;
for(let i=0;i<samples.length;i+=120) {
  const window=samples.subarray(i,i+120);
  if(Math.sqrt(window.reduce((s,v)=>s+v*v,0)/window.length)>.038) {
    if(i-last>4800)attacks.push(i/2000);
    last=i;
  }
}
console.log(JSON.stringify({flashes,attacks,maxFrameError:Math.max(...attacks.map((t,i)=>Math.abs(t-flashes[i]))),source:rows.rows[0].source}));
assert.deepEqual(flashes,[24,66]);
assert.equal(attacks.length,flashes.length);
assert.ok(attacks.every((t,i)=>Math.abs(t-flashes[i])<=1));
