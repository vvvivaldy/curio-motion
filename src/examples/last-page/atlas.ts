import type {Graphics} from 'pixi.js';
import {pointInFrame3,dot3,sub3,type Frame3} from '../../core/frame3';
import type {Vec3,Point2} from '../../core/spatial';
import {tween} from '../../core/time';
import {face,path3,solidBox} from '../rigid-study-art';
import {pageProject,width as W,depth as D,type PagePose} from './motion';
import {grain} from '../paint';
import type {Paint} from './artist';

const edge={color:0x381c30,width:3.3};
const leather=[0x782237,0xb73835,0x972d32] as const;
const tau=Math.PI*2;
const eye=(p:PagePose):Vec3=>[p.lens.x,p.lens.y??0,p.lens.z];

// Directions in the cover plane stay in book coordinates through both shots.
function surface(g:Graphics,p:PagePose,frame:Frame3,y:number){
 const at=(u:number,z:number)=>pageProject(p,pointInFrame3(frame,[u,y,z]));
 const path=(points:Point2[],color:number,alpha=1)=>g.poly(points.flatMap(([u,z])=>at(u,z))).fill({color,alpha});
 const rect=(x:number,z:number,w:number,h:number,color:number,alpha=1)=>
  path([[x,z],[x+w,z],[x+w,z+h],[x,z+h]],color,alpha);
 const stroke=(points:Point2[],color:number,width:number,alpha=1)=>{
  g.moveTo(...at(...points[0]));
  for(const a of points.slice(1))g.lineTo(...at(...a));
  g.stroke({color,width,alpha,join:'round',cap:'round'});
 };
 const circle=(x:number,z:number,r:number,color:number,width=1.6)=>{
  const points=Array.from({length:53},(_,i):Point2=>[x+r*Math.cos(i*tau/52),z+r*Math.sin(i*tau/52)]);
  stroke(points,color,width);
 };
 const inset=(d:number,color:number,thickness:number)=>{
  stroke([[d,d],[W-d,d],[W-d,D-d],[d,D-d],[d,d]],color,thickness);
 };
 const star=(x:number,z:number,h:number,color:number,angle=0)=>{
  const points:Point2[]=Array.from({length:8},(_,i)=>{
   const a=tau*i/8+angle,r=i%2?h*.25:h;
   return [x+r*Math.cos(a),z+r*Math.sin(a)];
  });
  path(points,color);
 };
 return {at,path,rect,stroke,circle,inset,star};
}
export function pages(g:Graphics,p:PagePose,v:Paint){
 const project=(q:Vec3)=>pageProject(p,q);
 const q=(x:number,y:number,z:number)=>pointInFrame3(p.base,[x,y,z]);
 const block=(a:Vec3,b:Vec3,c:readonly [number,number,number])=>solidBox(g,project,eye(p),p.base,a,b,c,edge);
 for(const d of [14,6,0]){
  face(g,project,[q(-9-d,-69,-7-d),q(W+18+d,-69,-8-d),q(W+14+d,-69,D+7+d),q(-9-d,-69,D+14+d)],{color:0x100f27,alpha:.31});
 }
 // A book cradle props up the open board.
 block([-271,-69,47],[-58,-48,255],[0x522139,0x331831,0x8c3541]);
 face(g,project,[q(-263,-50,64),q(-263,59,64),q(-50,-50,64)],0x713544,edge);
 face(g,project,[q(-263,59,64),q(-263,59,237),q(-50,-50,237),q(-50,-50,64)],0x9c5c46,edge);
 // Inlaid copper and a star on the book rest.
 const slope=(x:number,z:number)=>q(x,59-(x+263)*109/213,z);
 for(const z of [69,75,220,228]){
  path3(g,project,[slope(-261,z),slope(-52,z)],{color:0xd98651,width:2});
 }
 for(const x of [-258,-252,-60,-54]){
  path3(g,project,[slope(x,69),slope(x,228)],{color:0xd98651,width:2});
 }
 for(let i=0;i<17;i++){
  const z=86+i*8,x=-247+grain(i)*73;
  path3(g,project,[slope(x,z),slope(x+52+grain(i*47)*38,z-2)],{color:0x592238,width:1.75,alpha:.4});
 }
 const ring=(r:number)=>Array.from({length:44},(_,i)=>slope(-152+r*Math.cos(i*tau/43),148+r*Math.sin(i*tau/43)));
 path3(g,project,ring(43),{color:0xffae51,width:2});path3(g,project,ring(35),{color:0x652035,width:2.5});
 face(g,project,Array.from({length:12},(_,i)=>slope(-152+(i%2?7:29)*Math.cos(i*tau/12),148+(i%2?7:29)*Math.sin(i*tau/12))),0xf9a54c);
 block([-10,-69,0],[W,-54,D],leather);
 // The paper hides the inner wall of the binding, even in the low insert.
 block([-12,-62,-4],[14,2,D+5],[0x742235,0x451b2c,0x812533]);
 for(const z of [8,37,D-40,D-12]){
  block([-15,-60,z],[15,0,z+8],[0xb26137,0x753a34,0xf5b546]);
 }
 block([14,-54,5],[W-7,0,D-5],[0xd3834f,0xae5a39,0xffd995]);
 face(g,project,[q(14,-31,5),q(W-7,-31,5),q(W-7,-5,5),q(14,-5,5)],0xf2a958);
 for(let i=0;i<19;i++){
  const y=-52+i*2.7;
  const x=14+grain(i+34)*28;
  path3(g,project,[q(x,y,4.7),q(112,y-grain(i)*3,4.7),q(W-8-grain(i*43)*8,y,4.7)],
      {color:i%2?0xffdb82:0x783338,width:1+grain(i),alpha:.6});
  if(i%3!==0)path3(g,project,[q(W-6,y,6),q(W-6,y,D-11-grain(i)*38)],{color:i%2?0xffbf6a:0x7d3434,width:1.55,alpha:.6});
 }
 const page=surface(g,p,p.base,.2);
 page.rect(12,5,W-19,D-10,0xffdea1);
 page.rect(17,11,W-30,D-22,0xffe6aa);
 page.rect(16,12,10,D-24,0xbe613a,.36);
 page.inset(21,0xc67344,1.9);page.inset(25,0xc67344,1.2);
 for(let i=0;i<10;i++){
  const x=46+i*10;
  for(let j=0;j<2;j++){
   const k=38+j*112;
   page.rect(x,k,1.9,75+grain(i+j*16)*29,0x934135,.79);
   page.rect(x+3.1,k,1,39+grain(i+j+23)*51,0xc66a40);
  }
 }
 page.circle(219,149,67,0x97433b);page.circle(219,149,61,0xe29c4b);
 page.star(219,149,51,0xa94e40);page.star(219,149,32,0xda7637,Math.PI/4);
 page.star(219,149,16,0xffed96);
 for(let i=0;i<18;i++)page.star(219+53*Math.cos(i*tau/18),149+53*Math.sin(i*tau/18),3.7,0xbb6340);
 // A fixed silk bookmark disappears beneath the leather on contact.
 page.rect(62,-5,24,D-35,0xb93839);page.rect(65,-5,3,D-35,0xf48141);
 face(g,project,[q(62,0,-5),q(86,0,-5),q(88,-72,-17),q(84,-89,-34),q(70,-77,-30),q(56,-90,-37)],0xbb263a,{color:0x452036,width:2});
 path3(g,project,[q(66,0,-6),q(65,-16,-7),q(60,-83,-34)],{color:0xff7c3b,width:2.6});
 // Parallel light falls from the left. Intersect the canopy with the page,
 // clip to its far boundary, then narrow the penumbra as the cover drops.
 const shade=surface(g,p,p.base,.5);
 const shadow=Math.min(W-11,Math.max(14,W*(p.c+.33*p.sn)));
 const softness=3+21*p.sn;
 for(const d of [-1,0,1]){
  const n=Math.max(0,Math.min(W-8,shadow+d*softness)-13);
  if(n>0)shade.rect(13,6,n,D-12,0x53203b,.18+.07*p.c);
 }
 const [x,y]=p.fly;
 const power=p.level*(1-tween(p.f,217,235));
 if(power>.01){
  g.ellipse(x,y+9,90,29).fill({fill:v.halo,alpha:power});
  g.ellipse(x,y+10,42,12).fill({fill:v.fire,alpha:power});
 }
}

