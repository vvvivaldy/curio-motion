import {Graphics} from 'pixi.js';
import {wash,bloom,grain,glint} from '../paint';

const ink=0x14162c;
const rim={color:ink,width:3.3,join:'round' as const};
const tau=Math.PI*2;
const palette=[0x963448,0x964638,0x2d6871,0x294460,0x94453a,0xc77a43,0x465573,0x2e5960];

function shelf(g:Graphics,left:number,right:number,y:number){
 g.rect(left,y-175,right-left,180).fill(0x151329);
 let x=left+12;
 for(let i=0;x<right-9;i++){
  const j=x+y,h=65+Math.round(grain(j+272)*82),w=14+Math.round(grain(j+88)*24);
  if(x+w>right)break;
  const color=palette[Math.floor(grain(j)*palette.length)];
  g.roundRect(x,y-h,w,h,4).fill(color).stroke({color:0x100e23,width:2});
  g.rect(x+3,y-h+5,3,h-10).fill({color:0xffb95a,alpha:.31});
  g.rect(x+w*.58,y-h+2,w*.4,h-2).fill({color:0x0d152b,alpha:.49});
  for(const a of [9,14,h-16,h-9])g.rect(x+1,y-h+a,w-2,2).fill({color:0xffb450,alpha:.62});
  if(i%3===0)g.roundRect(x+4,y-h+20,w-8,h*.29,2).fill(0x301c32).stroke({width:1,color:0xd59955});
  if(i%2!==0)glint(g,x+w/2,y-h*.51,w*.31,0xedc074,.75);
  x+=w+2;
 }
 g.rect(left,y,right-left,16).fill(0x613047).stroke(rim);
 g.rect(left,y,right-left,4).fill(0xbb6553);
 g.rect(left,y+16,right-left,13).fill(0x231529);
}

function moon(g:Graphics){
 // All night details are drawn inside the round window, without a raster backdrop.
 const cx=952,cy=239,r=288;
 const window=(radius:number,color:number,width:number)=>g.circle(cx,cy,radius).stroke({color,width});
 g.circle(cx,cy,r).fill(wash(0x161b47,0x185882,0x37a4ad,0xfbc573));
 for(let k=0;k<166;k++){
  const a=grain(231+k)*tau,d=Math.sqrt(grain(50*k+2))*r;
  const x=cx+Math.sin(a)*d,y=cy+Math.cos(a)*d;
  if(y<302)g.circle(x,y,.6+grain(k*45)*1.5).fill({color:0xffefb5,alpha:.27+grain(41+k)*.65});
 }
 for(const [x,y] of [[814,81],[732,237],[938,108],[788,174],[1164,232],[966,291],[1137,312],[835,313]]){
  glint(g,x,y,4+grain(x)*8,0xc8f7ed);
 }
 g.circle(1040,142,171).fill(bloom(0xfde49e,.7));
 g.circle(1040,142,77).fill(wash(0xfff6d2,0xffffda,0xfbb86e));
 for(const [x,y,d] of [[1026,97,11],[1080,180,8],[1007,164,9],[1095,136,9],[1020,150,4],[1018,114,4],[1083,114,5],[998,177,3]]){
  g.circle(x,y,d).fill({color:0xf4af72,alpha:.34});
 }
 for(const [x,y,n] of [[958,191,177],[974,198,100],[991,92,55],[827,165,113],[784,288,155],[1098,244,81],[768,261,53]]){
  g.moveTo(x,y).quadraticCurveTo(x+n*.52,y-8,x+n,y).lineTo(x+n*.65,y+3).fill({color:0xc2eadc,alpha:.5});
 }
 // Ogee rooftops, tiny lit windows and distant chimneys.
 for(let row=0;row<2;row++){
  for(let i=0;i<14;i++){
   const x=696+i*36+row*15;
   const top=292+row*55+grain(i+row*10)*68;
   const bottom=cy+Math.sqrt(r*r-(x-cx)**2)-9;
   const peak=top-(15+grain(i+37)*36);
   const color=row?0x163754:0x26718a;
   if(bottom<top)continue;
   g.poly([x-21,bottom,x-21,top,x-25,top,x,peak,x+22,top,x+15,top,x+15,bottom]).fill(color);
   g.poly([x-23,top,x,peak,x,top]).fill(row?0x19314a:0x1e526e);
   if(i%4===0)g.rect(x+4,top-38,5,39).fill(color);
   for(let p=0;p<3;p++)for(let q=0;q<4;q++){
    const y=top+7+q*14;
    if(y<bottom-7&&grain(x+p+19*q)>.36)g.roundRect(x-14+p*9,y,5,8,2).fill({color:0xffc971,alpha:row?.86:.61});
   }
  }
 }
 for(const i of [-1,1]){
  const x=cx+i*165;
  g.rect(x-7,cy-235,14,470).fill(0x101f39);
  g.rect(x-8,cy-234,3,452).fill(0x3f7884);
 }
 g.rect(cx-r,cy+18,2*r,16).fill(0x142440);
 g.rect(cx-r,cy+18,2*r,3).fill(0x62adad);
 window(r+5,0x482337,51);window(r,0x112339,26);window(r-12,0x43838c,3);
 window(r+18,0xc0794b,5);window(r+24,0x14182f,5);
 for(let i=0;i<72;i++){
  const a=tau*i/72;
  g.circle(cx+302*Math.cos(a),cy+302*Math.sin(a),i%3===0?3.9:1.55).fill(0xf1ad60);
 }
}

