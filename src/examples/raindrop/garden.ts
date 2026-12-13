import {Graphics} from 'pixi.js';
import {wash,bloom,grain,glint} from '../paint';
import {glass} from './motion';

function leaf(g:Graphics,x:number,y:number,d:number,h:number,w:number,color:number,vein:number){
 const a=x+d*.35,b=y-h*.66;
 g.moveTo(x,y).bezierCurveTo(x-w,y-h*.33,a-w,b,x+d,y-h)
  .bezierCurveTo(a+w,b,x+w,y-h*.33,x,y).fill(color);
 g.moveTo(x,y).quadraticCurveTo(x+d*.18,y-h*.52,x+d,y-h)
  .stroke({color:vein,width:2,alpha:.5});
}
function frond(g:Graphics,x:number,y:number,d:number,h:number,size:number,color:number,vein:number){
 const sx=(t:number)=>x+d*t*t,sy=(t:number)=>y-h*t;
 for(let i=1;i<12;i++){
  const t=i/12;
  for(const k of [-1,1]){
   const w=Math.sin(Math.PI*t)*size*(1+.12*Math.cos(i));
   const a=sx(t),b=sy(t);
   g.moveTo(a,b).quadraticCurveTo(a+w*k*.54,b-w*.47,a+w*k+d*.075,b-w*.42)
    .quadraticCurveTo(a+w*k*.42,b+w*.09,a,b+4).fill(color);
   g.moveTo(a,b).quadraticCurveTo(a+w*k*.52,b-w*.26,a+w*k+d*.075,b-w*.42).stroke({color:vein,width:1.6,alpha:.48});
  }
 }
 g.moveTo(x,y).quadraticCurveTo(x,y-h*.5,x+d,y-h).stroke({width:4,color,cap:'round'});
}
export function glasshouse(g:Graphics){
 g.rect(-160,-100,1650,940).fill(wash(0x102b4e,0x337892,0x80b893,0x173b58));
 g.circle(489,234,406).fill(bloom(0xffffa4));
 g.circle(489,234,138).fill(wash(0xfff0a6,0xf5b66f));
 g.ellipse(451,307,244,36).fill({color:0xffe6a3,alpha:.18});
 for(let i=0;i<60;i++){
  const x=grain(i+56)*1600-121,y=grain(i+23)*480;
  g.circle(x,y,1+grain(i)*5).fill({color:0xfdf6ab,alpha:.38*grain(i+120)});
 }
 for(let i=0;i<2;i++){
  const b=288+71*i;
  g.moveTo(-120,770).lineTo(-120,b+56);
  for(let j=0;j<=32;j++)g.quadraticCurveTo(j*50-102,b+grain(j+63*i)*99,j*50-75,b+grain(j*3+i*8)*86+42);
  g.lineTo(1450,790).closePath().fill({color:i?0x2a757a:0x7bb3a1,alpha:.82});
 }
 // Arched iron ribs in two depths. Rain runs down the outer pane.
 for(const x of [-120,310,740,1170]){
  g.moveTo(x,690).lineTo(x,173).bezierCurveTo(x,-61,x+422,-61,x+422,173).lineTo(x+422,690)
   .stroke({color:0x163951,width:10,alpha:.56});
  g.moveTo(x+6,500).lineTo(x+6,177).bezierCurveTo(x+8,-49,x+412,-49,x+416,177)
   .stroke({color:0xffecb1,width:3,alpha:.34});
 }
 for(const x of [374,408,481,538,662]){
  g.poly([x,159,x+57,159,x-175,582,x-267,582]).fill(wash('#ffecd916','#ffe79602'));
 }
 g.rect(-160,151,1540,8).fill({color:0x144159,alpha:.48});
 g.rect(-160,160,1540,2).fill({color:0xf1ffbe,alpha:.55});
 for(let i=0;i<24;i++){
  const x=60*i-80;
  leaf(g,x,619,grain(i+18)*180-110,94+grain(i*3)*222,65,i%2?0x14616c:0x295771,0x3f8280);
 }
 g.rect(-160,456,1630,375).fill(wash(0x186074,0x0b233c));
 for(let i=0;i<235;i++){
  const x=grain(i*9)*1540-101,y=grain(i*7)*274+462;
  g.ellipse(x,y,2+grain(i*2)*30,1+grain(i)).fill({color:x<503?0xf9db87:0x8fe7c8,alpha:grain(i+66)*.21});
 }
 for(let i=0;i<11;i++){
  const x=grain(i)*1440-90;
  leaf(g,x,747,grain(23+i)*260-125,100+grain(i*4)*161,78,0x12435a,0x286888);
 }
 g.rect(-140,-120,1460,900).fill({color:0x183154,alpha:.1});
 const haze=bloom(0xfde5a3,.24);
 for(let i=1;i<23;i++){
  const x=grain(i*4)*1330,y=120+grain(i*5)*517;
  g.circle(x,y,10+grain(i)*62).fill(haze);
 }

}
export function sidePane(g:Graphics){
 const x=glass;
 g.rect(x,-80,646,904).fill(wash('#84f7ff2e','#5fc0ca57','#153b6477'));
 g.poly([x+65,647,x+337,-70,x+422,-70,x+152,647]).fill({color:0xacfffd,alpha:.082});
 g.poly([x+199,595,x+447,-70,x+460,-70,x+211,595]).fill({color:0xbffffc,alpha:.14});
 g.rect(x,-80,17,887).fill(wash('#d4fff87b','#6ecfcdaa','#18576bc5'));
 g.rect(x,-80,3,888).fill(0xc9fcec);
 g.rect(x+16,-80,3,888).fill({color:0x092e49,alpha:.7});
 for(let i=0;i<47;i++){
  const a=x+26+grain(i)*536,b=grain(21+i)*724,r=2+grain(i*9+29)*7;
  g.ellipse(a,b+2,r,r*1.42).fill({color:0x093751,alpha:.31});
  g.ellipse(a,b,r,r*1.26).fill({color:0x70dada,alpha:.45});
  g.ellipse(a-r*.3,b-r*.33,r*.27,r*.33).fill({color:0xecfff4,alpha:.96});
 }
 glint(g,x+1,174,11,0xfeffe8);
 g.moveTo(x+39,754).quadraticCurveTo(1012,363,1259,331).stroke({color:0x173746,width:38});
 g.moveTo(x+41,745).quadraticCurveTo(1014,349,1259,321).stroke({color:0x469776,width:13});
 g.moveTo(x+70,390).quadraticCurveTo(1025,320,1315,345).quadraticCurveTo(1132,520,x+70,390)
  .fill(wash(0x71bf74,0x196761)).stroke({width:4,color:0x194350});
 g.moveTo(x+70,390).quadraticCurveTo(961,390,1233,359).stroke({width:4,color:0xb4dd77});
}
export function greenFrame(g:Graphics){
 for(let i=0;i<9;i++){
  const x=grain(i)*169-67;
  leaf(g,x,688,184*grain(i+31)-120,426*grain(i*6)+134,54,0x103850,0x2c7b76);
 }
 frond(g,78,682,109,365,78,0x255e62,0x6da872);
 frond(g,1258,676,-96,463,89,0x224e57,0x82bd66);
 for(const [a,b,size] of [[169,647,.73],[247,653,.45],[1134,556,.97],[1203,530,.59],[1030,594,.47]]){
  const c=b-size*168;
  g.moveTo(a+43,794).quadraticCurveTo(a-38*size,b-76*size,a,c).stroke({color:0x16384a,width:14*size});
  g.moveTo(a+37,794).quadraticCurveTo(a-41*size,b-76*size,a,c).stroke({color:0x79a762,width:6*size});
  g.circle(a,c,115*size).fill(bloom(0xffc767,.39));
  for(let j=0;j<7;j++){
   const h=j*2*Math.PI/7,d=Math.cos(h)*size,s=Math.sin(h)*size;
   g.moveTo(a,c).bezierCurveTo(a+31*d+22*s,c+33*s-22*d,a+54*d-32*s,c+57*s+32*d,a,c)
    .fill(j%2?0xf88a49:0xffae51).stroke({color:0xffce70,width:.85});
  }
  g.circle(a,c,15*size).fill(0xffe983);
  g.circle(a,c,7*size).fill(0xfff9c8);
 }
 for(let i=0;i<8;i++){
  const x=1169+grain(i)*206;
  leaf(g,x,780,grain(i)*162-171,307*grain(i*7)+165,40,0x0d3345,0x236658);
 }
 for(let i=0;i<25;i++){
  const x=grain(i*71)*1570-202;
  leaf(g,x,781,330*grain(23+i)-195,130*grain(i*6)+80,54,i%2?0x081d38:0x0a2b3d,0x145355);
 }
 frond(g,30,722,166,224,69,0x0d293e,0x358a79);
 frond(g,1030,757,-89,267,72,0x0d293e,0x358a79);
 for(let i=0;i<11;i++){
  const x=grain(i)*1602-139;
  g.moveTo(x,-86).quadraticCurveTo(x+48,-21,x+13,60*grain(i*46)).stroke({color:0x163d48,width:8});
  leaf(g,x+12,-28,43-95*grain(i),-36-grain(i)*117,28,0x123848,0x33816c);
 }
}
