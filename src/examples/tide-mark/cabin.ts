import {Container,Graphics,Text} from 'pixi.js';
import {wash,bloom,glint,grain} from '../paint';

const ebony=0x081b29, flax=0xffdc92;
const circle = (g:Graphics,r:number) => g.circle(480,254,r);

// Pixi connects an arc to the last path point, initially the canvas origin.
function arc(g:Graphics,x:number,y:number,r:number,start:number,end:number) {
  return g.moveTo(x+r*Math.cos(start),y+r*Math.sin(start)).arc(x,y,r,start,end);
}

export function cabin(root:Container) {
  const wall=root.addChild(new Graphics());
  wall.rect(0,0,960,540).fill(wash(0x193943,0x1b4954,0x102531));
  for (let y=32;y<548;y+=114) {
    wall.rect(0,y,960,3).fill(ebony).rect(0,y+3,960,2).fill({color:0x78b1ac,alpha:.29});
    for (const x of [33,219,741,927]) {
      wall.circle(x,y+17,6).fill(ebony).circle(x-1,y+16,5).fill(0x39616a);
      arc(wall,x-1,y+16,4,3.5,5.3).stroke({color:0x77958b,width:1.3});
    }
  }
  for(let i=0;i<355;i++){
    const x=960*grain(i+6),y=540*grain(i+403);
    wall.rect(x,y,grain(601+i)*77,.9).fill({color:grain(i)>.6?0x79b8b5:ebony,alpha:.04+grain(91+i)*.11});
  }
  // Compass roses engraved into the two side panels.
  for (const x of [117,843]) {
    const y=257;
    for (const radius of [68,73,88]) wall.circle(x,y,radius).stroke({color:0x76b3b3,width:1.5,alpha:.24});
    for (let i=0;i<72;i++) {
      const a=i*Math.PI/36, c=Math.cos(a),s=Math.sin(a);
      const r=i%6?82:75;
      wall.moveTo(x+r*c,y+r*s).lineTo(x+87*c,y+87*s).stroke({color:0x8fc3b5,width:i%6?1:2,alpha:.38});
      if(i%9) continue;
      const distance=i%18?38:65;
      for(const sign of [-1,1]) wall.poly([x,y,x-8*s*sign+13*c,y+8*c*sign+13*s,x+distance*c,y+distance*s])
        .fill({color:sign>0?0x0c2e3f:0x73a49e,alpha:.56});
    }
    wall.circle(x,y,8).fill(0x163749).circle(x,y,4).fill(0x6d9a93);
  }
  wall.circle(484,266,239).fill({color:0x061622,alpha:.65});
  circle(wall,238).fill(ebony);
  circle(wall,234).fill(wash(0xfee095,0xc6803e,0x673731,0xdf9351,0x704024));
  circle(wall,230).fill(wash(0xad5a33,0xe9ad62,0x85452b,0xca8340));
  circle(wall,226).stroke({color:0x582d26,width:1.5,alpha:.67});
  for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18, x=480+220*Math.cos(a),y=254+220*Math.sin(a);
    wall.circle(x+1,y+1,6.8).fill(0x682f25).circle(x,y,5.5).fill(0xe79949);
    arc(wall,x,y,5,3.14,5.35).stroke({color:flax,width:1.6});
    wall.moveTo(x-3.4*Math.cos(3*a),y-3.4*Math.sin(3*a)).lineTo(x+3.4*Math.cos(3*a),y+3.4*Math.sin(3*a))
      .stroke({width:1.6,color:0x7d392b});
  }
  circle(wall,212).fill(wash(0x60342a,0x382738,0xf2aa54,0xffdd87));
  circle(wall,208).fill(ebony);
  wall.roundRect(357,493,246,39,9).fill(ebony).stroke({width:3,color:0xe69b4e});
  for(const x of [375,585]) wall.circle(x,512,4).fill(0xaa5734).circle(x-1,511,2.6).fill(flax);
  const text=root.addChild(new Text({text:'TIDE · 09',style:{
    fill:flax,fontFamily:'Georgia, serif',fontWeight:'bold',fontSize:23,letterSpacing:4,
  }}));
  text.anchor.set(.5);text.position.set(480,512);
  return wall;
}

export function coast(g:Graphics) {
  g.rect(250,28,460,438).fill(wash(0x16284b,0x3e5679,0xee8b64,0xffca80,0xc37551));
  g.circle(579,157,103).fill(bloom(0xff995a,.52));
  g.circle(579,157,36).fill(wash(0xffebac,0xffc574));
  for(let i=0;i<55;i++){
    const x=277+grain(i+72)*408,y=45+grain(i+900)*155;
    if(Math.hypot(x-579,y-157)>44) glint(g,x,y,i%7?1.3:3.6,flax,.39+grain(i)*.53);
  }
  for(const [x,y,w] of [[305,140,82],[372,132,25],[560,178,93],[568,183,42],[531,235,118],[302,200,117],[363,192,31]]) {
    g.roundRect(x,y,w,2,1).fill({color:0xffd79c,alpha:.58});
  }
  g.poly([253,202,303,225,340,203,406,239,421,254,458,270,522,255,586,218,613,224,659,204,715,233,715,332,250,332])
    .fill(0x485067);
  g.poly([246,230,306,218,337,238,363,235,382,252,424,263,469,287,528,277,631,253,674,223,703,230,703,320,250,320])
    .fill(0x223c52);
  for(let i=0;i<24;i++){
    const x=i<12?302+i*10:544+(i-12)*12;
    const y=i<12?240+i*3.2:284-(i-12)*2;
    const h=6+grain(i+48)*12;
    g.poly([x,y,x,y-h,x+5,y-h-5,x+10,y-h,x+10,y+4]).fill(0x213b50);
    if(i%3!==0)g.rect(x+3,y-h+2,2,4).fill(flax);
  }
  g.rect(246,282,477,221).fill(wash(0xdd9863,0x529791,0x19516b));
  for (let i=0;i<92;i++) {
    const x=236+grain(i+459)*464, y=283+grain(i+71)*102;
    g.roundRect(x,y,5+grain(i+17)*35,1.5,.75).fill({color:x>512 && x<604?0xffce75:0x95d0b6,alpha:.62});
  }
}

export function glass(root:Container) {
  const g=root.addChild(new Graphics());
  circle(g,202).stroke({color:ebony,width:6,alpha:.55});
  arc(g,480,254,193,3.49,4.39).stroke({color:0xfffcde,alpha:.17,width:10,cap:'round'});
  arc(g,480,254,181,3.82,4.49).stroke({color:0xfffdee,alpha:.39,width:2,cap:'round'});
  arc(g,480,254,187,.07,.64).stroke({color:0xabccd2,alpha:.2,width:6,cap:'round'});
  g.moveTo(299,238).quadraticCurveTo(324,105,455,67).lineTo(325,342)
    .quadraticCurveTo(299,299,299,238).closePath().fill({color:0xfff8c0,alpha:.044});
}
