// Small Hours · two original miniature scores and synthesized props, no samples.
// Offline only. Run from the repository root with Node, then check byte pins.
// The exported stereo PCM is what the Player and Remotion read.
import {mkdirSync,writeFileSync} from 'node:fs';
const root='public/audio/sfx/small-hours';
mkdirSync(root,{recursive:true});
const rate=48000,tau=2*Math.PI;
let state=19337,L,R;
const noise=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2147483648-1;};
const freq=n=>440*2**((n-69)/12);
const sin=Math.sin;
function start(seconds){
 state=19337;L=new Float64Array(Math.round(seconds*rate));R=new Float64Array(L.length);
}
function layer(at,duration,pan,amp,fn){
 const a=amp*Math.sqrt(.5-.5*pan),b=amp*Math.sqrt(.5+.5*pan);
 const lo=Math.round(at*rate),length=Math.round(duration*rate);
 for(let i=0;i<length&&i+lo<L.length;i++){
  const t=i/rate,y=fn(t,i/length)*Math.min(1,i/49,(length-i)/260);
  L[lo+i]+=a*y;R[lo+i]+=b*y;
 }
}
function room(wet){
 const x=L.slice(),y=R.slice();
 // Independent early reflections lead into six diffuse, damped combs.
 for(const [ms,pan] of [[17,-.55],[26,.63],[33,-.28],[58,.72],[76,-.88],[94,.67]]){
  const n=Math.floor(ms*rate/1000);
  for(let i=n;i<L.length;i++){
   const a=(x[i-n]+y[i-n])*.083*wet;
   L[i]+=a*(1-pan);R[i]+=a*(1+pan);
  }
 }
 for(const [len,gain,pan] of [[2971,.71,.18],[3557,.70,.78],[2053,.69,.07],[4033,.66,.85],[4481,.59,.22],[4751,.58,.67]]){
  const buf=new Float64Array(len);let low=0;
  for(let i=0;i<x.length;i++){
   const j=i%len;low+=(buf[j]-low)*.48;
   buf[j]=(x[i]+y[i])*.5+low*gain;
   L[i]+=wet*(1-pan)*low*.145;R[i]+=wet*pan*low*.145;
  }
 }
}
function finish(id,peak,tail=.04){
 const b=Buffer.alloc(44+4*L.length);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(4*rate,28);b.writeUInt16LE(4,32);
 b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(4*L.length,40);
 let max=0;
 for(let i=0;i<L.length;i++){
  const gain=Math.min(1,(L.length-1-i)/(tail*rate),i/60);
  L[i]*=gain;R[i]*=gain;
  max=Math.max(max,Math.abs(L[i]),Math.abs(R[i]));
 }
 for(let i=0;i<L.length;i++){
  b.writeInt16LE(Math.round(32767*L[i]*peak/max),44+4*i);
  b.writeInt16LE(Math.round(32767*R[i]*peak/max),46+4*i);
 }
 writeFileSync(root+'/'+id+'.wav',b);
}
function bell(at,n,level,pan,decay=1){
 const f=freq(n);
 for(const [ratio,strength,fall] of [[1,1,1],[2.003,.24,1.8],[3.012,.13,2.2],[4.18,.12,3.8],[5.41,.066,4.7],[8.72,.035,6.1]]){
  const p=noise()*.25;
  layer(at,decay*2.7,pan,level*strength,t=>(1-Math.exp(-370*t))*Math.exp(-2.87*t*fall/decay)*sin(tau*f*ratio*t+p));
 }
}
function felt(at,n,level,d,pan){
 const f=freq(n);
 for(const detune of [-.0019,.0013]){
  layer(at,d+.8,pan+detune*76,level*.46,t=>{
   const a=tau*t*f*(1+detune);
   const env=(1-Math.exp(-190*t))*Math.exp(-t*1.95/d)*Math.exp(-Math.max(0,t-d)*7);
   return env*(sin(a)+.32*sin(a*2.001)+Math.exp(-4*t)*(.32*sin(a*3.005)+.15*sin(a*4.008)+.074*sin(a*6.026)));
  });
 }
 let low=0;
 layer(at,.15,pan,.05*level,t=>{low+=(noise()-low)*.31;return low*Math.exp(-42*t);});
}
function bow(at,n,level,d,pan){
 const f=freq(n);
 for(let j=0;j<4;j++){
  const v=1+noise()*.0032,phase=noise()*Math.PI,drift=4.2+noise()*.75;
  layer(at+.023*j,d,pan+(.12*j-.18),level*.32,(t,u)=>{
   const a=phase+tau*f*t*v+.0011*f*sin(tau*t*drift+phase)*Math.min(1,2.5*t);
   return (sin(a)+.39*sin(2*a)+.136*sin(3*a)+.076*sin(4*a)+.033*sin(6*a))*Math.pow(sin(Math.PI*u),1.1);
  });
 }
}
function plip(at,f,ratio,amp,pan,d){
 const sweep=ratio-1;
 layer(at,d,pan,amp,t=>{
  const a=tau*f*(t*ratio-sweep*.035*(1-Math.exp(-t/.035)));
  return (sin(a)+.14*sin(2*a))*Math.exp(-5*t/d);
 });
}
function air(at,d,pan,amp,cut){
 let low=0,slow=0;
 layer(at,d,pan,amp,(t,u)=>{low+=(noise()-low)*cut;slow+=(low-slow)*cut*.14;return (low-slow)*sin(Math.PI*u)**2;});
}

