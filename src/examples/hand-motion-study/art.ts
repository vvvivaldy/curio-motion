import type {Graphics} from 'pixi.js';
import {add3,affineProject,affineViewRay,cross3,dot3,scale3,sub3,unit3,type AffineView} from '../../core/frame3';
import type {Point2,Vec3} from '../../core/spatial';
import {clipConvex} from '../../core/eye';
import {mix,tween} from '../../core/time';
import {paperAcross,paperHalfThickness,paperNormal,tipOf,type Digit,type HandStudyPose} from './pose';

const ink=0x4f302b, light=0xffe0bc, crease=0x955441;

type SkinTone={light:number;middle:number;shadow:number};
const skinTones={
  palm:{light:0xf5c7a2,middle:0xd89673,shadow:0xa96555},
  back:{light:0xf2c2a8,middle:0xcf896f,shadow:0xa25b4c},
  digits:[
    {light:0xf8c7a3,shadow:0xaa624e},
    {light:0xfaceaa,shadow:0xae6652},
    {light:0xf3bc98,shadow:0xa75e4e},
    {light:0xebad8a,shadow:0x9f5949},
    {light:0xfac5a0,shadow:0xaa604b},
  ],
};

function tint(a:number,b:number,t:number) {
  const c=(shift:number)=>Math.round(mix(a>>shift&255,b>>shift&255,t));
  return c(16)<<16|c(8)<<8|c(0);
}

type Bubble={point:Vec3;radii:Vec3};
const bubble=(point:Vec3,...radii:Vec3):Bubble=>({point,radii});
function ball(point:Vec3,r:number):Bubble {
  return bubble(point,r,r,r);
}

interface View extends AffineView {readonly flip:boolean}
const project=(point:Vec3,view:View):Point2=>{
  const p=affineProject(point,view);
  return view.flip ? [2*view.origin[0]-p[0],2*view.origin[1]-p[1]] : p;
};

function convexHull(points:Point2[]) {
  points.sort(([ax,ay],[bx,by])=>ax-bx||ay-by);
  const turn=([ax,ay]:Point2,[bx,by]:Point2,[cx,cy]:Point2)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  const chain=(order:Point2[])=>{
    const edge:Point2[]=[];
    for(const point of order){
      while(edge.length>=2&&turn(edge[edge.length-2],edge[edge.length-1],point)<=0) edge.pop();
      edge.push(point);
    }
    return edge.slice(0,-1);
  };
  return [...chain(points),...chain(points.reverse())];
}

// Ellipsoid support points in the image plane. The same tip radii enter the
// physical contact tests in pose.ts and describe the rendered skin at the tip.
function projectedHull(bubbles:readonly Bubble[],view:View,grow=0) {
  const c=Math.cos(view.yaw),s=Math.sin(view.yaw),e=view.elevation;
  const points=bubbles.flatMap(({point,radii:[r0,r1,r2]})=>{
    const rx=r0+grow,ry=r1+grow,rz=r2+grow;
    return Array.from({length:20},(_,i)=>{
      const a=i*Math.PI/10, x=Math.cos(a),y=Math.sin(a);
      const dx=rx*(c*x-e*s*y),dy=-ry*y,dz=rz*(s*x+e*c*y);
      const l=Math.hypot(dx,dy,dz);
      return project(add3(point,[rx*dx/l,ry*dy/l,rz*dz/l]),view);
    });
  });
  return convexHull(points);
}

function hull(g:Graphics,bubbles:readonly Bubble[],view:View,color:number,grow=0) {
  g.poly(projectedHull(bubbles,view,grow).flat()).fill(color);
}

