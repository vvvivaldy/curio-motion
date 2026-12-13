import {Graphics,Container} from 'pixi.js';
import {perspectiveScale} from '../../core/perspective';
import type {Vec3,Point2} from '../../core/spatial';
import {pointInFrame3,yawFrame3} from '../../core/frame3';
import {tween} from '../../core/time';
import type {SceneDefinition} from '../../core/stage';
import {solidBox,face,path3} from '../rigid-study-art';
import {grain,wash,bloom,glint} from '../paint';
import {windowPose,projectWindow,panelWidth as w,type View,type WindowPose} from './motion';
import {coast} from './coast';
import {windowTurnSettings} from './settings';

const ink=0x38263d,rim={color:0x482536,width:2.1};
const maple=[0x893e36,0x542a37,0xf0a459] as const;
const frame=yawFrame3([0,0,0],0);
const screen=(p:WindowPose)=>(q:Vec3)=>projectWindow(p,q);
const eye=(p:WindowPose):Vec3=>[p.lens.x,p.lens.y??0,p.lens.z];

function fixed(g:Graphics,p:WindowPose){
 const project=screen(p);
 const wall=(lo:Vec3,hi:Vec3,colors:readonly [number,number,number]=maple)=>
   solidBox(g,project,eye(p),frame,lo,hi,colors,rim);
 wall([-1100,-800,6],[-555,860,81],[0x3b293e,0x915039,0xc67344]);
 wall([400,-725,6],[1100,865,81],[0x442d45,0xa65840,0xb46a41]);
 wall([-562,-740,0],[420,-250,32],[0x503047,0x7f453f,0xcb7941]);
 wall([-562,251,0],[420,822,32],[0x493448,0x7f453f,0xcb7941]);
 wall([362,-250,-18],[411,254,36]);
 wall([-590,-254,-28],[-548,254,35]);
 wall([-575,244,-28],[400,294,34]);
 wall([-609,-296,-148],[462,-265,53],[0x643339,0x8e4732,0xf3ac65]);
 wall([-625,-304,-167],[480,-294,58],[0xaa5537,0x633038,0xd18c52]);
 // Opposite fixed pane. The gap beyond the moving sash stays open.
 wall([-535,-246,0],[-480,243,29]);
 wall([-532,-247,1],[-364,-218,31]);
 wall([-532,214,1],[-364,243,31]);
 wall([-378,-249,2],[-352,244,31]);
 for(const x of [-590,-552,371,396]){
  path3(g,project,[[x,-240,-29],[x,242,-29]],{color:0xef9f5d,width:3});
 }
 for(const y of [251,263,280])path3(g,project,[[-574,y,-29],[400,y,-29]],{color:0xd48251,width:2});
 for(let i=0;i<38;i++){
  const x=-588+grain(i)*927,z=-grain(2*i+1)*140;
  path3(g,project,[[x,-264,z],[x+48+grain(i+16)*86,-264,z-2]],{color:0x89503e,width:1.55,alpha:.43});
 }
 face(g,project,[[-531,244,7],[-364,244,7],[-364,-218,7],[-531,-218,7]],{color:0x9eefff,alpha:.18});
 for(const y of [-164,178])wall([352,y-21,-28],[392,y+21,-12],[0xf0a348,0xa66c39,0xffcd6e]);
}

