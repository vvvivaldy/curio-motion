import type {Graphics} from 'pixi.js';
import type {Point2} from '../../core/spatial';
import {mix,tween} from '../../core/time';
import {wash,bloom,glint} from '../paint';
import type {PagePose} from './motion';

const ink=0x221429;
const edge={color:ink,width:4,cap:'round' as const,join:'round' as const};
export const paints=()=>({
 skin:wash(0xffc073,0xf49356,0xcc583e), hand:wash(0xffbd73,0xf68f4a,0xd46643),
 cheek:bloom(0xf24a47,.71), faceLight:bloom(0xffe684,.72), linen:wash(0x328c92,0x186171,0x12304e),
 collar:wash(0x43b9ac,0x167487,0x173252), apron:wash(0x603042,0x402236,0x231e33),
 hair:wash(0x75283e,0x491b34,0x24152c), fringe:wash(0x923440,0x5c2038,0x38182d),
 glass:wash(0xbde9ce,0xfffaeb), brass:wash(0xfff39e,0xf7a43c,0xcf6033),
 ribbon:wash(0xfa6336,0xc63834,0x892639),
 aureole:bloom(0xffb333,.91), halo:bloom(0xffed64,.91), sun:bloom(0xffed91,.61),
 fibre:wash(0x306073,0x11233d),shade:bloom(0x2a1325,.53), fire:bloom(0xffffb0,.88),
});
export type Paint=ReturnType<typeof paints>;

