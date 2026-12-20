import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import puppeteer from 'puppeteer-core';
import {findTool} from '../tools.mjs';
import {coastFrame} from './coast.mjs';
import {writeScore} from './score.mjs';
import {root,checksum,describe,chrome,probe} from './files.mjs';
import {tracks,project} from './timeline.mjs';

const path=name=>join(root,name);
const ffmpeg=findTool('ffmpeg');
const options=['-loglevel','error','-n'];
const encode=['-c:v','libx264','-g','24','-pix_fmt','yuv420p','-colorspace','bt709',
  '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart'];
const marine=tracks.plate;
const original=path(marine.input),proxy=path(marine.proxy);
async function generate() {
  const browser=await puppeteer.launch(chrome());
  try {
    const tab=await browser.newPage();
    await tab.setContent('<canvas width="1280" height="720"></canvas>');
    const encoder=spawn(ffmpeg,[...options,'-framerate','24','-f','image2pipe','-c:v','png','-i','pipe:0',
      '-i',path('stems/tone.wav'),'-vf','scale=out_color_matrix=bt709',...encode,'-crf','15',
      '-c:a','aac','-b:a','192k',original],{stdio:['pipe','ignore','inherit']});
    const done=once(encoder,'close');
    let streamError;
    encoder.stdin.on('error',err=>{streamError=err;});
    try {
      for(let f=0;f<marine.sourceOut;f++){
        const bytes=Buffer.from(await tab.evaluate(coastFrame,f),'base64');
        if (streamError) throw streamError;
        if (!encoder.stdin.write(bytes)) await once(encoder.stdin,'drain');
      }
    } finally {
      encoder.stdin.end();
      const [code]=await done;
      if (code || streamError) throw streamError || Error('FFmpeg fixture encode failed');
    }
  } finally {await browser.close();}
  execFileSync(ffmpeg,[...options,'-i',original,'-vf','scale=640:360:flags=lanczos',
    ...encode,'-crf','23','-c:a','copy',proxy]);
}

export async function inputs() {
  await mkdir(dirname(root),{recursive:true});
  // Never replace an existing user input, proxy or stem.
  await mkdir(root);
  for(const name of ['source','proxy','stems']) await mkdir(path(name));
  const score=await writeScore(path('stems'));
  await generate();
  const inventory=[marine.input,marine.proxy,'stems/music.wav','stems/effects.wav','stems/tone.wav','stems/master.wav'];
  const media=inventory.map(name=>{
    const file=path(name);
    const streams=probe(file).streams.map(({codec_name,width,height,r_frame_rate,nb_frames,channels,sample_rate})=>
      ({codec_name,width,height,r_frame_rate,nb_frames,channels,sample_rate}));
    return {name,sha256:checksum(file),streams,author:'Curio Motion example author',license:'MIT',
      provenance:name.endsWith('wav')?'Original procedural synthesis, score.mjs':
        name===marine.input?'Original synthetic timing chart, coast.mjs and tone.wav':'Half-size transcode of '+marine.input,
      permission:'Reproduction, redistribution and changes with the MIT notice.'};
  });
  const edit={project,tracks,score,media,relink:'Use --proxy to edit. Omit it to relink source/coast.mp4 before mastering.'};
  await writeFile(path('edit.json'),describe(edit),{flag:'wx'});
  console.log(root,score);
}