function panel(g:Graphics,p:WindowPose){
 const project=screen(p),viewer=eye(p);
 const near=(u:number,y:number,d:number):Vec3=>pointInFrame3(p.frame,[u-w,y,d]);
 const quad=(l:number,b:number,r:number,t:number,d:number,color:number,alpha=1)=>
  face(g,project,[near(l,b,d),near(r,b,d),near(r,t,d),near(l,t,d)],{color,alpha});
 const rail=(l:number,b:number,r:number,t:number,d=16,shades:readonly [number,number,number]=maple)=>
  solidBox(g,project,viewer,p.frame,[l-w,b,-d],[r-w,t,d],shades,rim);
 quad(42,-228,w-27,221,1,0x3d94b2,.2+p.turn*.15);
 const a=98+76*p.turn;
 for(const [x,width,alpha] of [[a,38,.22],[a-15,7,.28],[a+85,12,.12]]){
  face(g,project,[near(x,-206,0),near(x+width,-206,0),near(x+width+76,213,0),near(x+76,213,0)],
   {color:0xfffbe6,alpha});
 }
 for(let i=0;i<34;i++){
  const y=grain(i*82)*403-195,x=grain(i)*305+75;
  const [u,v]=project(near(x,y,0));
  g.ellipse(u,v,1.1+grain(i*3),2.3+grain(i*4)).fill({color:0xfff4c5,alpha:.34});
 }
 const trim=[0xbc653d,0x67313d,0xf4a354] as const;
 rail(52,-229,397,-209,9,trim);rail(52,204,397,224,9,trim);
 rail(205,-220,221,212,7,trim);rail(51,64,w-32,81,9,trim);
 rail(47,-239,w-31,-208);rail(47,207,w-31,242);
 rail(w-33,-242,w,244);
 rail(0,-242,56,244);
 for(const u of [4,8,45,51,400,421]){
  quad(u,-239,u+2,239,-17,u===8||u===45?0xf9b565:0x5d2731,.85);
 }
 for(let i=0;i<13;i++){
  const l=13+grain(5*i+2)*26,b=-234+grain(i+81)*365;
  path3(g,project,[near(l,b,-17),near(l+2,b+21,-17),near(l+2,b+57+grain(i+20)*39,-17)],
    {width:1.4,color:i%2?0xa4593b:0x60303a,alpha:.85});
 }
 for(const y of [-175,127]){
  quad(8,y-17,47,y+17,-18,0x582e37);quad(9,y-14,46,y+14,-18,0xce7643);
  for(const off of [16,39]){
   const s=project(near(off,y,-19));g.circle(...s,3.8).fill(0xffbf66).stroke({color:0x613338,width:1.2});
  }
 }
 for(const y of [-164,178]){
  rail(w-40,y-19,w+7,y+19,19,[0xd28a40,0x794635,0xffdf8b]);
  path3(g,project,[near(w,y-23,-20),near(w,y+23,-20)],{color:ink,width:11});
  path3(g,project,[near(w,y-23,-21),near(w,y+23,-21)],{color:0xefad4e,width:7});
 }
 // Contact shadow contracts with distance from the stile. It belongs to the rail.
 if(p.gap<.15){
  const k=1-p.gap/.15;
  quad(0,-47,33*p.curl+5,23,-18,0x361b32,.3*k);
  quad(0,-33,28*p.curl+4,27,-18,0x301b36,.2*k);
 }
}