export function torso(g:Graphics,p:PagePose,v:Paint){
 const x=p.face[0]-11,y=p.face[1]+116;
 const [sx,sy]=p.shoulder,[fx,fy]=p.distant;
 g.moveTo(sx-68,565).quadraticCurveTo(sx-87,sy-19,sx+41,sy-34)
  .lineTo(x-25,y-23).lineTo(x+89,y-19)
  .bezierCurveTo(fx+34,fy-13,fx+86,430,fx+75,564)
  .closePath().fill(v.linen).stroke(edge);
 g.moveTo(x-47,y-58).lineTo(x+58,y-58).lineTo(x+65,y+21)
  .quadraticCurveTo(x+42,y+75,x-61,y+16).closePath().fill(0xa74339).stroke(edge);
 g.moveTo(x-56,y+9).quadraticCurveTo(x-21,y+53,x+69,y+25)
  .lineTo(x+64,y-11).quadraticCurveTo(x+49,y+14,x-40,y-35).fill(0x682837);
 // Burnished apron, twill ribbon and brass hardware respond to the lean.
 g.moveTo(sx+48,sy+53).quadraticCurveTo(x+37,y+109,fx+41,fy+8)
  .lineTo(fx+90,558).lineTo(sx+40,556).closePath().fill(v.apron).stroke(edge);
 g.moveTo(sx+71,sy+57).lineTo(sx+52,sy-31).quadraticCurveTo(sx+62,sy-39,sx+82,sy-38)
  .lineTo(sx+103,sy+66).fill(0x9b4838).stroke(edge);
 g.moveTo(fx+12,fy+31).lineTo(fx-31,fy-43).lineTo(fx-10,fy-41).lineTo(fx+33,fy+19).fill(0xa4503b).stroke(edge);
 for(const [u,w] of [[sx+86,sy+57],[fx+20,fy+21]]){
  g.circle(u,w,11).fill(v.brass).stroke(edge);
  g.circle(u,w,4).fill(0x763344);
 }
 g.moveTo(x-31,y+4).quadraticCurveTo(x-1,y+51,x+59,y+43)
  .lineTo(x+33,y+82).quadraticCurveTo(x-20,y+65,x-45,y+25)
  .closePath().fill(v.collar).stroke(edge);
 g.poly([x+65,y+42,x+61,y+17,x+73,y+1,x+96,y+46,x+87,y+63]).fill(v.collar).stroke(edge);
 g.moveTo(x-70,y-38).quadraticCurveTo(x+20,y+7,x+74,y-21)
  .lineTo(x+77,y+19).quadraticCurveTo(x+34,y+70,x-76,y+4).closePath().fill(v.ribbon).stroke(edge);
 g.moveTo(x-67,y-2).quadraticCurveTo(x+14,y+33,x+61,y+9).quadraticCurveTo(x+9,y+49,x-67,y-2).fill(0xf97f43);
 g.circle(x+66,y+31,19).fill(0xc03735).stroke(edge);
 glint(g,x+65,y+27,11,0xffb052);
 g.moveTo(x+70,y+45).quadraticCurveTo(x+81,y+83,x+51,y+119)
  .lineTo(x+80,y+105).lineTo(x+96,y+117).quadraticCurveTo(x+103,y+61,x+75,y+42)
  .fill(v.ribbon).stroke(edge);
}
function hair(g:Graphics,p:PagePose,v:Paint,front:boolean){
 if(!front){
  const u=-117-7*p.speed+5*p.surprise,h=-70-9*p.shock;
  g.circle(u,h,77).fill(v.hair).stroke(edge);
  for(const [m,n,r] of [[-43,16,36],[-31,-35,41],[6,-43,37],[-20,38,47],[18,30,39]]){
   g.circle(u+m,h+n,r).fill(v.hair);
  }
  g.moveTo(u-72,h+9).bezierCurveTo(u-103,h-71,u+31,h-95,u+23,h-47)
   .bezierCurveTo(u+14,h-72,u-81,h-43,u-72,h+9).fill(0xb44843);
  g.moveTo(u-78,h-4).quadraticCurveTo(u-70,h-77,u-25,h-78)
   .stroke({color:0xff9f4f,width:4,cap:'round'});
  g.moveTo(u-25,h+69).quadraticCurveTo(u-75,h+74,u-79,h+15)
   .quadraticCurveTo(u-65,h+47,u-25,h+69).fill(0x481d33);
  // A sharpened pencil through the knot.
  g.moveTo(u-71,h-63).lineTo(u+35,h+61).stroke({color:ink,width:15,cap:'round'});
  g.moveTo(u-71,h-63).lineTo(u+35,h+61).stroke({color:0xf8a233,width:10,cap:'round'});
  g.moveTo(u-76,h-69).lineTo(u-66,h-57).stroke({color:0xb32940,width:10,cap:'round'});
  g.moveTo(u-52,h+37).quadraticCurveTo(u-5,h-10,u+49,h-23).stroke({color:0xc23841,width:21});
  g.moveTo(u-50,h+34).quadraticCurveTo(u-7,h-8,u+45,h-22).stroke({color:0xfb7442,width:4});
  g.moveTo(-14,-134).bezierCurveTo(-150,-132,-153,-17,-117,27)
   .bezierCurveTo(-135,83,-80,109,-25,92).lineTo(69,-93).closePath().fill(v.hair).stroke(edge);
  g.moveTo(-132,-46).quadraticCurveTo(-147,38,-96,63).quadraticCurveTo(-162,36,-132,-46).fill(0x9a3e45);
  return;
 }
 // Broad side sweep with separate locks. Drawn with the head pivot.
 g.moveTo(-97,24).bezierCurveTo(-148,-21,-119,-127,-39,-147)
  .bezierCurveTo(-6,-173,81,-155,104,-127)
  .bezierCurveTo(139,-137,170,-91,137,-54)
  .quadraticCurveTo(126,-35,101,-43).quadraticCurveTo(117,-53,113,-79)
  .bezierCurveTo(62,-55,19,-68,-31,-43)
  .quadraticCurveTo(-62,-22,-73,25).closePath().fill(v.fringe).stroke(edge);
 g.moveTo(-122,-35).bezierCurveTo(-122,-115,-43,-157,11,-151)
  .quadraticCurveTo(-88,-115,-122,-35).fill(0xcd4f3d);
 g.moveTo(-102,-63).quadraticCurveTo(-65,-142,38,-142)
  .quadraticCurveTo(-28,-123,-102,-63).fill(0x9d3540);
 g.moveTo(-72,-40).quadraticCurveTo(-15,-92,71,-94)
  .quadraticCurveTo(5,-70,-35,-42).quadraticCurveTo(-54,-28,-71,9).fill(0x3c192e);
 g.moveTo(-47,-130).bezierCurveTo(7,-166,89,-144,113,-130)
  .quadraticCurveTo(81,-159,27,-146).fill(0xd25342);
 g.moveTo(20,-110).quadraticCurveTo(91,-97,113,-117).quadraticCurveTo(89,-74,20,-110).fill(0x9a3740);
 g.moveTo(-115,-73).bezierCurveTo(-84,-136,-2,-167,62,-149)
  .stroke({width:4,color:0xff9b54,cap:'round'});
 g.moveTo(88,-134).quadraticCurveTo(139,-137,143,-83)
  .stroke({width:4,color:0xf38052,cap:'round'});
 g.moveTo(-96,-12).bezierCurveTo(-67,2,-86,51,-58,54)
  .bezierCurveTo(-77,38,-51,-7,-45,-27)
  .quadraticCurveTo(-94,-45,-96,-12).fill(0x43182e);
 const w=17*p.speed-9*p.shock;
 g.moveTo(64,-129).bezierCurveTo(162,-128,117+w,-38,75+w,-53)
  .quadraticCurveTo(100+w,-44,115+w,-75).quadraticCurveTo(119,-111,64,-129)
  .fill(0x792438).stroke({width:2.8,color:0x47172e});
 g.moveTo(89,-133).quadraticCurveTo(101,-166,130,-153)
  .quadraticCurveTo(104,-161,103,-129).fill(0x831f37);
}