// Four little beats under the jump. Leave air for the stretch and the snap.
start(5);
for(const [f,n,a] of [[1,65,.66],[9,72,.5],[17,77,.61],[21,81,.57],[25,84,.72],[32,86,.49],[44,79,.49],[51,77,.41],[75,74,.32],[84,72,.50],[88,69,.65],[96,65,.65],[104,72,.56],[108,77,.51]]){
 felt(f/24,n-12,a,.65,-.2);bell(f/24+.009,n,a*.55,.36,.78);
}
for(const [f,n] of [[0,41],[17,48],[32,46],[48,45],[77,43],[95,41]])felt(f/24,n,.56,.92,-.13);
room(.85);finish('curiosity',.39,.39);

// The Last Page · a low F minor figure breaks off at the near miss. A much
// higher answer blooms in A-flat major as the insect finds its way out.
start(18);
for(const [at,d,bass,notes] of [
 [0,2.3,41,[48,56,60,67]],[1.68,2.4,37,[49,56,60,65]],[3.28,1.22,36,[48,55,61,64]],
 [5.36,2.85,44,[51,60,63,70]],[7.28,2.67,41,[53,60,63,68]],
 [9.07,2.81,37,[49,56,65,68]],[10.96,2.66,39,[51,58,65,67]],
 [12.87,2.6,41,[53,60,63,68]],[14.78,1.94,37,[49,56,60,65]],
 [16.12,2.31,32,[48,51,60,63]]]){
 const gain=at<4.6?.46:.39;
 felt(at+.03,bass,gain*1.45,d*.94,-.09);
 bow(at,bass-12,gain*.46,d,.1);
 notes.forEach((n,j)=>{
  bow(at,n,gain*(.64-.065*j),d,[-.54,.46,-.19,.67][j]);
  felt(at+.09+.117*j,n,gain*.43,1.19,.19*j-.4);
 });
}
for(const [frame,n,level] of [
 [5,72,.53],[22,68,.49],[36,65,.47],[53,63,.47],[65,60,.55],[76,56,.48],[88,55,.52],[96,52,.59],
 [124,84,.36],[137,86,.31],[151,87,.47],[175,80,.40],[190,79,.37],[204,77,.36],
 [217,80,.54],[224,84,.44],[230,87,.43],[237,89,.54],[249,92,.42],[262,91,.38],
 [272,87,.39],[282,84,.42],[293,82,.35],[302,79,.32],[312,80,.52],
 [332,84,.4],[349,80,.43],[366,77,.29],[377,75,.3],[394,72,.36],[403,80,.37]]){
 const bright=frame>=124;
 bell(frame/24,n,level*(bright?.73:.21),bright?.31:.12,1.41);
 felt(frame/24+.014,bright?n-12:n,level,1.33,-.3);
}
for(const f of [13,43,72,87,98]){
 layer(f/24,.59,.05,.22,t=>sin(tau*(51*t+1.35*(1-Math.exp(-t*41))))*Math.exp(-8*t));
}
air(3.55,.91,.08,.20,.045);air(8.15,1.74,.34,.075,.08);
room(1.13);finish('last-light',.44,.85);

for(const [id,f,r] of [['dew',368,2.7],['glass',651,1.84],['pop',486,.42],['pearl',923,.44],['skip',292,1.55]]){
 start(.375);plip(0,f,r,.66,0,.24);plip(.024,1.8*f,1.22,.25,.13,.115);
 if(id==='glass')bell(.005,92,.28,.15,.23);
 air(0,.039,0,.35,.34);room(.51);finish(id,.42);
}
start(.875);
for(const i of [0,1,2,3])bell([0,.046,.09,.18][i],[92,96,99,104][i],[.52,.23,.17,.08][i],i*.31-.43,.55);
room(.7);finish('spark',.33,.24);
start(.5);air(0,.48,-.17,.71,.09);air(.044,.27,.15,.66,.33);plip(.02,153,.72,.07,.07,.31);
finish('leaf',.25);
start(1.25);
for(let i=0;i<15;i++)plip(.001+i*.083,214+i**1.5*4,1.26,.072+i*.012,-.18,.09);
air(0,1.24,0,.035,.15);finish('strain',.13);
start(.75);
layer(0,.7,0,.78,t=>sin(tau*(68*t+1.84*(1-Math.exp(-t*63))))*Math.exp(-9*t));
air(0,.12,-.16,.52,.36);plip(.002,206,.65,.13,.05,.27);room(.63);finish('oak',.5);
start(.75);air(0,.54,.31,.32,.017);air(.16,.33,-.15,.053,.18);finish('rush',.37);