interface FingerLight {
  readonly root:Point2;
  readonly across:Point2;
  readonly along:Point2;
}
interface SkinLight {readonly span:readonly [number,number];readonly tone:SkinTone}
function skinVolume(
  g:Graphics,sections:readonly (readonly Bubble[])[],view:View,base:SkinLight,
  finger?:{pose:FingerLight;tone:Pick<SkinTone,'light'|'shadow'>},
) {
  const polygons=sections.map(section=>projectedHull(section,view));
  function fillClipped(bounds:Point2[],color:number,alpha=1) {
    let visible=false;
    for(const poly of polygons){
      const clipped=clipConvex(poly,bounds);
      if(clipped.length<3) continue;
      g.poly(clipped.flat());
      visible=true;
    }
    if(visible) g.fill({color,alpha});
  }
  for(const poly of polygons) g.poly(poly.flat());
  g.fill(base.tone.shadow);
  // The same light field paints the forearm, palm and finger roots.
  for(let i=1;i<=9;i++){
    const weight=i/9;
    const lo=mix(...base.span,.018+.20*weight),hi=mix(...base.span,.996-.39*weight);
    const {shadow,middle,light}=base.tone;
    const color=weight<.5?tint(shadow,middle,2*weight):tint(middle,light,2*weight-1);
    fillClipped([[lo,-1800],[hi,-1800],[hi,1800],[lo,1800]],color);
  }
  if(!finger) return;
  const {across,along,root}=finger.pose;
  const offsets=polygons.flatMap(poly=>poly.map(([x,y])=>x*across[0]+y*across[1]));
  const min=Math.min(...offsets),max=Math.max(...offsets);
  const near=root[0]*along[0]+root[1]*along[1];
  const point=(x:number,y:number):Point2=>[x*across[0]+y*along[0],x*across[1]+y*along[1]];
  function relief(start:number,end:number,offset:number,color:number,alpha:number) {
    const lo=mix(min,max,start),hi=mix(min,max,end),y=near+offset*view.scale;
    fillClipped([point(lo,y),point(hi,y),point(hi,1800),point(lo,1800)],color,alpha);
  }
  // Gradually add light and shade to the exposed phalanges, with no opaque
  // joint cap where a finger meets the palm.
  for(let i=1;i<=7;i++){
    const weight=i/7, bias=mix(-1,14,weight);
    relief(0,mix(.15,.045,weight),bias,finger.tone.shadow,.095);
    relief(mix(.59,.985,weight),1,bias,finger.tone.shadow,.112);
    relief(.04+.24*weight,.79-.22*weight,bias,finger.tone.light,.105);
  }
}

function handLight(view:View,origin:Vec3,facing:number):SkinLight {
  const x=palmShapes(origin).flatMap(section=>projectedHull(section,view).map(p=>p[0]));
  const rotate=tween(-facing,-.05,.42), {palm,back}=skinTones;
  return {span:[Math.min(...x),Math.max(...x)],tone:{
    light:tint(palm.light,back.light,rotate),
    middle:tint(palm.middle,back.middle,rotate),
    shadow:tint(palm.shadow,back.shadow,rotate),
  }};
}

function curve(g:Graphics,a:Vec3,b:Vec3,c:Vec3,view:View,color:number,width:number,alpha:number) {
  g.moveTo(...project(a,view)).quadraticCurveTo(...project(b,view),...project(c,view))
    .stroke({color,width,alpha,cap:'round'});
}

function line(g:Graphics,points:readonly Vec3[],view:View,color:number,width:number) {
  const [a,...rest]=points.map(point=>project(point,view));
  g.moveTo(...a);
  for(const point of rest) g.lineTo(...point);
  g.stroke({color,width,cap:'round',join:'round'});
}

function palmShapes(origin:Vec3) {
  const at=(x:number,y:number,z:number)=>add3(origin,[x,y,z]);
  const forearm=[bubble(at(-2,-51,-2),21,5,11),bubble(at(0,-23,-1),17,13,11),bubble(at(0,3,0),13,11,9)];
  const hand=[
    bubble(at(0,2,0),12,8,8.3),bubble(at(-3,20,0),20,19,10.2),
    bubble(at(0,40,0),23,13,9.8),bubble(at(-8,53,0),15,8.3,8.1),bubble(at(12,49,0),11,8.7,7.8),
  ];
  return [forearm,hand];
}