export function portrait(g:Graphics,p:PagePose,v:Paint){
 hair(g,p,v,false);
 const t=p.track,m=p.smile,h=p.surprise;
 const shift=12*t;
 const eyeLine=10-4*t;
 g.moveTo(-92,32).bezierCurveTo(-131,-57,-60,-111,10,-109)
  .bezierCurveTo(97,-120,110,-75,113,-17).quadraticCurveTo(114,11,120,31)
  .bezierCurveTo(134,88,78,129,19,122)
  .quadraticCurveTo(-60,118,-92,32).fill(v.skin).stroke(edge);
 g.moveTo(-95,3).bezierCurveTo(-47,112,23,127,99,92)
  .quadraticCurveTo(43,149,-35,108).quadraticCurveTo(-74,84,-95,3).fill(0xae453e);
 g.moveTo(-80,-5).quadraticCurveTo(-13,-49,48,-41)
  .quadraticCurveTo(95,-52,101,-77).lineTo(-72,-80).fill(0xb3473c);
 g.circle(-84,33,32).fill(0xf28a4c).stroke(edge);
 g.moveTo(-99,37).bezierCurveTo(-111,9,-65,9,-78,46)
 .quadraticCurveTo(-83,30,-98,50).fill(0xb4473e);
 const sway=9*p.speed-7*h;
 g.ellipse(-87+sway*.5,73,9,16).stroke({color:ink,width:7});
 g.ellipse(-87+sway*.5,73,9,16).stroke({color:0xffbe55,width:4});
 g.circle(-87,58,5).fill(0xffda74);
 glint(g,-87+sway,91,9,0xffdb68);
 hair(g,p,v,true);
 g.circle(-16+shift,57,51).fill(v.cheek);
 g.circle(98,49,29).fill(v.cheek);
 for(let i=0;i<5;i++)g.circle(-38+i*9+shift,51+i%2*4,2+i%2*.5).fill(0xa9433b);

 // The upper lip changes first. Delay the cheek lift until the visitor settles.
 const u=51+shift,w=83+5*h-3*m;
 if(h>.025)g.ellipse(u+2,w,9*h,11*h).fill(0x651e30);
 if(h>.025)g.ellipse(u+2,w+5,5*h,2*h).fill(0xd9534b);
 g.moveTo(u-18-7*m,w+1-m*7).quadraticCurveTo(u,w+11*m-9*p.strain,u+16,w-3*m)
   .stroke({width:4.5,alpha:1-h,color:0x592033,cap:'round'});
 if(m>.02)g.moveTo(u-26,w-3).quadraticCurveTo(u-22,w-11,u-15,w-9)
  .stroke({color:0xb54a39,width:2.7,alpha:m,cap:'round'});
 g.moveTo(u-8,w+11).quadraticCurveTo(u+3,w+14,u+10,w+10)
  .stroke({width:3.8,color:0xf99755,cap:'round'});

 const near=-6+shift,far=81+shift*.64;
 const light=p.level*(1-tween(p.f,236,255)+tween(p.f,267,280)-tween(p.f,304,317));
 const relaxed=1-.18*m-.24*p.strain;
 // Nose, bridge and spectacles share two centres across the turn.
 g.moveTo(-77,6).lineTo(near-38,eyeLine-4).stroke({color:ink,width:11});
 g.moveTo(-77,4).lineTo(near-38,eyeLine-5).stroke({color:0xf4af56,width:4});
 g.moveTo(near+34,eyeLine-1).quadraticCurveTo(53,-4,far-31,eyeLine-5).stroke({color:ink,width:12});
 g.moveTo(near+34,eyeLine-2).quadraticCurveTo(53,-5,far-31,eyeLine-6).stroke({color:0xffc362,width:5});
 for(const [x,y,rx,ry,side] of [[far,eyeLine-3,36-3*t,40,1],[near,eyeLine,46,46,-1]]){
  const k=side===1?.79:1;
  g.ellipse(x,y,rx,ry).fill({fill:v.glass,alpha:.27})
    .stroke({color:ink,width:11});
  g.ellipse(x,y,rx,ry).stroke({fill:v.brass,width:6});
  const o=p.eyeOpen*(relaxed+.22*h),l=25*k,b=24*o;
  const ex=x-3,ey=y+2;
  if(o>.12){
   g.moveTo(ex-l,ey).bezierCurveTo(ex-l,ey-b*1.28,ex+l*.9,ey-b*1.49,ex+l,ey-2)
     .bezierCurveTo(ex+l,ey+b*1.38,ex-l,ey+b*1.14,ex-l,ey)
     .fill(0xfff9d1);
   const cx=ex+p.eyeX*k,cy=ey+p.eyeY*o;
   const radius=14-h*2.7;
   g.ellipse(cx,cy,radius*k,radius*1.08*o).fill(0x43263b);
   g.ellipse(cx+1,cy+o,10*k,11*o).fill(0x1b1530);
   g.ellipse(cx-4,cy-5*o,4.7*k,4.6*o).fill(0xfffbee);
   g.ellipse(cx+4,cy+5*o,2.4*k,2.1*o).fill(0x76dae2);
   if(light>.02)g.circle(cx+6,cy+3,4.25).fill({color:0xffff8c,alpha:light});
  }
  g.moveTo(ex-l-4,ey-5).lineTo(ex-l,ey)
   .bezierCurveTo(ex-l,ey-b*1.28,ex+l*.9,ey-b*1.49,ex+l,ey-2)
   .stroke({color:0x37172c,width:4.2,cap:'round'});
  g.moveTo(x-rx+10,y-4).quadraticCurveTo(x-rx+12,y-19,x-rx+24,y-25)
    .stroke({color:0xfffdea,alpha:.51,width:6,cap:'round'});
  g.moveTo(x-rx+4,y-22).quadraticCurveTo(x-3,y-ry-13,x+rx-11,y-26)
    .stroke({color:0xffef99,width:2.8,cap:'round'});
  const height=y-46-17*h+8*p.strain+3*m;
  g.moveTo(x-23*k,height-3*side+5*p.strain*(-side)).quadraticCurveTo(x-2,height-10-10*h,x+19*k,height+side*(4+7*p.strain))
   .stroke({color:0x4c1930,width:8.5,cap:'round'});
  if(light>.01){
   g.ellipse(x+rx*.32,y+ry*.39,rx*.59,ry*.5).fill({fill:v.faceLight,alpha:light});
   glint(g,x+rx*.5,y+ry*.51,10*light,0xffffba,light);
  }
  g.circle(x-rx,y,5).fill(0xffdb78).stroke({color:ink,width:1.9});
 }
 g.moveTo(35+shift,19).quadraticCurveTo(50+shift,23,55+shift,41)
   .quadraticCurveTo(55+shift,55,33+shift,52).fill(0xea7340)
   .stroke({color:0x862d32,width:3.3,cap:'round'});
 g.ellipse(47+shift,38,5.6,4).fill(0xffcc76);
 const shine=light*.34+p.level*tween(p.f,305,311)*.17;
 if(shine>.01)g.circle(66,86,118).fill({fill:v.faceLight,alpha:shine});
 g.moveTo(-83,31).quadraticCurveTo(-64,16,-61,-6).stroke({color:0xf49c56,width:3,cap:'round'});
}

