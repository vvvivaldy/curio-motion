import {Container,Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {wash,bloom,glint} from '../paint';
import {tideMarkSettings as settings} from './settings';
import {cabin,coast,glass} from './cabin';
import {tidePose,waterline,type Tide} from './motion';

const dark=0x291f31,amber=0xffd379;
function lantern(g:Graphics) {
  const iron=wash(0xfdab54,0xbc4027,0x6a2331);
  const paint=wash(0xffb64c,0xf26229,0xbc3721,0x692333);
  const stripe=wash(0xffdf90,0xed8b2e);
  for (const s of [-1,1]) {
    const a=16*s,b=42*s;
    g.moveTo(a,-153).lineTo(b,-42).stroke({color:dark,width:12,cap:'round'});
    g.moveTo(a,-153).lineTo(b,-42).stroke({color:0xa64126,width:5,cap:'round'});
    g.moveTo(s*22,-125).lineTo(-s*33,-71).stroke({width:5,color:dark});
    g.circle(b,-46,8).fill(dark);
  }
  for(const y of [-125,-72]) g.roundRect(-34,y,68,6,2).fill(dark);
  g.roundRect(-29,-180,58,45,6).fill(0xffa242).stroke({color:dark,width:5});
  g.roundRect(-19,-175,38,36,5).fill(0xfcd478);
  for(const x of [-19,17])g.rect(x,-179,3,44).fill(0xb55828);
  g.roundRect(-35,-140,70,12,5).fill(iron).stroke({color:dark,width:4});
  g.circle(0,-204,6).fill(amber).stroke({width:4,color:dark});
  g.poly([-36,-179,-12,-199,12,-199,36,-179]).fill(iron).stroke({color:dark,width:4,join:'round'});
  g.roundRect(-39,-183,78,8,4).fill(dark);
  g.roundRect(-36,-181,72,3,1).fill(amber);
  g.poly([-60,-20,-46,-57,-22,-62,22,-62,46,-57,60,-20]).fill(paint).stroke({width:5,color:dark,join:'round'});
  g.ellipse(0,-57,44,5).fill(iron);
  g.poly([-51,-43,51,-43,55,-32,-55,-32]).fill(0xffecaf);
  g.roundRect(-72,-26,144,54,23).fill(stripe).stroke({width:6,color:dark});
  g.roundRect(-62,-18,121,6,3).fill(0xffeb99);
  g.roundRect(-71,-2,142,12,4).fill(0xba4a28);
  for(const x of [-51,-16,16,51]) g.circle(x,-8,2.8).fill(0x763126);
  g.ellipse(-13,-162,3,11).fill(0xffefb4);
}
const sea=()=>wash(0x3e989c,0x17566e,0x103148);
function water(g:Graphics,p:Tide,ink:ReturnType<typeof sea>) {
  g.clear();
  const outline=()=>{
    g.moveTo(252,waterline(252,p));
    for(let x=256;x<=708;x+=4)g.lineTo(x,waterline(x,p));
    return g;
  };
  outline().lineTo(708,501).lineTo(252,501).closePath().fill(ink);
  outline().stroke({width:3,color:0x92d6c4});
  for(let i=0;i<15;i++){
    const w=(13+i*2)*(1+.39*Math.sin(3*i+p.phase*3));
    const x=480+i*Math.sin(i*2+p.phase*2)*.8+5*Math.sin(i*9+p.phase*1.5);
    const y=waterline(x,p)+6+i*7.5;
    g.roundRect(x-w,y,2*w,3.5,1.75).fill({color:i%2?0xffcb65:0xf88832,alpha:.56-.021*i});
    g.roundRect(x-w+5,y,1.4*w,2,1).fill({color:0xfff1ae,alpha:.19+p.flash*.66});
  }
  for(const s of [-1,1]) {
    for(let i=0;i<6;i++) {
      const x=480+s*(36+i*11);
      const ripple=2+Math.sin(p.phase*5+i)*1.75;
      g.roundRect(x,waterline(x,p)+ripple,4+(i%3)*4,1.7,.8).fill({color:0xb8f2d0,alpha:.62});
    }
  }
  for(let i=0;i<31;i++) {
    const x=285+i%8*51+12*Math.sin(i*4+p.phase*2), y=waterline(x,p)+18+(i%5)*22;
    if(Math.abs(x-480)<50)continue;
    g.roundRect(x,y,15+i%4*5,2.5,1).fill({color:0x9bd5bb,alpha:.36});
  }
}
function createDrawing(root:Container) {
  const wall=cabin(root);
  const through=root.addChild(new Container());
  through.mask=root.addChild(new Graphics().circle(480,254,204).fill(0xffffff));
  coast(through.addChild(new Graphics()));
  const float=through.addChild(new Container());
  lantern(float.addChild(new Graphics()));
  const lamp=float.addChild(new Graphics());
  lamp.circle(0,-158,110).fill(bloom(0xffaf35,.86));
  lamp.circle(0,-158,50).fill(bloom(0xffed92,.9));
  lamp.roundRect(-14,-174,28,32,6).fill(0xfffec1);
  glint(lamp,0,-158,44,0xfffde4);
  const wave=through.addChild(new Graphics());
  glass(root);
  return {float,lamp,wave,wall,ink:sea()};
}

export const tideMarkScene:SceneDefinition<Tide,ReturnType<typeof createDrawing>>={
  settings,pose:tidePose,createDrawing,
  prepareRenderer({wall},info) {
    // Chromium can change the rounding of translucent strokes over a sequence
    // of readbacks. Rasterize only the fixed vector wall once per Canvas stage.
    if (info.actual==='canvas') wall.cacheAsTexture({resolution:1,antialias:true});
  },
  draw({float,lamp,wave,ink},p) {
    float.position.set(480,p.surface);
    float.rotation=p.tilt;
    lamp.alpha=p.flash;
    water(wave,p,ink);
  },
};