export function workshop(g:Graphics){
 g.rect(-160,-100,1600,910).fill(wash(0x171629,0x472136,0x242239));
 for(let i=0;i<7;i++){
  const x=309+i*60;
  g.rect(x,-90,51,735).fill(i%2?0x332037:0x422239);
  g.rect(x,-90,4,735).fill(0x552c3d);
  for(let k=0;k<18;k++){
   const y=k*36-18;
   g.poly([x+27,y,x+36,y+14,x+27,y+28,x+18,y+14]).stroke({color:0x794039,width:2,alpha:.32});
  }
 }
 for(let i=0;i<5;i++){
  shelf(g,-122,325,-29+i*154);shelf(g,1225,1456,-29+i*154);
 }
 for(const x of [300,621,1232]){
  g.rect(x,-77,28,730).fill(0x382339).stroke(rim);
  g.rect(x+8,-77,5,730).fill(0x8e4546);
  g.rect(x+17,-77,3,730).fill(0x592c3c);
 }
 g.rect(-180,-100,1600,880).fill({color:0x0e1329,alpha:.46});
 g.circle(186,285,429).fill(bloom(0xc85645,.27));
 moon(g);
 // A hanging lamp. Two glass shells under an enamel hood.
 g.rect(144,-100,6,265).fill(ink);
 g.circle(147,114,17).stroke({color:0xbc7355,width:7});
 g.roundRect(126,127,42,42,11).fill(0x7d3640).stroke(rim);
 g.circle(147,206,157).fill(bloom(0xf5762e,.84));
 g.circle(147,212,59).fill(wash(0xff994d,0xfffa96,0xe86430)).stroke({color:0xf9bd68,width:5});
 g.circle(147,210,29).fill(0xffffc5);
 g.moveTo(50,193).quadraticCurveTo(85,180,100,148).lineTo(194,148)
   .quadraticCurveTo(211,181,244,193).closePath().fill(wash(0x163d52,0x388084,0x142739)).stroke(rim);
 g.roundRect(47,186,200,11,5).fill(0xf9a348).stroke(rim);
 for(let i=-1;i<=1;i++)g.moveTo(147+i*53,197).quadraticCurveTo(147+i*49,251,147+i*21,267)
   .stroke({color:0x672b33,width:4});
 g.ellipse(147,267,28,8).fill(0x793038).stroke(rim);
 g.circle(147,225,172).fill(bloom(0xffa336,.55));
 // Bound ledgers at the back edge of the table.
 for(let i=0;i<6;i++){
  const x=-35+grain(i+110)*59,y=451-33*i,w=253-13*i;
  g.roundRect(x,y,w,33,12).fill(palette[i]).stroke(rim);
  g.roundRect(x+18,y+6,w-12,21,6).fill(0xc18a6c).stroke(rim);
  for(let k=0;k<3;k++)g.rect(x+22,y+10+k*6,w-18,2).fill(0x80475a);
 }
 g.rect(-170,-90,1600,800).fill({color:0x12142a,alpha:.14});
}