function sleeve(g:Graphics,shoulder:Point2,elbow:Point2,wrist:Point2,near:boolean){
 const [sx,sy]=shoulder,[ex,ey]=elbow,[wx,wy]=wrist;
 const theta=Math.atan2(wy-ey,wx-ex),c=Math.cos(theta),s=Math.sin(theta);
 const band=(x:number,y:number):Point2=>[wx+x*c-y*s,wy+x*s+y*c];
 const end=band(-32,0);
 const line=(w:number,drop:number,color:number)=>{
  if(!near){
   // Round the bend along the two bones, keeping both tangents continuous.
   g.moveTo(sx,sy+drop).lineTo(mix(sx,ex,.53),mix(sy,ey,.53)+drop)
    .quadraticCurveTo(ex,ey+drop,mix(ex,end[0],.58),mix(ey,end[1],.58)+drop)
    .lineTo(end[0],end[1]+drop).stroke({color,width:w,join:'round',cap:'round'});
   return;
  }
  g.moveTo(sx,sy+drop).quadraticCurveTo(ex,sy+30+drop,ex,ey+drop)
   .quadraticCurveTo(mix(ex,end[0],.46),mix(ey,end[1],.46)+drop+13,end[0],end[1]+drop)
   .stroke({color,width:w,join:'round',cap:'round'});
 };
 const width=near?115:94;
 line(width+8,0,ink);line(width,0,near?0x13314e:0x13253f);
 line(width*.8,-width*.082,near?0x195d70:0x17475b);
 line(width*.56,-width*.17,near?0x237984:0x1d5260);
 line(width*.18,-width*.32,near?0x419a97:0x216574);
 // Fold direction follows the outside of the elbow and the cuff.
 if(near)for(const d of [4,23]){
  g.moveTo(ex-47+d,ey-47).quadraticCurveTo(ex-7+d,ey-4,ex+31+d,ey-7)
   .quadraticCurveTo(ex-19+d,ey+8,ex-47+d,ey-47)
   .fill({color:0x113652,alpha:.71});
 }
 for(const i of (near?[1,2,3]:[1,2])){
  const offset=-48-i*20;
  const depth=near?1:tween(Math.hypot(wx-ex,wy-ey),-offset+18,-offset+48);
  g.moveTo(...band(offset-29,-31)).quadraticCurveTo(...band(offset+9,-21),...band(offset+3,28))
    .quadraticCurveTo(...band(offset+24,-23),...band(offset-29,-31)).fill({color:0x142946,alpha:.43*depth});
 }
}