function palm(g:Graphics,view:View,origin:Vec3,facing:number,skinLight:SkinLight) {
  const at=(x:number,y:number,z:number)=>add3(origin,[x,y,z]);
  const palmar=facing>=0;
  skinVolume(g,palmShapes(origin),view,skinLight);
  // An external cuff closes the study crop. The wrist itself has no stroke across it.
  hull(g,[bubble(at(-2,-55,-2),23,6.6,12.6),bubble(at(-2,-38,-2),21.4,5.3,12)],view,ink,1.1);
  hull(g,[bubble(at(-2,-55,-2),23,6.6,12.6),bubble(at(-2,-38,-2),21.4,5.3,12)],view,0x3a655f);
  const z=palmar?9.9:-9.5;
  line(g,[at(-14,-38,palmar?10:-9),at(-8,-37,palmar?12:-11),at(6,-37,palmar?12:-11),at(15,-38,palmar?9:-8)],
    view,0x83a38d,1.55);
  const palmVisible=tween(facing,.05,.43);
  const backVisible=tween(-facing,.05,.43);
  if(palmVisible>0){
    curve(g,at(-12,45,z),at(2,34,z+1),at(-9,18,8.4),view,crease,1.45,.76*palmVisible);
    curve(g,at(-7,46,z),at(7,46,z),at(18,38,6.8),view,crease,1.32,.73*palmVisible);
    curve(g,at(-1,35,9.7),at(10,38,9.8),at(16,34,7.7),view,crease,.92,.53*palmVisible);
    curve(g,at(5,29,9.5),at(11,30,9.1),at(15,26,7.9),view,light,2.1,.76*palmVisible);
    curve(g,at(-12,23,8.7),at(-16,28,8.5),at(-15,33,8),view,light,2.2,.56*palmVisible);
    curve(g,at(-8,5,7.6),at(1,2,8.8),at(9,4,7.2),view,crease,.98,.48*palmVisible);
  }
  if(backVisible>0){
    curve(g,at(-6,15,z),at(-7,34,z-1),at(-13,46,-8.8),view,light,1.42,.55*backVisible);
    curve(g,at(3,16,z),at(6,32,z-.7),at(8,45,-8.5),view,light,1.4,.53*backVisible);
    curve(g,at(-18,42,-5.4),at(-13,47,-8.2),at(-10,49,-7.1),view,crease,1.16,.6*backVisible);
  }
}

const fingerNodes=(digit:Digit,wrist:Vec3)=>digit.joints.map((point,i)=>ball(add3(point,wrist),digit.radii[i]));
const fingerSections=(nodes:Bubble[])=>nodes.slice(1).map((node,i)=>[nodes[i],node]);

function nail(g:Graphics,view:View,axis:Vec3,tip:Vec3,radius:number,normal:Vec3) {
  const transverse=sub3(normal,scale3(axis,dot3(normal,axis)));
  if(Math.hypot(...transverse)<.1) return;
  const out=unit3(transverse);
  const visible=tween(dot3(out,affineViewRay(view)),.20,.62);
  if(visible===0) return;
  const side=unit3(cross3(axis,out));
  const centre=add3(add3(tip,scale3(axis,-radius*.62)),scale3(out,radius*.65));
  const at=(along:number,width:number)=>project(add3(add3(centre,scale3(axis,along*radius)),scale3(side,width*radius)),view);
  g.moveTo(...at(-.71,-.39))
    .quadraticCurveTo(...at(-.97,0),...at(-.71,.39))
    .quadraticCurveTo(...at(.08,.65),...at(.48,.34))
    .quadraticCurveTo(...at(.67,0),...at(.48,-.34))
    .quadraticCurveTo(...at(.08,-.65),...at(-.71,-.39))
    .closePath().fill({color:0xedb2a1,alpha:.88*visible})
    .stroke({color:crease,alpha:.52*visible,width:.76,join:'round'});
  const a=at(.28,-.38),b=at(.5,0),c=at(.28,.38);
  g.moveTo(...a).quadraticCurveTo(...b,...c).stroke({color:light,width:.8,alpha:.75*visible,cap:'round'});
}