export function desk(g:Graphics){
 g.rect(-170,512,1610,320).fill(wash(0x7d3e42,0xb95c42,0x5f2836,0x2a192b));
 for(let i=0;i<155;i++){
  const x=grain(i*138)*1450-80,y=grain(44+i)*194+516;
  const a=28+grain(i*25)*199;
  g.moveTo(x,y).quadraticCurveTo(x+a*.35,y-5,x+a,y-12)
   .stroke({color:i%3===0?0xffbe71:0x54283a,width:1+grain(i+44)*2.1,alpha:.25});
 }
 g.circle(239,545,371).fill(bloom(0xec884a,.5));
 for(let i=0;i<6;i++){
  const x=26+i*230;
  g.moveTo(x,510).lineTo(x-200,733).stroke({color:0x45223a,width:4,alpha:.61});
  g.moveTo(x+2,511).lineTo(x-188,727).stroke({color:0xfb914d,width:2,alpha:.48});
 }
 // Leather pad, ruled and sewn.
 g.poly([213,508,1037,501,1159,681,87,693]).fill(0x442236).stroke(rim);
 g.poly([224,511,1031,504,1144,673,109,685]).fill(wash(0x3a394a,0x414359,0x272239)).stroke({color:0xd37f4c,width:3});
 for(let i=0;i<62;i++){
  const x=125+i*16.1;
  g.moveTo(x,678-(x-125)*.011).lineTo(x+8,678-(x-125)*.011).stroke({color:0xbd704d,width:1.8});
 }
}

function leaf(g:Graphics,x:number,y:number,a:number,length:number,color:number){
 const u=Math.cos(a),v=Math.sin(a);
 const ex=x+length*u,ey=y+length*v;
 g.moveTo(x,y).quadraticCurveTo(x+length*.4*u-18*v,y+length*.4*v+18*u,ex,ey)
   .quadraticCurveTo(x+length*.62*u+17*v,y+length*.62*v-17*u,x,y).fill(color);
 g.moveTo(x,y).lineTo(ex,ey).stroke({color:0x90b66e,width:1.5,alpha:.57});
}

export function tools(g:Graphics){
 // Foliage and an ink pot edge the image. Keep the centre clear for the book.
 for(let i=0;i<15;i++){
  const x=1266+grain(i)*56,y=513+grain(i+7)*70,tx=1090+grain(i+51)*186,ty=298+147*grain(i+3);
  const a=Math.atan2(ty-y,tx-x);
  g.moveTo(x,y).quadraticCurveTo(x-10,y-90,tx,ty).stroke({color:0x182b39,width:6});
  for(let k=1;k<=5;k++){
   const t=k*.2;
   leaf(g,x*(1-t)+tx*t,y*(1-t)+ty*t,a-.68+1.24*(k%2),38+grain(i+k)*45,[0x153144,0x21535b,0x347362,0x28726b][(i+k)%4]);
  }
 }
 g.ellipse(1244,595,141,25).fill({color:0x16132b,alpha:.48});
 g.poly([1114,499,1322,499,1321,610,1140,610]).fill(wash(0xc77543,0x77333a,0x391f31)).stroke(rim);
 g.roundRect(1104,474,247,40,9).fill(0xa24a40).stroke(rim);
 for(let i=0;i<9;i++){
  const x=1143+i*21;g.poly([x,528,x+10,552,x,576,x-10,552]).fill(i%2?0x732f37:0xd58546);
 }
 g.ellipse(112,656,166,35).fill({color:0x110e27,alpha:.57});
 // Brass spool of binding thread.
 g.ellipse(177,632,46,16).fill(0xbe6e3f).stroke(rim);
 g.rect(141,554,72,76).fill(0xd58e56).stroke(rim);
 for(let n=0;n<21;n++){
  const y=556+n*3.5;
  g.moveTo(144,y).quadraticCurveTo(175,y+10,211,y)
   .stroke({color:[0xb03537,0xf46d43,0xbe2933,0xe95638][n%4],width:4});
 }
 g.ellipse(177,554,46,16).fill(0xffba57).stroke(rim);
 g.ellipse(177,554,16,6).fill(0x492135);
 g.moveTo(205,621).bezierCurveTo(240,657,390,634,361,670)
 .bezierCurveTo(341,695,296,655,386,657).quadraticCurveTo(436,651,461,681)
 .stroke({color:0xf0613f,width:4,cap:'round'});
 g.moveTo(-26,652).lineTo(-18,536).quadraticCurveTo(96,550,127,532).lineTo(129,658)
   .quadraticCurveTo(44,678,-26,652).fill(wash(0x386370,0x153147,0x111332)).stroke(rim);
 for(let i=0;i<9;i++){
  const x=36+i*9,px=-37+i*24,y=346+grain(i+9)*119;
  g.moveTo(x,540).lineTo(px,y).stroke({color:ink,width:14});
  g.moveTo(x,540).lineTo(px,y).stroke({color:i%3===0?0xe4aa51:0xa84643,width:8});
  g.poly([px-6,y,px+6,y,px+(px-x)*.12,y-23]).fill(0xffcf88);
 }
 g.ellipse(46,540,84,12).stroke({color:0xab6640,width:11});
 for(let i=0;i<5;i++)glint(g,12+i*20,575+19*grain(i),6,0xbf8656);
}