function cuff(g:Graphics,elbow:Point2,wrist:Point2,v:Paint,small=false){
 const [x,y]=wrist;
 const a=Math.atan2(y-elbow[1],x-elbow[0]);
 const u=Math.cos(a),r=Math.sin(a);
 const b=(m:number,n:number):Point2=>[x+m*u-n*r,y+m*r+n*u];
 const h=small?45:59;
 const section=(left:number,right:number,q:number,color:number|Paint['linen'])=>{
  g.moveTo(...b(left,-q)).quadraticCurveTo(...b((left+right)*.5,-q-7),...b(right,-q))
   .quadraticCurveTo(...b(right+11,0),...b(right,q))
   .quadraticCurveTo(...b((left+right)*.5,q+4),...b(left,q))
   .quadraticCurveTo(...b(left+9,0),...b(left,-q))
   .fill(color).stroke({color:ink,width:3});
 };
 section(-30,9,h-14,0xffd78e);
 section(-56,-6,h,small?0x175968:v.collar);
 for(const d of [-48,-14]){
  g.moveTo(...b(d,-h+2)).quadraticCurveTo(...b(d+10,0),...b(d,h-2)).stroke({width:2.5,color:0xffae51});
 }
 for(const i of [-2,-1,0,1,2]){
  const n=i*(small?17:21);
  const x=-25-Math.abs(i);
  g.poly([...b(x,n-8),...b(x+6,n),...b(x,n+8),...b(x-7,n)]).fill(i%2?0x80e5c7:0xfebf65);
 }
 g.circle(...b(-23,17),8.6).fill(v.brass).stroke({color:ink,width:2});
 g.circle(...b(-23,17),3.7).fill(0x802831);
}