function fingerBack(g:Graphics,p:WindowPose){
 const project=screen(p);
 for(const [i,{base,mid,tip}] of p.fingers.entries()){
  const a=project(base),b=project(mid),c=project(tip);
  const width=perspectiveScale(mid[2],p.lens)*(i===3?17:21);
  for(const [color,d] of [[ink,4],[0xbd5e49,0]]){
   g.moveTo(...a).quadraticCurveTo(b[0]-5,b[1]-2,...b).lineTo(...c)
    .stroke({color,width:width+d,cap:'round',join:'round'});
  }
  g.moveTo(a[0],a[1]-6).quadraticCurveTo(b[0]-6,b[1]-6,c[0]-2,c[1]-6)
   .stroke({color:0xffc073,width:3,cap:'round'});
 }
}
function frontHand(g:Graphics,p:WindowPose){
 const project=screen(p);
 const [x,y]=project(p.palm),[wx,wy]=project(p.wrist),[tx,ty]=project(p.thumb);
 const scale=perspectiveScale(p.palm[2],p.lens);
 const sleeveEnd:Point2=[wx-36*scale,wy+18*scale];
 const elbow:Point2=[wx-235*scale,wy+106*scale];
 const origin:Point2=[-182,814];
 // A continuous palm bridges the foreshortened metacarpals and wrist.
 const a=project(p.fingers[0].base),b=project(p.fingers[3].base);
 const fore=()=>{
  g.moveTo(wx-31*scale,wy-24*scale).quadraticCurveTo(x-37*scale,y-36*scale,a[0]+7*scale,a[1]-8*scale)
   .quadraticCurveTo(x+30*scale,y+3*scale,b[0]+13*scale,b[1]+13*scale)
   .bezierCurveTo(x-8*scale,y+78*scale,wx+44*scale,wy+29*scale,wx-18*scale,wy+55*scale)
   .closePath();
 };
 fore();g.fill(0xef9864).stroke({color:ink,width:3.3,join:'round'});
 g.moveTo(wx-8,wy+17*scale).quadraticCurveTo(x-31*scale,y+53*scale,b[0]+10*scale,b[1]-1*scale)
  .quadraticCurveTo(b[0]+15*scale,b[1]+12*scale,wx-21*scale,wy+55*scale).fill(0xc7664a);
 for(const j of [1,2,3]){
  const h=project(p.fingers[j].base);
  g.moveTo(h[0]-7,h[1]+5).quadraticCurveTo(h[0]+2,h[1]-11,h[0]+13,h[1]-11)
    .stroke({color:0xaf5143,width:2,cap:'round'});
 }
 // Near thumb in front. The fingertips above are hidden by the solid stile.
 const sx=x-7*scale,sy=y+1*scale;
 const k=scale*p.curl;
 const jx=(sx+tx)*.5,jy=(sy+ty)*.5-16*k;
 g.moveTo(sx-20*scale,sy+3*scale)
  .bezierCurveTo(sx-14*scale,sy-19*scale,jx-19*scale,jy-18*scale,jx-4*scale,jy-15*scale)
  .quadraticCurveTo(jx+8*scale,jy-16*scale,tx+4*scale,ty-12*scale)
  .bezierCurveTo(tx+16*scale,ty-7*scale,tx+9*scale,ty+13*scale,tx-4*scale,ty+13*scale)
  .quadraticCurveTo(tx-14*scale,ty+16*scale,jx,jy+17*scale)
  .quadraticCurveTo(sx-10*scale,sy+41*scale,sx-17*scale,sy+22*scale)
  .fill(0xffb372).stroke({color:0x803e3e,width:2.6,cap:'round'});
 g.moveTo(tx-14*scale,ty-8*scale-4*k).quadraticCurveTo(tx+6*scale,ty-13*scale,tx+5*scale,ty+2*scale)
   .quadraticCurveTo(tx+3*scale,ty+11*scale,tx-15*scale,ty+3*scale).closePath().fill(0xffdda1);
 g.moveTo(jx+1*scale,jy-11*scale).quadraticCurveTo(jx-4*scale,jy-9*scale,jx-4*scale,jy-4*scale)
  .stroke({color:0xe08151,width:2,cap:'round'});
 g.moveTo(x-64*scale,y+1*scale).quadraticCurveTo(x-53*scale,y+26*scale,x-39*scale,y+22*scale)
  .stroke({color:0xbc5f47,width:2.4,cap:'round'});
 function cloth(offset:number,width:number,color:number){
  g.moveTo(origin[0],origin[1]+offset*scale).quadraticCurveTo(elbow[0],elbow[1]+offset*scale,
   sleeveEnd[0],sleeveEnd[1]+offset*scale).stroke({color,width:width*scale,cap:'round'});
 }
 cloth(0,113,ink);cloth(0,107,0x163850);cloth(-14,75,0x205d70);cloth(-37,14,0x398786);
 for(let i=0;i<4;i++){
  const u=wx-(94+29*i)*scale,v=wy+(45+14*i)*scale;
  g.moveTo(u-34*scale,v-30*scale).quadraticCurveTo(u+14*scale,v-10*scale,u+5*scale,v+28*scale)
   .quadraticCurveTo(u+2*scale,v-5*scale,u-34*scale,v-30*scale).fill({color:0x17384d,alpha:.63});
 }
 const cuff=(s:number,t:number):Point2=>[wx+(.92*s+.39*t)*scale,wy+(-.39*s+.92*t)*scale];
 const band=(l:number,r:number,h:number,color:number)=>{
  g.poly([cuff(l,-h),cuff(r,-h),cuff(r,h),cuff(l,h)].flat()).fill(color).stroke({width:2.6,color:ink,join:'round'});
 };
 band(-52,15,51,0xefdfaf);band(-73,-10,62,0x286878);band(-71,-62,61,0xe39a51);
 for(let i=0;i<7;i++){
  const a=cuff(-59,i*15-46),b=cuff(-14,i*15-45);
  g.moveTo(...a).lineTo(...b).stroke({color:0x173b58,width:2.5,alpha:.65});
 }
 const button=cuff(-34,28);
 g.circle(...button,10*scale).fill(0xe69d55).stroke(rim);g.circle(...button,5*scale).fill(0x743d39);
}

