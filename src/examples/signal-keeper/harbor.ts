import {Graphics} from 'pixi.js';
import {bloom,glint,grain,wash} from '../paint';
import type {KeeperPose} from './reaction';

const night=0x102636,brass=0xf8be63,frost=0xffefb7;
export const paint=()=>({
  sky:wash(0x10223e,0x225775,0x659c9a,0xf5b77b,0xf28254),
  sea:wash(0x428b8a,0x185471,0x0d3448,0x0a2838),moon:bloom(0xffe3a5,.4),
  metal:wash(0x65989b,0x376172,0x16293e),deck:wash(0xa96040,0x573147,0x172336),
  light:bloom(0xffaf3a,.86),core:bloom(0xffffbc,.95),glass:wash(0x89513d,0xc9793a,0xe69749,0xaa4933),
  coat:wash(0x3a9999,0x16707e,0x184460),aqua:wash(0x58b9ab,0x297b80,0x174958),
  scarf:wash(0xff9c4f,0xf2522d,0xb82c2f),face:wash(0xffefbd,0xffce85,0xfda55c),
  crown:wash(0xf69446,0xab4936,0x673037),cap:wash(0x3b6a7e,0x234358,0x152238),
  bag:wash(0xe79b53,0xbd5736,0x6d2c30),shade:bloom(0x0f1423,.75),
});
export type Paint=ReturnType<typeof paint>;

export function sky(g:Graphics,v:Paint){
  g.rect(-220,-140,1720,700).fill(v.sky);
  for(let i=0;i<146;i++){
    const x=-80+1440*grain(i+30),y=grain(i+90)*287;
    if(i%16===0)glint(g,x,y,3.5+grain(i)*3,frost,.83);
    else g.circle(x,y,.55+grain(i+41)*1.45).fill({color:frost,alpha:.22+.65*grain(i+139)});
  }
  g.circle(795,153,310).fill(v.moon).circle(795,153,75).fill(0xffe5ad);
  g.circle(795,153,70).stroke({color:0xfffac3,width:2});
  for(let i=0;i<10;i++)g.circle(790+grain(40+i)*83-37,140+grain(i*3)*75-21,2+grain(i+67)*9)
    .fill({color:0xeeba88,alpha:.31});
  for(let i=0;i<19;i++){
    const x=-100+1340*grain(i+40),y=185+grain(i+64)*186,w=130+grain(i+6)*217;
    g.moveTo(x,y).quadraticCurveTo(x+w*.15,y-8,x+w*.35,y-6)
      .bezierCurveTo(x+w*.62,y-26,x+w*.64,y-4,x+w*.74,y-4)
      .quadraticCurveTo(x+w*.95,y-3,x+w,y).closePath().fill({color:0xffde98,alpha:.16+.2*grain(i)});
  }
  for(const [y,tint] of [[404,0x527177],[456,0x37536b]]){
    g.moveTo(-230,512);
    for(let i=-8;i<=42;i++)g.lineTo(i*38,y-43*Math.sin(i*.33)-28*grain(i+y));
    g.lineTo(1640,512).closePath().fill(tint);
  }
}
export function harbor(g:Graphics,v:Paint){
  // The far light is cool and steady. The near signal is the only moving light.
  for(let j=0;j<36;j++){
    const x=j*47-168,y=444-51*grain(j+1),h=16+18*grain(j+42);
    g.rect(x,y,44,470-y).fill(0x233e54)
      .poly([x-3,y+1,x+22,y-h,x+48,y+1]).fill(0x19344b);
    for(let k=0;k<3;k++)g.rect(x+6+k*12,y+5,6,9).fill(grain(k*11+j)>.46?0xeb9d53:0x316376);
    if(j%5===0)g.rect(x+34,y-h-4,5,h+4).fill(night);
  }
  g.moveTo(22,434).lineTo(66,359).lineTo(139,327).lineTo(243,355).lineTo(287,456).lineTo(0,462).fill(0x1c354b);
  g.poly([118,229,158,229,179,350,103,350]).fill(0xffb476);
  g.poly([119,232,136,232,134,350,103,350]).fill(0xc96247);
  g.poly([112,273,165,253,169,282,108,305]).fill(0x9b3741);
  g.rect(107,220,61,13).fill(night).rect(117,190,41,30).fill(night);
  g.rect(123,194,29,20).fill(0xffe29c).rect(136,194,3,22).fill(night);
  g.poly([107,190,138,167,168,190]).fill(night).rect(136,154,3,20).fill(night);
  g.circle(137,204,75).fill(v.moon);
  for(const x of [104,171])g.rect(x,208,3,16).fill(night);
  g.rect(103,208,71,3).fill(night);
  g.rect(135,314,13,32).fill(night);
  for(const [x,h] of masts){
    g.rect(x,449-h,4,h).fill(night);
    g.moveTo(x,452-h).lineTo(x-36,450).lineTo(x+43,451).closePath().stroke({color:night,width:1.5});
  }
  for(let i=0;i<3;i++){
    const x=245+27*i,y=162-22*grain(64+i);
    g.moveTo(x-13,y-4).quadraticCurveTo(x-6,y-6,x,y+3).quadraticCurveTo(x+4,y-6,x+13,y-8)
      .stroke({color:night,width:2.5,cap:'round'});
  }
  g.rect(-200,455,1680,210).fill(v.sea);
  for(let i=0;i<218;i++){
    const x=-110+1500*grain(i+72),y=457+107*grain(i+11),w=11+grain(i+96)*76;
    const gold=Math.abs(x+w/2-791)<37+grain(i+80)*59;
    g.roundRect(x,y,w,1+grain(i+1)*3,1).fill({color:gold?0xffd984:i%3?0x72c1b8:night,alpha:gold?.78:.31});
  }
  for(const [x,w,dy] of [[52,92,4],[888,144,15],[1214,110,25]]){
    g.poly([x-w*.55,451+dy,x+w*.49,451+dy,x+w*.34,465+dy,x-w*.35,465+dy]).fill(0x112a3b);
    g.rect(x-w*.38,453+dy,w*.76,2).fill(brass);
  }
}
export function boards(g:Graphics,v:Paint){
  for(const x of [-2,260,912,1200,1458]){
    g.roundRect(x-18,494,36,131,7).fill(night);
    g.roundRect(x-21,491,42,17,7).fill(0x725342);
    g.rect(x-14,493,24,4).fill(0xde9552);
    for(let i=0;i<3;i++)g.roundRect(x-20,516+5*i,40,4,2).fill(0x9b7855);
  }
  g.moveTo(-40,510).quadraticCurveTo(149,593,260,514).quadraticCurveTo(554,604,910,514)
    .quadraticCurveTo(1063,575,1200,514).quadraticCurveTo(1300,552,1370,530).stroke({color:0x13293b,width:8});
  g.rect(-246,562,1780,256).fill(v.deck);
  for(let i=0;i<5;i++){
    const y=564+i*22+3*i*i;
    g.rect(-240,y,1800,3).fill(0x342b38);
    g.rect(-240,y+3,1800,2).fill({color:0xffba69,alpha:.6-i*.08});
    for(let k=0;k<26;k++)g.roundRect(-100+1530*grain(k+46*i),y+7+grain(k+i)*12,17+grain(k+6*i)*124,2,1)
      .fill({color:i%2?night:0xffc96c,alpha:.22});
    for(let j=-1;j<6;j++){
      const x=285*j+135*(i%2);
      g.moveTo(x,y).lineTo(x+(x-640)*.024,y+26+i*6).stroke({color:0x361e2f,width:3});
      g.ellipse(x+16,y+10,3.5,2.2).fill(night);
    }
  }
  g.ellipse(493,618,271,31).fill(v.shade).ellipse(723,622,197,24).fill(v.shade);
}