// The nearer hand turns palm-in to lift the board. The thumb and four
// curled fingertips share the palm outline, also when the grip relaxes.
function leadHand(g:Graphics,p:PagePose,v:Paint){
 const [x,y]=p.front,[wx,wy]=p.frontWrist;
 const a=Math.atan2(wy-p.frontElbow[1],wx-p.frontElbow[0]);
 const b=(u:number,z:number):Point2=>[wx+u*Math.cos(a)-z*Math.sin(a),wy+u*Math.sin(a)+z*Math.cos(a)];
 const reach=13*(1-p.grip);
 const h=(u:number,z:number):Point2=>[x+u+reach*Math.max(0,(u+20)/48),y+z];
 g.moveTo(...b(-17,-26)).bezierCurveTo(...b(24,-22),...h(-40,-31),...h(-14,-32))
  .bezierCurveTo(...h(-1,-33),...h(21,-29),...h(23,-22))
  .quadraticCurveTo(...h(26,-13),...h(15,-13))
  .lineTo(...h(2,-14))
  .quadraticCurveTo(...h(25,-10),...h(27,5))
  .quadraticCurveTo(...h(27,13),...h(19,12))
  .quadraticCurveTo(...h(18,23),...h(8,19))
  .quadraticCurveTo(...h(6,29),...h(-5,25))
  .quadraticCurveTo(...h(-9,33),...h(-21,29))
  .bezierCurveTo(...h(-43,25),...b(29,25),...b(-16,25))
  .closePath().fill(v.hand).stroke({color:ink,width:3,join:'round'});
 const line={width:2.1,color:0x983733,cap:'round' as const};
 g.moveTo(...h(2,-14)).quadraticCurveTo(...h(-14,-18),...h(-30,-6)).stroke(line);
 for(const [u,z] of [[19,12],[8,19],[-5,25]]){
  g.moveTo(...h(u,z)).quadraticCurveTo(...h(u-6,z-15),...h(u-23,z-13))
   .lineTo(...h(u-34,z-11)).stroke(line);
 }
 g.moveTo(...h(12,-23)).lineTo(...h(18,-21)).stroke({width:7,color:0xffd692,cap:'round'});
 for(const [u,z] of [[22,6],[13,13],[1,19],[-13,24]]){
  g.moveTo(...h(u-3,z-3)).lineTo(...h(u,z)).stroke({width:5,color:0xffc88a,cap:'round'});
 }
}

