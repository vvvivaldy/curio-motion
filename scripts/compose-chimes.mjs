// Original mono PCM test tones. Each file contains a different amount of pre-roll.
import {mkdirSync,writeFileSync} from 'node:fs';
import {samples} from '../src/examples/chime-bench/score.ts';
const rate=48000, pitch=[392,440,523.25,587.33,659.25,784,880];
mkdirSync('public/audio/sfx/chime-bench',{recursive:true});
for(const [i,sample] of samples.entries()){
  const count=Math.round(sample.seconds*rate), data=Buffer.alloc(44+count*2);
  data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);
  data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);data.writeUInt16LE(2,32);
  data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(count*2,40);
  for(let j=Math.round(sample.attack*rate);j<count;j++){
    const t=j/rate-sample.attack, end=(count-1-j)/rate;
    const ramp=s=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,s)));
    const env=ramp(t/.0018)*ramp(end/.004)*Math.exp(-t*(i===3?9:33));
    const angle=2*Math.PI*t*pitch[i];
    data.writeInt16LE(Math.round(23500*env*(Math.sin(angle)+.22*Math.sin(2.71*angle))),44+2*j);
  }
  writeFileSync('public/'+sample.file,data);
}
