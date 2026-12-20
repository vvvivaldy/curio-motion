// Rebuild the whole concept plate, unchanged brief and original PCM recording.
// This only creates inputs in a fresh local folder. No generated drawing is
// loaded into the scene. The illustration and the motion live in scene.ts.
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const dir = 'qa/tide study';
await mkdir('qa',{recursive:true});
await mkdir(dir);
const put = (name,data) => writeFile(join(dir,name),data,{flag:'wx'});
const action = 'From inside the old brass porthole watch a lantern buoy lift and then settle. Two flashes coincide with its high points and two hollow notes. Keep the lamp above the water and the painted name readable. End low and still.\n';
await put('ACTION.txt',action);
await put('whole.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
<rect width="960" height="540" fill="#112938"/>
<defs><clipPath id="port"><circle cx="480" cy="257" r="206"/></clipPath></defs>
<path d="M0 51H960M0 466H960" stroke="#305260" stroke-width="6"/>
<circle cx="480" cy="257" r="228" fill="#b66935" stroke="#efb758" stroke-width="10"/>
<g clip-path="url(#port)">
<rect x="240" width="480" height="505" fill="#4c6686"/>
<circle cx="584" cy="152" r="38" fill="#ffd993"/>
<path d="M200 298L279 210 317 202 379 247 481 292 705 275V401H200Z" fill="#244563"/>
<path d="M240 300Q430 263 596 298T720 285V490H240Z" fill="#2e908e"/>
<path d="M480 152L440 306H520Z" stroke="#301e2b" stroke-width="11" fill="none"/>
<rect x="460" y="143" width="40" height="46" fill="#ffd875" stroke="#8d3427" stroke-width="6"/>
<path d="M417 314L434 271H526L543 314Z" fill="#f55530"/>
<rect x="407" y="301" width="146" height="33" rx="14" fill="#fbb353"/>
<path d="M238 312Q366 358 483 326T716 330V499H238Z" fill="#125268"/>
<path d="M472 346L430 400H512Z" fill="#f7c77e" opacity=".6"/>
</g>
<text x="480" y="519" fill="#f8cd73" font-family="Georgia,serif" font-size="23" text-anchor="middle" letter-spacing="5">TIDE • 09</text>
</svg>\n`);

// A short pitched strike, with a second resonant band and a quiet metallic overtone.
const rate=48000, count=rate, lead=2000;
const data=Buffer.alloc(44+count*2);
data.write('RIFF'); data.writeUInt32LE(data.length-8,4); data.write('WAVEfmt ',8);
data.writeUInt32LE(16,16); data.writeUInt16LE(1,20); data.writeUInt16LE(1,22);
data.writeUInt32LE(rate,24); data.writeUInt32LE(rate*2,28); data.writeUInt16LE(2,32);
data.writeUInt16LE(16,34); data.write('data',36); data.writeUInt32LE(count*2,40);
for(let i=lead;i<count;i++) {
  const t=(i-lead)/rate;
  const tone=(hz,k)=>Math.sin(t*2*Math.PI*hz)*Math.exp(-t*k);
  const sample=.6*tone(414,4.9)+.23*tone(879,7.4)+.1*tone(1289,11)+.05*tone(2551,18)+.16*tone(160,37);
  const envelope=Math.min(1,t/.002,(count-1-i)/(rate*.05));
  data.writeInt16LE(Math.round(sample*envelope*26000),44+2*i);
}
await put('bell at sea.wav',data);
const score = {version:1,tracks:[{
  id:'hollow-bell', input:'bell at sea.wav', author:'Curio Motion', page:'scripts/tide-inputs.mjs',
  license:'MIT', method:'synthesized', distribution:'public', attack:lead/rate,
  cues:[{frame:24,gain:.82},{frame:66,gain:.69}],
}]};
await put('audio.json',JSON.stringify(score,null,2)+'\n');
console.log('Local Tide inputs in '+dir);