const masts=[[854,117],[919,83],[1181,144],[1230,105]];
export function pennants(g:Graphics,pose:KeeperPose){
  g.clear();
  masts.forEach(([x,h],i)=>{
    const rise=pose.movement.pennants[i];
    g.poly([x+2,450-h,x-30,461-h+rise,x+2,470-h]).fill(0xc13e32);
  });
}
export function beacon(g:Graphics,pose:KeeperPose,v:Paint){
  const {index,flash,beam}=pose;
  g.clear().ellipse(1011,577,104,14).fill(v.shade);
  g.roundRect(962,556,94,24,4).fill(night).roundRect(978,534,62,28,4).fill(v.metal);
  g.roundRect(989,265,42,280,9).fill(night).rect(998,292,17,244).fill(0x336370)
    .rect(998,295,3,240).fill(0xb88a55);
  g.roundRect(943,391,134,102,13).fill(night).stroke({color:0xe5ac59,width:4});
  g.roundRect(952,400,116,84,8).stroke({color:0x916d4b,width:2});
  // Brass marks on the signal's nameplate identify the three rehearsals.
  for(let i=0;i<3;i++)g.roundRect(979+i*26,423,10,38,4).fill(i===index?0xffdc84:0x39596b);
  for(const x of [962,1058])for(const y of [409,475])g.circle(x,y,2.4).fill(brass);
  g.poly([914,145,1106,145,1082,280,938,280]).fill(v.glass).stroke({color:night,width:10});
  g.poly([945,160,1075,160,1054,264,963,264]).fill({color:frost,alpha:.17+.83*flash});
  g.poly([934,164,945,164,959,260,949,260]).fill({color:frost,alpha:.55});
  g.circle(1010,213,38).fill(0x8d3932).circle(1010,213,33).fill(brass);
  g.circle(1010,213,26).fill(0xffe39c).circle(1010,213,25).fill({color:0xfffee0,alpha:flash});
  g.circle(1008,beam,210).fill({fill:v.light,alpha:flash});
  g.circle(1010,213,86).fill({fill:v.core,alpha:flash});
  g.poly([890,148,911,137,986,93,1034,93,1108,137,1130,148]).fill(v.metal).stroke({color:night,width:6});
  g.poly([930,136,987,98,1002,98,969,136]).fill(0x77958b);
  g.roundRect(887,142,246,18,8).fill(night).rect(897,145,217,3).fill(brass);
  g.roundRect(980,82,60,15,7).fill(night).rect(987,83,44,3).fill(0x77b3b0);
  g.circle(1010,71,14).stroke({color:night,width:6});
  g.roundRect(928,270,164,25,8).fill(v.metal).stroke({color:night,width:5});
  g.rect(936,273,146,3).fill(brass);
  for(const x of [950,1070])g.circle(x,283,4).fill(brass);
  if(flash>.01){
    g.circle(1010,213,292).fill({fill:v.light,alpha:.59*flash});
    glint(g,1010,213,59*flash,0xffffcc,.97*flash);
  }
}