// The far wrist and the knuckles rotate with the cover. The thumb rests
// on the board while the fingers drape over the edge as one silhouette.
function holdingHand(g:Graphics,p:PagePose,tips=false){
 const [x,y]=p.back,[wx,wy]=p.backWrist;
 const a=Math.atan2(wy-p.backElbow[1],wx-p.backElbow[0]);
 const b=(u:number,z:number):Point2=>[wx+u*Math.cos(a)-z*Math.sin(a),wy+u*Math.sin(a)+z*Math.cos(a)];
 const turn=-.24*p.sn;
 const c=Math.cos(turn),s=Math.sin(turn);
 const h=(u:number,z:number):Point2=>[x+c*u-s*z,y+s*u+c*z];
 const reach=12*(1-p.take);
 const crease={width:1.75,color:0x9c4337,cap:'round' as const};
 // Reuse the exact same edges on both sides of the board. The
 // boundary of the overlap passes through the unshaded palm.
 const top=h(-36,-39+13*p.sn),base=h(-40,3);
 if(tips)g.moveTo(...top);
 else g.moveTo(...b(-14,-21)).bezierCurveTo(...b(14,-21),...h(-47,-39+15*p.sn),...top);
 g.quadraticCurveTo(...h(-25,-38+2*p.sn),...h(-14,-35))
  .quadraticCurveTo(...h(1,-33),...h(11,-27))
  .bezierCurveTo(...h(27,-22),...h(38+reach,-15),...h(40+reach,-6))
  .lineTo(...h(41+reach,1))
  .quadraticCurveTo(...h(41+reach,8),...h(33+reach,6))
  .quadraticCurveTo(...h(33+reach,15),...h(24+reach,11))
  .quadraticCurveTo(...h(24+reach,22),...h(14+reach,18))
  .quadraticCurveTo(...h(12+reach,28),...h(3+reach,21))
  .lineTo(...h(-5,9))
  .quadraticCurveTo(...h(-10,1),...h(-20,-2))
  .bezierCurveTo(...h(-14,6),...h(-13,15),...h(-22,16))
  .quadraticCurveTo(...h(-29,17),...base);
 if(!tips)g.bezierCurveTo(...h(-52,-12),...b(21,21),...b(-14,21));
 g.fill(0xfc9e59).stroke({color:ink,width:2.9,join:'round',cap:'round'});
 if(!tips){
  g.moveTo(...b(6,5)).quadraticCurveTo(...h(-49,-20),...h(-41,0))
   .bezierCurveTo(...h(-53,-13),...b(21,20),...b(6,19)).fill(0xdd7546);
 }
 g.moveTo(...h(-34,-29+9*p.sn)).quadraticCurveTo(...h(-8,-36),...h(22,-18))
  .quadraticCurveTo(...h(-11,-28),...h(-34,-29+9*p.sn)).fill(0xffb86b);
 g.moveTo(...h(33+reach,6)).quadraticCurveTo(...h(32+reach,-9),...h(19,-15)).stroke(crease);
 g.moveTo(...h(24+reach,11)).quadraticCurveTo(...h(23+reach,-7),...h(7,-14)).stroke(crease);
 g.moveTo(...h(14+reach,18)).quadraticCurveTo(...h(12+reach,-1),...h(-5,-9)).stroke(crease);
 g.moveTo(...h(-20,-2)).quadraticCurveTo(...h(-24,-8),...h(-31,-11)).stroke(crease);
 g.moveTo(...h(-30,5)).quadraticCurveTo(...h(-27,1),...h(-23,4))
  .quadraticCurveTo(...h(-15,12),...h(-23,12)).quadraticCurveTo(...h(-27,11),...h(-30,5)).fill(0xffcf91);
 for(const [u,z] of [[37,1],[28,6],[19,12],[9,16]]){
  g.moveTo(...h(u+reach-1,z-4)).lineTo(...h(u+reach,z)).stroke({width:4.7,color:0xffcb89,cap:'round'});
 }
}
export function arm(g:Graphics,p:PagePose,v:Paint,near:boolean){
 const s=near?p.shoulder:p.distant,j=near?p.frontElbow:p.backElbow,w=near?p.frontWrist:p.backWrist;
 sleeve(g,s,j,w,near);
 if(near){
  leadHand(g,p,v);
 }else holdingHand(g,p);
 cuff(g,j,w,v,!near);
}
export function backGrip(g:Graphics,p:PagePose){
 if(p.catchHand>=.94){
  holdingHand(g,p,true);
 }
}
