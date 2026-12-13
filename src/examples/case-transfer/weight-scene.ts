import {Graphics,Container} from 'pixi.js';
import type {Point2} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {brassCase,room,support} from './scene';
import {caseTransferSettings as settings} from './settings';
import {transferMotion,hesitation,type TransferPose,type Load} from './weight-motion';

const ink=0x1d343c,coal=0x292f3d;
const outline={color:ink,width:2.6};
function stroke(g:Graphics,pts:Point2[],color:number,width:number,alpha=1){
 g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
 g.stroke({color,width,alpha,cap:'round',join:'round'});
}
function limb(g:Graphics,a:Point2,b:Point2,c:Point2,top:number,bottom:number,color:number,shine:number){
 const [x,y]=b;
 stroke(g,[a,b],ink,top+5);stroke(g,[b,c],ink,bottom+5);
 stroke(g,[a,b],color,top);stroke(g,[b,c],color,bottom);
 stroke(g,[[a[0]+5,a[1]-5],[x+5,y-5],[c[0]+4,c[1]-4]],shine,5,.55);
 g.moveTo(x-9,y+7).quadraticCurveTo(x,y+3,x+8,y+7).stroke({color:ink,width:1.55,alpha:.6});
}
function boot(g:Graphics,[x,ankle]:Point2){
 const y=ankle+13;
 g.ellipse(x+9,y+16,31,3.8).fill({color:0x263839,alpha:.33});
 g.moveTo(x-16,y-8).lineTo(x+14,y-9).quadraticCurveTo(x+15,y+1,x+26,y+1)
  .quadraticCurveTo(x+41,y+1,x+39,y+12).lineTo(x+38,y+15).lineTo(x-17,y+15)
  .lineTo(x-17,y+3).closePath().fill(0x543a32).stroke(outline);
 g.moveTo(x+11,y-6).quadraticCurveTo(x+16,y+5,x+31,y+4).stroke({width:3,color:0xbb7148});
 for(let i=0;i<3;i++)stroke(g,[[x+5+3*i,y-6+4*i],[x+13+3*i,y-8+4*i]],0xf8c282,1.8);
 g.roundRect(x-19,y+10,60,6,2).fill(coal);
 stroke(g,[[x-15,y+11],[x+36,y+11]],0xd29860,1.4);
 g.roundRect(x-21,y-20,41,13,3).fill(0x48767b).stroke(outline);
}
function face(g:Graphics,p:TransferPose){
 const {eye,focus,strained:strain}=p;
 g.clear();g.position.set(...p.head);g.rotation=p.nod;
 // A long cheek and an independently turning cap keep the gaze legible at thumbnail size.
 g.moveTo(-34,-13).bezierCurveTo(-31,-41,25,-40,32,-13).lineTo(34,2)
  .quadraticCurveTo(49,12,35,13).lineTo(31,13)
  .quadraticCurveTo(30,34,11,38).bezierCurveTo(-14,38,-42,25,-34,-13).fill(0xf7a16b).stroke(outline);
 g.moveTo(-32,-12).lineTo(4,-17).lineTo(-7,1).lineTo(-3,22)
  .quadraticCurveTo(12,34,27,27).quadraticCurveTo(0,51,-28,22).closePath().fill(0xc9684f);
 g.moveTo(-39,-17).quadraticCurveTo(-46,12,-27,22).lineTo(-9,24).lineTo(-4,5)
  .lineTo(0,-16).closePath().fill(0x433334).stroke(outline);
 g.ellipse(-20,10,10,11).fill(0xe98b59).stroke(outline);
 g.moveTo(-24,10).quadraticCurveTo(-21,4,-17,13).stroke({width:2.5,color:0x954944});
 g.moveTo(-43,-9).bezierCurveTo(-51,-55,19,-64,32,-30)
  .quadraticCurveTo(41,-29,52,-24).quadraticCurveTo(58,-17,40,-16)
  .quadraticCurveTo(18,-21,-40,-7).closePath().fill(0x226568).stroke(outline);
 g.moveTo(-39,-24).quadraticCurveTo(-12,-47,24,-29).quadraticCurveTo(-6,-57,-30,-33).fill(0x669683);
 g.moveTo(-6,-20).quadraticCurveTo(11,-35,49,-24).quadraticCurveTo(25,-25,-6,-20).fill(0xffcb74);
 g.roundRect(-4,-43,18,16,5).fill(0xeeb452).stroke({color:ink,width:1.5});
 stroke(g,[[2,-32],[7,-38]],coal,2.4);
 stroke(g,[[-37,-2],[18,-6]],ink,7);
 g.roundRect(2,-15,34,27,10).fill(0x364b50).stroke(outline);
 g.roundRect(6,-12,27,21,8).fill(0xdff1da);
 if(eye>.12){
  g.ellipse(24-3*focus,-2+5*focus,3.9,6.8*eye).fill(ink);
  g.circle(25-3*focus,-4+5*focus,1.2*eye).fill(0xfffbe0);
 }else stroke(g,[[13,0],[22,2],[29,0]],ink,2.5);
 stroke(g,[[10,-7],[19,-10],[29,-10+7*strain]],0x4c3230,3.1);
 g.moveTo(9,-9).lineTo(17,-10).lineTo(7,4).fill({color:0xffffff,alpha:.65});
 g.ellipse(10,16,8,3.5).fill({color:0xdd654a,alpha:.7});
 g.moveTo(13,25+strain*3).quadraticCurveTo(22,28-9*strain,28,21+strain)
   .stroke({color:0x6a3730,width:2.65,cap:'round'});
 if(strain>.02)g.moveTo(-5,-4).quadraticCurveTo(-14,7,-6,9).quadraticCurveTo(-1,7,-5,-4).fill({color:0xfff0c4,alpha:strain});
}
function body(g:Graphics,p:TransferPose){
 const [x,y]=p.shoulder,[u,v]=p.hip;
 g.ellipse(295,484,105,14).fill({color:0x293f3c,alpha:.27});
 limb(g,p.backHip,p.backKnee,p.left,41,33,0x214959,0x386670);boot(g,p.left);
 limb(g,p.frontHip,p.frontKnee,p.right,44,37,0x2c6169,0x528883);boot(g,p.right);
 limb(g,p.backShoulder,p.counterElbow,p.counter,29,25,0xc27232,0xf5ab46);
 const [cx,cy]=p.counter;
 g.moveTo(cx+12,cy-7).quadraticCurveTo(cx+17,cy+21,cx+3,cy+27)
  .quadraticCurveTo(cx-19,cy+26,cx-15,cy+11).lineTo(cx-11,cy-7).closePath().fill(0x38666a).stroke(outline);
 for(let i=-1;i<=1;i++)stroke(g,[[cx+i*6,cy+23],[cx+i*6-1,cy+17]],ink,1.6);
 stroke(g,[[cx-11,cy-6],[cx+10,cy-6]],ink,11);
 stroke(g,[[cx-9,cy-6],[cx+10,cy-6]],0x619581,5);
 stroke(g,[[x-20,y-12],[p.head[0]-5,p.head[1]+24]],ink,33);
 stroke(g,[[x-20,y-12],[p.head[0]-5,p.head[1]+24]],0xbd6042,27);
 g.moveTo(x-27,y-23).bezierCurveTo(x-74,y-18,u-45,v-33,u-41,v+8)
  .quadraticCurveTo(u,v+28,u+43,v+10).bezierCurveTo(u+47,v-25,x+32,y+9,x+5,y-12)
  .lineTo(x-6,y-19).lineTo(x-15,y-11).closePath().fill(0xffaf39).stroke(outline);
 g.moveTo(x-44,y-12).quadraticCurveTo(x-31,y+11,x+10,y+9)
  .lineTo(u+39,v+12).quadraticCurveTo(u,v+34,u-41,v+14)
  .quadraticCurveTo(u-44,v-35,x-44,y-12).fill(0x28616a).stroke(outline);
 g.moveTo(x-43,y+1).quadraticCurveTo(x-32,y+34,u-21,v+10)
  .lineTo(u-39,v+10).quadraticCurveTo(u-39,v-45,x-43,y+1).fill(0x204b57);
 stroke(g,[[x-42,y-16],[x-24,y+31],[u+6,v+5]],ink,13);
 stroke(g,[[x-42,y-16],[x-24,y+31],[u+6,v+5]],0x477e77,8);
 g.circle(x-24,y+31,5).fill(0xf4bf5d).stroke({color:ink,width:1.6});
 g.roundRect(u-40,v-8,83,14,4).fill(0x805034).stroke(outline);
 g.roundRect(u+13,v-9,22,16,3).fill(0xd89c50).stroke(outline);
 g.roundRect(u-29,v-9,32,28,4).fill(0x935539).stroke(outline);
 stroke(g,[[u-25,v-1],[u-2,v-1]],0xf6ae65,3);g.circle(u-13,v+6,3).fill(0xffd079);
}