function curtains(g:Graphics){
 for(const [x,sign] of [[0,1],[1280,-1]]){
  const u=(n:number)=>x+n*sign;
  g.moveTo(x,0).lineTo(u(243),0).quadraticCurveTo(u(167),268,u(61),391)
   .quadraticCurveTo(u(102),501,u(143),720).lineTo(x,720).fill(wash(0x572c4b,0x983f54,0x4b2948));
  for(let i=0;i<6;i++){
   const k=11+i*40;
   g.moveTo(u(k),-4).quadraticCurveTo(u(k*.71),224,u(11+i*9),397)
    .quadraticCurveTo(u(k*.47),571,u(k*.52),737).stroke({color:i%2?0xb6535a:0x301f39,width:i%2?16:21});
  }
  g.moveTo(u(243),0).quadraticCurveTo(u(157),289,u(66),389)
   .quadraticCurveTo(u(98),526,u(143),720).stroke({color:0xe98b59,width:5});
  g.moveTo(x,390).lineTo(u(82),399).stroke({width:29,color:0xdf8e44});
  for(const h of [383,390,400])g.moveTo(x,h).lineTo(u(83),h+9).stroke({width:3,color:0xffcb6e});
 }
 for(const i of [1,2,3,4,5,6]){
  const x=1110+47*Math.sin(i*9.5),y=404+67*grain(i);
  g.moveTo(1104,620).quadraticCurveTo(x-33,529,x,y).stroke({color:0x294b48,width:6});
  g.moveTo(1103,547).quadraticCurveTo(x-40,y+44,x-80,y+56)
   .quadraticCurveTo(x-58,528,1103,547).fill(0x42705a);
  for(let k=0;k<8;k++){
   const a=Math.PI*k*.25;
   g.circle(x+15*Math.cos(a),y+14*Math.sin(a),12).fill(k%2===0?0xc44045:0xff7050);
  }
  g.circle(x,y,10).fill(0xffbf57);
 }
 g.moveTo(1031,543).lineTo(1173,543).lineTo(1156,680).lineTo(1056,680).fill(wash(0x732f34,0xbc4e3b,0x793746)).stroke(rim);
 g.roundRect(1020,531,163,40,9).fill(0xc15a42).stroke(rim);
 g.moveTo(1025,537).lineTo(1169,537).stroke({color:0xf9a35f,width:4});
 g.ellipse(1106,684,104,11).fill({color:0x1d172b,alpha:.52});
 for(let i=0;i<9;i++){
  const x=1051+i*14;
  g.poly([x,592,x+7,606,x,620,x-7,606]).fill(i%2?0xf9b369:0xfbe0a4);
 }
}
function createDrawing(root:Container,view:View){
 const world=root.addChild(new Container());world.scale.set(1.5);
 const bg=world.addChild(new Graphics());coast(bg);
 const initial=windowPose(0,view);
 bg.position.set(-initial.lens.x*.21,(initial.lens.y??0)*.10);
 const sill=world.addChild(new Graphics());fixed(sill,initial);
 const action=world.addChild(new Graphics());
 const foreground=world.addChild(new Graphics());curtains(foreground);
 const air=world.addChild(new Graphics());
 return {action,air,glow:bloom(0xffdd85,.43)};
}
function study(view:View):SceneDefinition<WindowPose,ReturnType<typeof createDrawing>>{
 return {settings:windowTurnSettings,pose:time=>windowPose(time,view),createDrawing:root=>createDrawing(root,view),
  draw({action:g,air,glow},p){
   g.clear();air.clear();
   const proj=screen(p);
   for(const shadow of p.shadow)face(g,proj,shadow,{color:0x451e31,alpha:.41});
   fingerBack(g,p);panel(g,p);frontHand(g,p);
   const v=tween(p.f,40,87);
   air.circle(492,238,349).fill({fill:glow,alpha:.24+.46*p.turn});
   for(let i=0;i<37;i++){
    const x=grain(i+77)*950+183-(53+grain(i)*186)*v;
    const y=122+grain(5*i+28)*480-124*v+33*v*Math.sin(i);
    const r=grain(5*i+71)*2.1+1;
    air.circle(x,y,r).fill({color:0xffefb5,alpha:.15+grain(i+64)*.58});
   }
   for(const action of [27,68,82,94]){
    const weight=Math.sin(Math.PI*tween(p.f,action-6,action+11));
    if(weight>.05){
     const u=action===68?51:18;
     const [x,y]=proj(pointInFrame3(p.frame,[u-w,action===27?-138:118,-19]));
     glint(air,x,y,12*weight);
    }
   }
  }};
}
export const windowTurnScene=study('front');
export const windowSideScene=study('side');
