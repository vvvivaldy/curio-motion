import {parseArgs} from 'node:util';

const {values,positionals:[command,...extra]}=parseArgs({allowPositionals:true,options:{
  mode:{type:'string',default:'png'},camera:{type:'string',default:'A'},
  proxy:{type:'boolean',default:false},rebuild:{type:'boolean',default:false},
}});
const {mode,camera:move,proxy,rebuild}=values;
const config={mode,move,proxy,rebuild};
if(!['live','png'].includes(mode) || !['A','B'].includes(move) || extra.length ||
  (rebuild && (command!=='render'||mode!=='png'))) throw Error('Invalid mode, camera or rebuild option.');
switch (command) {
  case 'inputs':await (await import('./inputs.mjs')).inputs();break;
  case 'bake':{
    const {frames,...summary}=await (await import('./bake.mjs')).bake(move);
    console.log(summary);break;
  }
  case 'render':await (await import('./render.mjs')).render(config);break;
  case 'seek':await (await import('./seek.mjs')).seek(config);break;
  case 'verify':await (await import('./verify.mjs')).verify(config);break;
  default:throw Error('mixed inputs | bake | render | seek | verify [--mode png|live] [--camera A|B] [--proxy] [--rebuild]');
}
