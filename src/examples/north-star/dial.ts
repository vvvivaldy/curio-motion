import {Container,Graphics} from 'pixi.js';
import {bloom} from '../paint';
import {metal} from './chart';

const brass=0xffce77, dark=0x362533, rim=0x683718, blue=0x0d2631;
const tau=Math.PI*2;
const on=(r:number,a:number)=>[r*Math.sin(a),-r*Math.cos(a)] as const;

function shine(g:Graphics,x:number,y:number,size:number){
  for(const r of [1,.54]){
    const w=size*r;
    g.moveTo(x,y-w).quadraticCurveTo(x+1,y-1,x+w*.75,y).quadraticCurveTo(x+1,y+1,x,y+w)
      .quadraticCurveTo(x-1,y+1,x-w*.75,y).quadraticCurveTo(x-1,y-1,x,y-w)
      .fill({color:0xfff3be,alpha:r});
  }
}

function rose(g:Graphics){
  for(const r of [51,58,106,109,150,170])g.circle(0,0,r).stroke({color:0x92b8a8,width:1,alpha:.42});
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    if(i%4!==0)g.moveTo(...on(39,a)).lineTo(...on(148,a)).stroke({color:0x8bc6b7,width:.8,alpha:.4});
    g.circle(...on(109,a),1.7).fill(0x9bc2ac);
  }
  for(const order of [1,0])for(let i=order;i<8;i+=2){
    const a=tau*i/8,p=on(i===0?115:i%2?105:142,a);
    const radius=i%2?21:32;
    g.poly([0,0,...on(radius,a-.46),...p]).fill(i%2?0x497675:0x5b978e);
    g.poly([0,0,...on(radius,a+.46),...p]).fill(i%2?0x1c4c54:0x225659);
    g.poly([...on(radius,a-.46),...p,...on(radius,a+.46)],false)
      .stroke({width:1.25,color:i%2?0xa0ba9b:0xe2c481});
  }
  for(let i=0;i<120;i++){
    if(i===0)continue;
    const a=tau*i/120;
    const l=i%5?6:i%10?12:17;
    g.moveTo(...on(191-l,a)).lineTo(...on(191,a)).stroke({width:l===6?1.35:2.6,color:l===6?0xd4c497:brass});
    if(i%15===0){
      g.poly([...on(167,a),...on(160,a+.025),...on(153,a),...on(160,a-.025)]).fill(brass);
    }
  }
  for(const a of [1,3,5,7].map(i=>tau*i/8))shine(g,...on(132,a),6);
}

function fastener(g:Graphics,x:number,y:number,a:number){
  g.circle(x,y,8.5).fill(rim).circle(x,y,7).fill(metal(0xffeb9b,0xc08742,0x894d25));
  const dx=5*Math.cos(a),dy=5*Math.sin(a);
  g.moveTo(x-dx,y-dy+1).lineTo(x+dx,y+dy+1).stroke({width:2,color:brass});
  g.moveTo(x-dx,y-dy).lineTo(x+dx,y+dy).stroke({width:2,color:dark});
}

export function dial(root:Container){
  const g=root.addChild(new Graphics());
  for(let i=0;i<10;i++)g.circle(9+i,15+i,229+i*2).fill({color:0x211323,alpha:.095});
  const shineBand=metal(0x713a21,0xefaa51,0xffdf85,0xffefbd,0xcf8042,0x7f3e1f,0xf6bd66,0x8d4c2c);
  g.circle(1,6,236).fill(dark).circle(0,1,235).fill(rim).circle(0,0,233).fill(shineBand);
  g.circle(0,0,230).stroke({color:0xffde9a,width:2});
  g.circle(0,0,226).stroke({color:rim,width:1.5});
  for(let i=0;i<8;i++)fastener(g,...on(216,tau*(i+.5)/8),i*1.11+.4);
  for(let i=0;i<160;i++){
    if(Math.abs(i%20-10)<=1)continue;
    g.moveTo(...on(211,i*tau/160)).lineTo(...on(224,i*tau/160+.041)).stroke({width:1,color:rim,alpha:.48});
  }
  g.circle(0,0,207).fill(rim).circle(0,0,205).fill(metal(0x482635,0xab6032,0xd48640,0xffde83));
  g.circle(0,0,198).fill(blue).circle(0,0,194).fill(metal(0x0b202e,0x114450,0x08202b));
  rose(g);
  g.poly([0,-195,6,-170,23,-163,6,-157,0,-141,-6,-157,-23,-163,-6,-170])
    .fill(0xd69a49).stroke({color:0xffda78,width:1.4});
  g.poly([0,-194,0,-163,-22,-163,-5,-169]).fill(0xffefb3);
  g.poly([0,-163,21,-163,5,-157,0,-143]).fill(0xffea99);
  const lit=root.addChild(new Graphics());
  lit.circle(0,-163,48).fill(bloom(0xffb520,.61));
  shine(lit,0,-163,19);
  const glint=root.addChild(new Graphics());
  glint.circle(0,0,52).fill(bloom(0xffd45a,.61));
  shine(glint,0,0,39);
  return {lit,glint};
}

export function spindle(root:Container){
  const g=root.addChild(new Graphics());
  g.circle(1,4,29).fill({color:0x221627,alpha:.53}).circle(0,0,27).fill(dark)
   .circle(0,0,25).fill(metal(0xfff2bd,0xffbe51,0x7e371d)).circle(0,0,21).fill(rim)
   .circle(0,0,19).fill(metal(0xffda7e,0x9e5227,0x673521))
   .circle(0,0,12).fill(0x142b3a).circle(0,0,9).fill(metal(0x8ee2cc,0x164c52,0x0a192b));
  g.ellipse(-3,-4,3,1.7).fill(0xe3fff7);
  shine(g,-15,-17,7);
}
