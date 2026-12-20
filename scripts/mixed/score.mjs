// Original 48 kHz stems. All event times are project frames (2,000 samples).
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const rate=48000, count=12*rate, tau=Math.PI*2;
const clip=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
function wav(data) {
  const b=Buffer.alloc(44+data.length*2);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
  b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);
  b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length*2,40);
  for(let i=0;i<data.length;i++) {
    if (!Number.isFinite(data[i]) || Math.abs(data[i])>=.99) throw Error('Audio overflow');
    b.writeInt16LE(Math.round(32767*data[i]),44+i*2);
  }
  return b;
}

function mix() {
  const music=new Float64Array(count*2),effects=new Float64Array(count*2);
  const tone=new Float64Array(7*rate*2);
  let seed=97531;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  const note=n=>440*Math.pow(2,(n-69)/12);
  function place(stem,frame,duration,voice,pan=0){
    const start=frame*2000;
    const length=Math.min(stem.length/2-start,Math.round(duration*rate));
    for (let n=0;n<length;n++){
      const t=n/rate,a=voice(t,n)*clip((length-n-1)/720);
      const i=(start+n)*2;
      stem[i]+=a*Math.sqrt(.5-.5*pan);
      stem[i+1]+=a*Math.sqrt(.5+.5*pan);
    }
  }
  place(tone,72,.1,t=>.31*Math.sin(tau*880*t)*clip(t*1200));
  // Suspended chords, slightly detuned felt and glass.
  const chords=[
    [0,[38,50,57,65]],[48,[34,46,53,62]],[96,[41,48,57,64]],
    [144,[36,48,55,62]],[192,[34,46,53,62]],[240,[38,50,57,65]],
  ];
  for(const [start,keys] of chords) keys.forEach((n,i)=>{
    const w=tau*note(n);
    place(music,start,4.7,t=>{
      const env=(1-Math.exp(-t*4))*Math.exp(-t*.95);
      return (.091-.013*i)*env*(Math.sin(t*w)+.77*Math.sin(t*w*1.003)+.18*Math.sin(t*w*2.002));
    },[-.1,.42,-.57,.17][i]);
  });
  const melody=[[3,69],[16,74],[35,77],[51,76],[62,74],[84,65],[99,69],[109,72],
    [134,69],[149,67],[162,64],[169,74],[185,77],[196,79],[204,81],[220,77],
    [237,76],[248,69],[264,74]];
  for (const [frame,key] of melody) {
    const w=tau*note(key);
    const voice=t=>(1-Math.exp(-450*t))*(Math.sin(w*t)*Math.exp(-3.1*t)
      +.43*Math.sin(2.004*w*t)*Math.exp(-4.8*t)+.22*Math.sin(4.125*w*t)*Math.exp(-12*t));
    const pan=Math.sin(key*2)*.42;
    for (const [delay,gain,side] of [[0,.159,pan],[4,.03,-pan],[7,.021,.65],[10,.012,-.62]]) {
      place(music,frame+delay,2.8,t=>gain*voice(t),side);
    }
  }
  // Low passing rail noise, click of the pass, paper, and the spindle.
  let slow=0,fast=0;
  place(effects,0,7.1,t=>{
    const n=noise();slow+=.024*(n-slow);fast+=.25*(n-fast);
    return (.149*slow+.018*fast)*(.6+.4*Math.cos(2.7*t+.25));
  });
  for (const frame of [5,11,41,47,94,100,131,137]) place(effects,frame,.23,t=>
    Math.exp(-32*t)*(.062*Math.sin(tau*196*t)+.022*noise())*(1-Math.exp(-t*500)));
  place(effects,72,.08,t=>Math.exp(-72*t)*(.46*Math.sin(tau*2730*t)+.14*noise()),-.2);
  for (const [frame,pan] of [[72,-.43],[77,-.2],[151,.23],[157,.5]]) {
    let paper=0;
    place(effects,frame,.51,t=>{
      const n=noise();paper+=.27*(n-paper);
      return .09*paper*(.71+.29*Math.cos(t*68))*Math.pow(Math.sin(t/.51*Math.PI),2);
    },pan);
  }
  place(effects,168,.55,t=>Math.exp(-18*t)*(.17*Math.sin(tau*234*t)+.09*Math.sin(tau*933*t)));
  let hiss=0;
  place(effects,168,4,t=>{
    hiss+=.09*(noise()-hiss);
    const phase=tau*(t*1.8-.12*t*t);
    return (.035*Math.sin(phase*35)+.105*hiss)*(.6+.4*Math.cos(phase))*clip(t*14)*clip(4-t);
  });
  const master=Float64Array.from(music,(m,i)=>{
    const j=Math.floor(i/2);
    const taper=clip(j/4800)*clip((count-1-j)/(rate*.64));
    return (m+effects[i])*taper;
  });
  return {music,effects,master,tone};
}
export async function writeScore(folder) {
  const audio=mix();
  const peaks={};
  for (const [name,stem] of Object.entries(audio)) {
    peaks[name]=stem.reduce((a,v)=>Math.max(a,Math.abs(v)),0);
    await writeFile(join(folder,name+'.wav'),wav(stem),{flag:'wx'});
  }
  return {rate,channels:2,peaks,master:'music + effects, linear fade over first 100 ms and last 640 ms',
    sourceOnly:'tone.wav, 880 Hz on frame 72. Silent video track in edit.',contact:{frame:72,hz:2730}};
}