function finger(
  g:Graphics,view:View,digit:Digit,wrist:Vec3,index:number,skinLight:SkinLight,onPaper:boolean,pinch:boolean,
) {
  const nodes=fingerNodes(digit,wrist);
  const sections=fingerSections(nodes);
  const ray=affineViewRay(view);
  if(onPaper) hull(g,sections[2],view,ink,.78);
  const a=project(nodes[0].point,view), b=project(nodes[3].point,view);
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const length=Math.hypot(dx,dy);
  const sign=dy>0?1:-1;
  const lightFrame:FingerLight|undefined=length>6?{
    root:a,across:[dy*sign/length,-dx*sign/length],along:[dx/length,dy/length],
  }:undefined;
  const tone=skinTones.digits[index];
  skinVolume(g,sections,view,skinLight,lightFrame&&{pose:lightFrame,tone});
  const distal=unit3(sub3(nodes[3].point,nodes[2].point));
  const nailNormal:Vec3=index===4 ? (pinch?paperNormal:[-.61,.14,-.77]) : [0,distal[2],-distal[1]];
  nail(g,view,distal,nodes[3].point,digit.radii[3],nailNormal);

  for(const j of [1,2]){
    const a=project(nodes[j-1].point,view), b=project(nodes[j+1].point,view);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<=6||index===4&&j===1) continue;
    const p=project(add3(nodes[j].point,scale3(ray,digit.radii[j]*.78)),view);
    const size=(j===2?.37:.29)*digit.radii[j]*view.scale;
    const nx=(b[1]-a[1])*size/length,ny=(a[0]-b[0])*size/length;
    g.moveTo(p[0]-nx,p[1]-ny)
      .quadraticCurveTo(p[0]+.66,p[1]-.52,p[0]+nx,p[1]+ny)
      .stroke({color:crease,width:j===2?1.2:1.03,alpha:j===2?.71:.54,cap:'round'});
  }
}

function surface(g:Graphics,points:readonly Vec3[],view:View,color:number,outline=1.3) {
  g.poly(points.flatMap(point=>project(point,view))).fill(color);
  if(outline>0) g.stroke({color:ink,width:outline,join:'round'});
}

function button(g:Graphics,view:View,root:Vec3,travel:number) {
  const at=(x:number,y:number,z:number)=>add3(root,[x,y,z]);
  const a=at(-35,16,-22), b=at(35,16,-22), c=at(35,16,22), d=at(-35,16,22);
  const base=[a,b,c,d], below=base.map(p=>add3(p,[0,10,0]));
  const sight=affineViewRay(view);
  const left=sight[0]<0 ? [a,d,below[3],below[0]] : [c,b,below[1],below[2]];
  const forward=sight[2]>0 ? [d,c,below[2],below[3]] : [b,a,below[0],below[1]];
  surface(g,left,view,0x45655f);
  surface(g,forward,view,0x496f65);
  surface(g,base,view,0x739286);
  const disc=(y:number,r:number)=>Array.from({length:28},(_,i)=>{
    const a=i*Math.PI/14;
    return at(r*Math.cos(a),y,r*Math.sin(a));
  });
  const top=disc(travel,13), bottom=disc(16,13);
  const panels=top.map((p,i)=>{
    const j=(i+1)%top.length;
    return {depth:dot3(p,sight)+dot3(top[j],sight),points:[p,top[j],bottom[j],bottom[i]]};
  }).sort((a,b)=>a.depth-b.depth);
  for(const panel of panels) surface(g,panel.points,view,0xbd8750,0);
  surface(g,top,view,0xe3b575);
  line(g,[at(-5,travel,-5),at(0,travel,-7),at(4,travel,-6)],view,0xf6dfad,1.5);
}

const paperPoint=(root:Vec3,x:number,y:number,depth:number)=>add3(add3(root,scale3(paperAcross,x)),
  add3([0,y,0],scale3(paperNormal,depth)));

const tagBottom=-7;
const tagRight=16;
const tagOutline:readonly Point2[]=[[tagRight,32],[-31,32],[-48,21],[-48,tagBottom],[tagRight,tagBottom]];

function tagFace(root:Vec3,depth:number) {
  return tagOutline.map(([x,y])=>paperPoint(root,x,y,depth));
}

function ticketStand(g:Graphics,view:View,root:Vec3) {
  const at=(x:number,y:number,z:number)=>paperPoint(root,x,y,z);
  const foot=tagBottom-57;
  const top=[at(-49,tagBottom,-4),at(-26,tagBottom,-4),at(-26,tagBottom,3),at(-49,tagBottom,3)];
  const a=at(-46,tagBottom,-2),b=at(-31,tagBottom,-2),c=at(-31,foot,-2),d=at(-46,foot,-2);
  const front=dot3(paperNormal,affineViewRay(view))>0;
  const face=[a,b,c,d].map(point=>add3(point,scale3(paperNormal,front?3:-3)));
  surface(g,[at(-53,foot,-6),at(-24,foot,-6),at(-24,foot,4),at(-53,foot,4)],view,0xb19869);
  surface(g,face,view,0xaf9166);
  surface(g,top,view,0xd8bb82);
}

