import {Graphics} from 'pixi.js';
import {grain,wash,bloom,glint} from '../paint';

/** Far coast. All buildings and water highlights are drawn once at stage creation. */
export function coast(g:Graphics){
 g.rect(-200,-96,1650,918).fill(wash(0x424674,0xe68c85,0xfac281,0x985e70));
 g.circle(486,227,325).fill(bloom(0xffbb67,1));
 g.circle(486,227,114).fill(wash(0xfffce4,0xffcb70));
 for(let i=0;i<60;i++){
  const x=grain(i*4)*1505-111,y=137+150*grain(i*63);
  g.ellipse(x,y,54+95*grain(i+17),.7+grain(i)*3).fill({color:0xffe6a3,alpha:.24});
 }
 for(const [x,y,a] of [[308,252,1],[336,238,1.3],[373,243,.74],[394,257,.8],[367,277,.67],[400,221,.56]]){
  g.moveTo(x-12*a,y-3*a).quadraticCurveTo(x-4*a,y-5*a,x,y+1*a).quadraticCurveTo(x+2*a,y-6*a,x+10*a,y-7*a)
    .stroke({color:0x714451,width:1.9*a,cap:'round'});
 }
 for(let i=0;i<3;i++){
  const y=241+i*37;
  g.moveTo(-145,448).lineTo(-145,y+36);
  for(let j=0;j<20;j++){
   const x=j*85-135;
   const h=51*grain(i+j*18);
   g.quadraticCurveTo(x+28,y-h,x+81,y+12+h*.28);
  }
  g.lineTo(1460,473).closePath().fill({color:[0xb85d72,0x944f6c,0x65415d][i],alpha:.52});
 }
 g.rect(-180,357,1640,480).fill(wash(0xd89680,0x705179,0x102e52));
 for(let i=0;i<443;i++){
  const x=grain(i)*1492-99,y=grain(13*i)*265+356;
  const warm=Math.abs(x-490)<(y-260)*grain(i+9)*.58;
  g.ellipse(x,y,grain(i+5)*41+1,1+grain(i+89)*1.64)
   .fill({color:warm?0xffe09b:0x733e6c,alpha:warm?.9:grain(i)*.45});
 }
 for(const [x,y,r] of [[512,437,1],[387,461,.4],[625,391,.67]]){
  g.moveTo(x-29*r,y).lineTo(x+22*r,y).lineTo(x+13*r,y+7*r).lineTo(x-20*r,y+7*r).fill(0x442d4e);
  g.poly([x-2*r,y-51*r,x-22*r,y-4*r,x-2*r,y-3*r]).fill(0xffe7a9);
  g.poly([x+2*r,y-44*r,x+2*r,y-4*r,x+18*r,y-6*r]).fill(0xce6257);
  g.ellipse(x,y+12*r,r*22,2*r).fill({color:0x4a3655,alpha:.58});
 }
 for(const [x,y,h] of [[684,424,65],[772,412,74],[856,390,141],[930,388,84],[980,376,121],
  [1110,404,120],[1182,413,74],[1062,438,140],[946,445,91],[840,460,80],[752,471,79],
  [62,428,185],[128,438,112],[186,425,65],[253,455,92],[318,476,62],[36,484,150],[161,478,116],[204,511,113]]){
  const w=h*.65;
  g.rect(x,y-h,w,h).fill(0xf6af73);
  g.poly([x+w,y-h,x+w+23,y-h+11,x+w+23,y,x+w,y]).fill(0x84425c);
  g.poly([x-6,y-h,x+w*.53,y-h-23,x+w+27,y-h+12,x+w*.96,y-h+5]).fill(0xa04352);
  g.poly([x-5,y-h,x+w*.53,y-h-23,x+w,y-h+1]).fill(0xf6bf7c);
  for(let a=1;a<4;a++)for(let b=1;b<4;b++){
   const xx=x+w*a/4,yy=y-h+h*b/4;
   g.roundRect(xx-4,yy-5,8,15,2).fill((a+b)%3?0x754054:0xffdc83);
   g.rect(xx-4,yy-5,3,14).fill(0xae5061);
  }
  g.rect(x+w*.6,y-h-23,9,23).fill(0xb24b51);
 }
 for(let i=0;i<22;i++){
  const x=i<11?910+i*23:151+(i-11)*16,y=530+30*grain(i),h=104+109*grain(56+i);
  g.moveTo(x-29,y).bezierCurveTo(x-39,y-h*.65,x,y-h,x+2,y-h)
   .quadraticCurveTo(x+42,y-h*.55,x+22,y).fill(i%2?0x1e3851:0x3e455d);
 }
 g.moveTo(-145,453).quadraticCurveTo(270,460,416,574).quadraticCurveTo(477,628,533,617)
 .quadraticCurveTo(694,404,1377,438).lineTo(1390,778).lineTo(-145,780).fill(0x30374d);
 for(let i=0;i<140;i++){
  const x=grain(i)*1541-163,y=485+grain(5*i+5)*206;
  if(Math.abs(x-590)>211)g.circle(x,y,grain(i*11)*46+15).fill(i%2?0x21384b:0x2b4052);
 }
 glint(g,460,382,7);
}
