import type {Graphics} from 'pixi.js';
import {add3,affineProject,affineViewRay,dot3,scale3,type AffineView} from '../../core/frame3';
import type {Point2,Vec3} from '../../core/spatial';
import {paperAcross,paperHalfThickness,paperNormal,type Digit,type HandStudyPose} from './pose';

const ink=0x44302e, skin=0xd29474, skinShade=0xc48164, light=0xeabb98, crease=0xa46a53;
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
function hull(g:Graphics,bubbles:readonly Bubble[],view:View,color:number,grow=0) {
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
  g.poly(convexHull(points).flat()).fill(color);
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

function palm(g:Graphics,view:View,origin:Vec3,facing:number) {
  const at=(x:number,y:number,z:number)=>add3(origin,[x,y,z]);
  const palmar=facing>=0;
  const color=facing>=-.18?skin:skinShade;
  for(const section of palmShapes(origin)) hull(g,section,view,color);
  // An external cuff closes the study crop. The wrist itself has no stroke across it.
  hull(g,[bubble(at(-2,-55,-2),23,6.6,12.6),bubble(at(-2,-38,-2),21.4,5.3,12)],view,ink,1.1);
  hull(g,[bubble(at(-2,-55,-2),23,6.6,12.6),bubble(at(-2,-38,-2),21.4,5.3,12)],view,0x3a655f);
  const z=palmar?9.9:-9.5;
  line(g,[at(-14,-38,palmar?10:-9),at(-8,-37,palmar?12:-11),at(6,-37,palmar?12:-11),at(15,-38,palmar?9:-8)],
    view,0x83a38d,1.55);
  if(facing>.2){
    line(g,[at(-10,42,z),at(-4,37,z+.5),at(-3,29,z),at(-8,19,8.8)],view,crease,1.55);
    line(g,[at(-4,45,z),at(8,43,z+.3),at(16,39,7.4)],view,crease,1.3);
    line(g,[at(5,28,10.4),at(11,28,9.3),at(15,26,8.4)],view,light,1.8);
  }else if(facing<-.2){
    line(g,[at(-7,14,z),at(-8,35,z),at(-12,46,-8.8)],view,0xe0a481,1.45);
    line(g,[at(3,16,z),at(5,34,z),at(7,45,-8.7)],view,0xe0a481,1.45);
  }
}

const fingerNodes=(digit:Digit,wrist:Vec3)=>digit.joints.map((point,i)=>ball(add3(point,wrist),digit.radii[i]));
const fingerSections=(nodes:Bubble[])=>nodes.slice(1).map((node,i)=>[nodes[i],node]);

function finger(g:Graphics,view:View,digit:Digit,wrist:Vec3,index:number,onPaper:boolean) {
  const nodes=fingerNodes(digit,wrist);
  const sections=fingerSections(nodes);
  const ray=affineViewRay(view);
  const tones=ray[2]>=-.18?[0xd89a79,0xd79a76,0xd59875,0xcf9170,0xd29474]:[0xce8b6e,0xcd8c6d,0xc8886c,0xc48267,0xc48164];
  if(onPaper) hull(g,sections[2],view,ink,.72);
  for(const section of sections) hull(g,section,view,tones[index]);
  const knee=add3(nodes[2].point,scale3(ray,digit.radii[2]*.72));
  const p=project(knee,view);
  const a=project(nodes[1].point,view), b=project(nodes[3].point,view);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(length>5){
    const nx=(b[1]-a[1])*2.2/length,ny=(a[0]-b[0])*2.2/length;
    g.moveTo(p[0]-nx,p[1]-ny).quadraticCurveTo(p[0]+.8,p[1]-.45,p[0]+nx,p[1]+ny)
      .stroke({color:crease,width:1.15,alpha:.72,cap:'round'});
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

function ticketStand(g:Graphics,view:View,root:Vec3) {
  const at=(x:number,y:number,z:number)=>paperPoint(root,x,y,z);
  const top=[at(-49,-31,-4),at(-26,-31,-4),at(-26,-31,3),at(-49,-31,3)];
  const a=at(-46,-31,-2),b=at(-31,-31,-2),c=at(-31,-64,-2),d=at(-46,-64,-2);
  const front=dot3(paperNormal,affineViewRay(view))>0;
  const face=[a,b,c,d].map(point=>add3(point,scale3(paperNormal,front?3:-3)));
  surface(g,[at(-53,-64,-6),at(-24,-64,-6),at(-24,-64,4),at(-53,-64,4)],view,0xb19869);
  surface(g,face,view,0xaf9166);
  surface(g,top,view,0xd8bb82);
}

function ticket(g:Graphics,view:View,grip:Vec3) {
  const front=dot3(paperNormal,affineViewRay(view))>=0;
  const at=(x:number,y:number,depth=0)=>paperPoint(grip,x,y,depth);
  const shape=(depth:number)=>[at(7,8,depth),at(-31,8,depth),at(-48,-3,depth),
    at(-48,-31,depth),at(7,-31,depth)];
  const thickness=front?paperHalfThickness:-paperHalfThickness;
  surface(g,shape(-thickness),view,0x735e4d);
  surface(g,shape(thickness),view,front?0x416d64:0x668d7d);
  const fine=thickness*1.02;
  line(g,[at(-35,0,fine),at(-9,0,fine)],view,0xdfc994,1.8);
  line(g,[at(-36,-9,fine),at(-7,-9,fine)],view,0xd5c592,1.25);
  line(g,[at(-35,-15,fine),at(-20,-15,fine)],view,0xc0c6a2,1.15);
  const hole=Array.from({length:13},(_,i)=>at(-38+2.2*Math.cos(i*Math.PI/6),-4+2.2*Math.sin(i*Math.PI/6),fine));
  surface(g,hole,view,0xd9bc86,.6);
}

export function drawHandView(g:Graphics,view:View,pose:HandStudyPose) {
  const ray=affineViewRay(view);
  const wrist=pose.wrist;
  if(pose.button) button(g,view,pose.button.root,pose.button.travel);
  if(pose.paper) ticketStand(g,view,pose.paper.rest);
  // Paint the connected skin silhouette once, so the finger bases do not
  // acquire dark cuts where they join the palm.
  for(const section of palmShapes(wrist)) hull(g,section,view,ink,1.15);
  for(const digit of pose.digits){
    for(const section of fingerSections(fingerNodes(digit,wrist))) hull(g,section,view,ink,1.15);
  }
  const pieces=[{depth:dot3(add3(wrist,[0,34,0]),ray),paint:()=>palm(g,view,wrist,ray[2])}];
  const paper=pose.paper;
  if(paper) pieces.push({depth:dot3(paper.grip,ray),paint:()=>ticket(g,view,paper.grip)});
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
    pieces.push({depth,paint:()=>finger(g,view,digit,wrist,i,onPaper)});
  }
  pieces.sort((a,b)=>a.depth-b.depth);
  for(const piece of pieces) piece.paint();
}