export function isPinchPadCovered(pose:HandStudyPose,view:AffineView) {
  const {paper}=pose;
  if(!paper) return false;
  const projection={...view,flip:false};
  const front=dot3(paperNormal,affineViewRay(view))>0;
  const backDigit=pose.digits[front?0:4];
  const outline=tagFace(paper.grip,front?paperHalfThickness:-paperHalfThickness).map(p=>project(p,projection));
  const pad=ball(add3(pose.wrist,tipOf(backDigit)),backDigit.radii[3]);
  return projectedHull([pad],projection,1.15)
    .every(p=>clipConvex([p],outline).length>0);
}

function ticket(g:Graphics,view:View,grip:Vec3,thumbPad:Vec3,thumbRadius:number) {
  const front=dot3(paperNormal,affineViewRay(view))>=0;
  const at=(x:number,y:number,depth=0)=>paperPoint(grip,x,y,depth);
  const thickness=front?paperHalfThickness:-paperHalfThickness;
  surface(g,tagFace(grip,-thickness),view,0x735e4d);
  surface(g,tagFace(grip,thickness),view,front?0x2e5851:0x497466);
  const fine=thickness*1.02;
  if(front){
    const gap=dot3(sub3(thumbPad,grip),paperNormal)-thumbRadius-paperHalfThickness;
    const centreY=thumbPad[1]-grip[1];
    const shadow=Array.from({length:20},(_,i)=>{
      const angle=i*Math.PI/10;
      return project(at(-1+4.8*Math.cos(angle),Math.max(tagBottom+.45,centreY-1+4.9*Math.sin(angle)),fine),view);
    });
    g.poly(shadow.flat()).fill({color:0x142b26,alpha:.12+.33*(1-tween(gap,0,3))});
  }
  line(g,[at(-35,24,fine),at(-9,24,fine)],view,0xdfc994,1.8);
  line(g,[at(-36,15,fine),at(-7,15,fine)],view,0xd5c592,1.25);
  line(g,[at(-35,8,fine),at(-20,8,fine)],view,0xc0c6a2,1.15);
  const hole=Array.from({length:13},(_,i)=>at(-38+2.2*Math.cos(i*Math.PI/6),18+2.2*Math.sin(i*Math.PI/6),fine));
  surface(g,hole,view,0xd9bc86,.6);
}

export function drawHandView(g:Graphics,view:View,pose:HandStudyPose) {
  const ray=affineViewRay(view);
  const wrist=pose.wrist,skinLight=handLight(view,wrist,ray[2]);
  if(pose.button) button(g,view,pose.button.root,pose.button.travel);
  if(pose.paper) ticketStand(g,view,pose.paper.rest);
  // Paint the connected skin silhouette once, so the finger bases do not
  // acquire dark cuts where they join the palm.
  for(const section of palmShapes(wrist)) hull(g,section,view,ink,1.15);
  for(const digit of pose.digits){
    for(const section of fingerSections(fingerNodes(digit,wrist))) hull(g,section,view,ink,1.15);
  }
  const pieces=[{depth:dot3(add3(wrist,[0,34,0]),ray),paint:()=>palm(g,view,wrist,ray[2],skinLight)}];
  const paper=pose.paper;
  if(paper){
    const thumb=pose.digits[4],pad=add3(wrist,tipOf(thumb));
    pieces.push({depth:dot3(paper.grip,ray),paint:()=>ticket(g,view,paper.grip,pad,thumb.radii[3])});
  }
  for(const [i,digit] of pose.digits.entries()){
    const [base,,bend,tip]=digit.joints;
    let depth=dot3(add3(wrist,add3(scale3(base,.28),add3(scale3(bend,.35),scale3(tip,.37)))),ray);
    // The two pads approach the tag from opposite sides. The paper's
    // depth order stays the same before, during and after a grasp.
    const paperDepth=paper&&dot3(paper.grip,ray);
    if(paperDepth!==undefined&&(i===0||i===4)){
      const front=dot3(paperNormal,ray)>0;
      depth=paperDepth+((i===4)===front?1:-1);
    }
    const onPaper=paperDepth!==undefined && (i===0||i===4) && depth>paperDepth;
    pieces.push({depth,paint:()=>finger(g,view,digit,wrist,i,skinLight,onPaper,paper!==undefined)});
  }
  pieces.sort((a,b)=>a.depth-b.depth);
  for(const piece of pieces) piece.paint();
}