function celestial(g:Graphics,p:PagePose,inside:boolean){
 const paint=surface(g,p,p.lid,inside?-.04:16.05);
 const gold=inside?0xf9b667:0xffc258;
 const accent=inside?0x71c8b7:0xff7c39;
 paint.rect(14,12,W-26,D-24,inside?0x183555:0x902436);
 paint.inset(15,gold,2.1);paint.inset(20,accent,1.25);
 paint.inset(26,inside?0x4a7483:0x632035,3.8);
 for(let i=0;i<65;i++){
  const x=31+grain(i+37)*(W-66),z=31+grain(i*4)*(D-65);
  if(Math.hypot(x-W/2,z-D/2)<74)continue;
  paint.star(x,z,1.3+3.6*grain(i*87),i%4?gold:accent,i*.19);
 }
 const x=W/2,z=D/2;
 for(const r of [62,72,78])paint.circle(x,z,r,r===72?accent:gold,r===78?2.8:1.5);
 for(let i=0;i<16;i++){
  const a=i*tau/16,u=Math.cos(a),k=Math.sin(a);
  paint.stroke([[x+62*u,z+62*k],[x+(i%2?68:74)*u,z+(i%2?68:74)*k]],gold,1.9);
  if(i%2===0)paint.star(x+91*u,z+91*k,9,gold,a);
 }
 paint.star(x,z,55,gold);paint.star(x,z,39,accent,Math.PI*.25);
 paint.circle(x,z,19,gold,2.5);
 paint.star(x,z,14,inside?0xffffaa:0x69213b);
 for(const i of [-1,1])for(const j of [-1,1]){
  const a=x+i*(x-26),b=z+j*(z-26);
  paint.path([[a,b],[a-38*i,b],[a-15*i,b-15*j],[a,b-38*j]],gold);
  paint.star(a-22*i,b-22*j,7,accent);
 }
 // Flush corner inlays belong to the visible surface. A separate solid
 // at the far edge would paint its hidden side across the cover.
 for(const x of [3,W-34])for(const z of [0,D-24]){
  paint.rect(x,z,31,24,0x743135);
  paint.rect(x+1.5,z+1,28,22,0xffc465);
  paint.rect(x+2,z+2,27,3,0xffe499);
  paint.star(x+15.5,z+12,7,0xb85b30);
 }
}

export function cover(g:Graphics,p:PagePose){
 const project=(q:Vec3)=>pageProject(p,q);
 const lid=(x:number,y:number,z:number)=>pointInFrame3(p.lid,[x,y,z]);
 const slab=(a:Vec3,b:Vec3,c:readonly [number,number,number],weight=2.7)=>
   solidBox(g,project,eye(p),p.lid,a,b,c,{...edge,width:weight});
 slab([0,0,0],[W,16,D],leather);
 const view=dot3(sub3(eye(p),p.lid.origin),p.lid.y);
 if(Math.abs(view)>22)celestial(g,p,view<0);
 // Only the near edge faces the camera in both shots.
 for(const x of [3,W-34]){
  face(g,project,[lid(x,0,0),lid(x+31,0,0),lid(x+31,16,0),lid(x,16,0)],
    0xe4873d,{color:0x612534,width:1.6});
 }
 path3(g,project,[lid(20,8,-.4),lid(W-19,8,-.4)],{color:0xffbc53,width:2});
 for(let i=0;i<5;i++){
  const v=project(lid(52+55*i,8,-.6));
  g.circle(...v,2.8).fill(0xffcd6d);
 }
}