function hand(g:Graphics,p:TransferPose){
 const [x,y]=p.wrist,k=p.grip;
 limb(g,p.shoulder,p.elbow,p.wrist,33,26,0xe68c2c,0xffcf6e);
 g.circle(p.shoulder[0],p.shoulder[1],15).fill(0xf39b31);
 g.moveTo(p.shoulder[0]-11,p.shoulder[1]-7).quadraticCurveTo(p.shoulder[0]+5,p.shoulder[1]-19,
  p.shoulder[0]+13,p.shoulder[1]-3).stroke({color:0xffdd85,width:3});
 const t=Math.atan2(y-p.elbow[1],x-p.elbow[0]);
 const cuff=(dx:number,dy:number):Point2=>[x+dx*Math.cos(t)-dy*Math.sin(t),y+dx*Math.sin(t)+dy*Math.cos(t)];
 stroke(g,[cuff(-20,-12),cuff(-20,12)],0xfcda84,7);
 stroke(g,[cuff(-8,-13),cuff(-8,13)],ink,15);
 stroke(g,[cuff(-8,-13),cuff(-8,13)],0x488a7f,10);
 // A single outline wraps from palm to knuckles and back. The hanging brass
 // rail sits between the far fingertips and the near thumb, even on release.
 g.moveTo(x-7,y-8).bezierCurveTo(x+2,y-13,x+22,y-15,x+33,y-9)
  .quadraticCurveTo(x+39,y-4,x+36-3*k,y+1+11*k)
  .quadraticCurveTo(x+32-2*k,y+5+11*k,x+26,y+1+11*k)
  .quadraticCurveTo(x+16,y+11+4*k,x+5,y+10)
  .quadraticCurveTo(x-4,y+11,x-7,y+6).closePath().fill(0x519083).stroke(outline);
 g.moveTo(x+1,y-6).quadraticCurveTo(x+17,y-13,x+30,y-6).stroke({width:3.3,color:0x99bca1});
 for(const offset of [16,24,31]){
  g.moveTo(x+offset,y-4).quadraticCurveTo(x+offset+2,y+2,x+offset-1,y+2+7*k)
   .stroke({color:0x2a5454,width:1.55});
 }
 g.moveTo(x+5,y+2).quadraticCurveTo(x+12,y-3,x+21,y+2+4*k)
   .quadraticCurveTo(x+24,y+9+4*k,x+13,y+12)
   .quadraticCurveTo(x+4,y+14,x,y+7).fill(0x66a491).stroke({color:ink,width:2});
}
function atelier(g:Graphics){
 room(g,75);
 g.poly([0,0,610,0,289,399,0,431]).fill({color:0x28455e,alpha:.13});
 g.poly([617,57,895,57,895,258,375,470,97,430]).fill({color:0xffe6a9,alpha:.13});
 g.circle(804,99,26).fill(0xffedb5);
 for(let i=0;i<5;i++){
  const x=674+i*17,y=93+(i%3)*8;
  g.moveTo(x,y).quadraticCurveTo(x+5,y-1,x+6,y+3).quadraticCurveTo(x+8,y-2,x+13,y-3)
    .stroke({color:0x728881,width:1.6});
 }
 g.moveTo(642,248).lineTo(678,248).lineTo(674,270).lineTo(646,270).fill(0xbd704b).stroke(outline);
 for(let i=0;i<8;i++){
  const x=660+Math.sin(i*2.7)*31,y=207+Math.cos(i*1.72)*20;
  g.moveTo(661,247).bezierCurveTo(645,232,x-12,y+4,x,y).quadraticCurveTo(x+13,y+13,661,247)
    .fill(i%2?0x38695a:0x628464).stroke({width:1.25,color:0x275953});
 }
 g.roundRect(637,243,46,8,2).fill(0xe69759).stroke(outline);
 support(g,345,374,123,0xd1ad7e);support(g,461,410,180,0xbb996c);
}
function drawing(root:Container){
 const world=root.addChild(new Container());world.scale.set(1.13);world.position.set(-53,-48);
 const bg=world.addChild(new Graphics());atelier(bg);
 const actor=world.addChild(new Graphics()),head=world.addChild(new Graphics());
 const box=world.addChild(new Graphics());
 brassCase(box,[0,69]);
 box.moveTo(-44,18).lineTo(-44,64).lineTo(44,64).lineTo(44,59).lineTo(-39,59).lineTo(-39,18)
  .fill({color:0x69402f,alpha:.4});
 for(const offset of [-29,30])box.roundRect(offset-3,14,7,48,1).fill({color:0x574133,alpha:.53});
 for(const offset of [-29,30])box.roundRect(offset-4,21,9,10,2).fill(0xf5bd50).stroke({color:0x58422e,width:1.5});
 const arm=world.addChild(new Graphics());
 return {actor,head,box,arm};
}
function loadStudy(load:Load):SceneDefinition<TransferPose,ReturnType<typeof drawing>>{
 return {settings,pose:transferMotion(load,load==='heavy'?hesitation:0),createDrawing:drawing,
  draw({actor,head,box,arm},p){
   actor.clear();arm.clear();
   const [x,y]=p.object;
   for(const [sx,sy,blend] of [[405,374,1-p.move],[525,410,p.move]]){
    const height=sy-y;
    actor.ellipse(sx+7+(x-sx)*.41,sy-4,49+height*.09,5+Math.max(0,height*.03))
      .fill({color:ink,alpha:blend*(.46-.31*Math.min(1,Math.max(0,height/58)))});
   }
   body(actor,p);face(head,p);
   box.position.set(...p.handle);box.rotation=p.tilt;
   hand(arm,p);
  }};
}
export const lightCase=loadStudy('light');
export const heavyCase=loadStudy('heavy');
