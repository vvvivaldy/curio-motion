import {Container, Graphics} from 'pixi.js';
import type {Point2, Vec3} from '../../core/spatial';
import {ground, roomDepths, roomEye, roomFocal, roomOffset, roomProject, roomUnproject, worktop, type RoomPlanCount} from './room-perspective';
import {projectAligned, type RoomLens} from './room-camera';
import {clamp} from '../../core/time';

const width=960,height=540;
const windowBox={x:65,y:47,w:230,h:222};
const ink=0x4f3d32;
const brass=0xbb8d4f;
const wood=0x955e42;
const paper=0xf1d7a0;

function poly(g:Graphics,points:Point2[],color:number,alpha=1) {
  g.poly(points.flat()).fill({color,alpha});
}
function line(g:Graphics,points:Point2[],color:number,width=1,alpha=1) {
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.stroke({color,width,alpha,cap:'round',join:'round'});
}
type Project = (point:Vec3)=>Point2;
function face(g:Graphics,points:Vec3[],project:Project,color:number,alpha=1) {
  poly(g,points.map(project),color,alpha);
}
function layer(root:Container,paint?:(graphics:Graphics)=>void) {
  const g=new Graphics();
  root.addChild(g);
  paint?.(g);
  return g;
}

function sky(g:Graphics) {
  for(let i=0;i<24;i++){
    const r=161+i*2, green=192+i, blue=189+i;
    g.rect(-200,30+i*11,1360,11).fill((r<<16)|(green<<8)|blue);
  }
  g.circle(236,103,29).fill({color:0xffefbe,alpha:.85});
  for(const [x,y,w] of [[37,98,51],[156,124,47],[248,139,78],[325,112,39]]){
    g.ellipse(x,y,w,5).fill({color:0xf8edd1,alpha:.58});
    g.ellipse(x+9,y-4,w*.51,5).fill({color:0xf8edd1,alpha:.5});
  }
}

function rooftops(g:Graphics) {
  const houses=[[21,153,63,82,0xb38f78],[83,173,73,104,0xc19f83],[153,140,73,132,0xd3b38e],
    [226,172,77,98,0xbca992],[298,142,67,123,0xc8a382]] as const;
  for(const [x,y,w,h,color] of houses){
    g.rect(x,y,w,h).fill(color);
    g.rect(x+w-10,y,10,h).fill({color:0x664743,alpha:.2});
    poly(g,[[x-6,y+3],[x+w*.44,y-24],[x+w+6,y+3]],0x785e59);
    line(g,[[x-5,y+3],[x+w*.44,y-20]],0xe1ae89,2);
    g.rect(x+w*.76,y-17,6,15).fill(0x9f7465);
    for(const dx of [11,32,53]) for(const dy of [12,35]){
      g.rect(x+dx,y+dy,7,12).fill(0x776b58);
      g.rect(x+dx+1,y+dy+1,4,9).fill(0xe4c88d);
    }
  }
}

function courtyard(g:Graphics) {
  g.rect(-140,235,620,70).fill(0x9a9778);
  g.rect(-140,229,620,8).fill(0xd4bb90);
  for(let x=-130;x<425;x+=15) g.rect(x,236,2,34).fill(0x666b60);
  for(const [x,y,s] of [[36,211,.86],[291,207,1.02],[353,198,1.13]]){
    line(g,[[x+6,y+72],[x,y],[x-7,y-30]],0x615747,3);
    for(let i=0;i<23;i++){
      const dx=Math.sin(i*2.4)*((i%6)+2)*5*s, dy=(i%9-7)*7*s;
      g.circle(x+dx,y+dy,(i%4+4)*2.3*s).fill([0x657866,0x819071,0x95a17b,0xadb389][i%4]);
    }
  }
}

function frameAndWall(g:Graphics,wallBase:number,finish=false) {
  const {x,y,w,h}=windowBox;
  const zone=0xded1af;
  g.rect(-240,-160,1440,160+y).fill(zone);
  g.rect(-240,y,240+x,h).fill(zone);
  g.rect(x+w,y,1140-x-w,h).fill(zone);
  g.rect(-240,y+h,1440,wallBase-y-h).fill(zone);
  g.rect(-240,0,1440,21).fill(0xa57d5c);
  g.rect(-240,20,1440,5).fill(0xb99e75);
  g.rect(-240,wallBase-44,1440,44).fill(0x939785);
  g.rect(-240,wallBase-46,1440,6).fill(0x696e5e);
  g.rect(-240,wallBase-5,1440,5).fill(0x78695a);
  for(let i=0;i<92;i++){
    const px=(i*149)%1230-130, py=34+(i*53)%258;
    if(px>x-16&&px<x+w+16&&py<y+h+23||py>wallBase-49) continue;
    g.ellipse(px,py,2+i%8,.64).fill({color:0x83654c,alpha:.14});
  }
  for(let px=-170;px<1120;px+=120){
    line(g,[[px,wallBase-36],[px,wallBase-8]],0x737665,1);
    g.rect(px+13,wallBase-34,93,21).stroke({color:0xa6a38a,width:1});
  }
  g.rect(x-13,y-13,w+26,h+26).stroke({color:0x9b795d,width:8});
  g.rect(x-6,y-6,w+12,h+12).stroke({color:0xbda180,width:6});
  g.rect(x+w-12,y,12,h).fill({color:0x53453b,alpha:.65});
  g.rect(x,y,9,h).fill(0xc5a481);
  const mullion=x+w/2-5;
  g.rect(mullion,y,10,h).fill(0x9a765b);
  g.rect(mullion+2,y,4,h).fill(0xd8bc91);
  g.rect(x,y+81,w,8).fill(0x9a765b);
  g.rect(x,y+81,w,3).fill(0xe4c79a);
  g.roundRect(x-19,y+h-2,w+39,11,2).fill(0xa68160);
  g.rect(x-16,y+h-1,w+33,3).fill(0xe6c99e);
  for (let i=0;i<7;i++) line(g,[[x-12+i*35,y+h+5],[x+7+i*35,y+h+5.5]],0x765847,.7,.65);
  // A narrow peg rail and the bindery's hanging awls.
  g.rect(325,91,165,15).fill(0x9b7454);
  g.rect(325,91,165,3).fill(0xc4a67e);
  for(const [px,size] of [[341,33],[355,25],[370,finish?23:37],[387,23],[469,31]]) {
    g.circle(px,101,2).fill(0x543b30);
    g.roundRect(px-3,105,6,size,2).fill(px%2?0x735545:0xa8774e);
    line(g,[[px,104+size],[px-1,114+size]],0x536460,1.5);
  }
}

function book(g:Graphics,x:number,y:number,w:number,h:number,color:number) {
  g.roundRect(x,y,w,h,1.5).fill(color).stroke({color:ink,width:.9});
  g.rect(x+2,y+2,w-4,1.2).fill({color:paper,alpha:.58});
  g.rect(x+3,y+h-5,w-6,2).fill({color:paper,alpha:.34});
}
function shelves(g:Graphics) {
  g.roundRect(532,58,170,170,3).fill(0x7b6d56).stroke({color:0x9b7756,width:6});
  g.rect(538,63,158,159).fill(0xa38e6b);
  for(const y of [122,190,222]){
    g.rect(532,y,171,8).fill(wood);
    g.rect(532,y,171,2).fill(0xca9a6c);
    g.rect(539,y+8,157,6).fill({color:0x463a32,alpha:.29});
  }
  const colors=[0x5f7164,0x94654e,0x525e66,0xac8a56,0x725c61];
  for(let i=0;i<8;i++){
    const h=28+((i*7)%23);
    book(g,546+i*12,122-h,10,h,colors[i%colors.length]);
  }
  for(let i=0;i<4;i++) book(g,647+i*10,88+i%2,8,34-i%2,colors[(i+2)%colors.length]);
  for(const [x,y,w] of [[545,177,53],[549,166,48],[551,155,45],[630,208,57]]){
    book(g,x,y,w,11,0x736b54);
    g.rect(x+3,y+2,w-4,6).fill(0xdfc394);
    line(g,[[x+6,y+5],[x+w-4,y+5]],0xb29d7a,.7);
  }
  for(const [x,y,s] of [[622,190,1],[650,190,.84],[676,190,.68]]){
    g.roundRect(x-8*s,y-21*s,16*s,21*s,5*s).fill(0x556e65);
    g.ellipse(x,y-20*s,7*s,3*s).fill(0x91a190);
    g.rect(x-4*s,y-13*s,8*s,7*s).fill(0xcdb084);
    g.ellipse(x-4*s,y-11*s,1.1*s,6*s).fill({color:0xdfd2a3,alpha:.32});
  }
  g.rect(548,200,38,21).fill(0xad8861).stroke({color:ink,width:.8});
  g.rect(552,206,29,9).fill(0xbca17a);
  g.rect(560,208,11,2).fill(0x74664d);
}

function cabinetVolume(g:Graphics,depth:number,project:Project) {
  const first=roomUnproject([737,0],depth)[0],last=roomUnproject([881,0],depth)[0];
  const top=roomUnproject([0,93],depth)[1],back=depth+126;
  face(g,[[first,top,back],[first,top,depth],[first,ground,depth],[first,ground,back]],project,0x6f4838);
  face(g,[[first,top,back],[last,top,back],[last,top,depth],[first,top,depth]],project,0xbc8963);
}

function cabinetFront(g:Graphics,x:number,h:number) {
  g.roundRect(x,93,144,h,2).fill(0x906043).stroke({color:ink,width:1.3});
  g.rect(x+4,94,136,h-10).fill(0x9d6a4a);
  g.rect(x-3,93,150,5).fill(0xc0916b);
  const gap=(h-27)/5;
  for(let i=0;i<5;i++){
    const y=102+i*gap;
    g.roundRect(x+11,y,122,gap-3,2).fill(i%2?0xab7955:0xb2835c).stroke({color:0x72503b,width:1});
    line(g,[[x+15,y+2],[x+129,y+2]],0xceaa78,1);
    for(let j=0;j<3;j++){
      const dy=y+5+j*(gap-10)/3;
      g.moveTo(x+17,dy).quadraticCurveTo(x+60,dy+3,x+128,dy-.4).stroke({color:0x755442,width:.65,alpha:.48});
    }
    g.roundRect(x+54,y+(gap-3)*.5-5,36,9,1.2).fill(0x795a3e);
    g.rect(x+56,y+(gap-3)*.5-4,32,7).fill(brass);
    g.rect(x+62,y+(gap-3)*.5-3,20,5).fill(0xdfc394);
  }
  g.rect(x+6,93+h-8,132,8).fill(0x684c3e);
}

function supplies(g:Graphics,x:number,y:number) {
  g.ellipse(x+27,y-1,54,7).fill({color:0x4b4034,alpha:.22});
  g.roundRect(x-5,y-30,73,29,3).fill(0x906347).stroke({color:ink,width:1.2});
  g.rect(x-5,y-27,73,4).fill(0xbb956d);
  for(let i=0;i<6;i++) line(g,[[x-1,y-20+i*3],[x+63,y-20+i*3.2]],0x6f533f,.9,.7);
  for(let i=0;i<5;i++) {
    const px=x+3+i*12, py=y-56-(i*17)%18;
    poly(g,[[px,py],[px+9,py-1],[px+11,y-29],[px+1,y-29]],i%2?0xcbaa7a:0xe4c995);
    g.ellipse(px+4.5,py,4.5,2.7).fill(0xecdaa7).stroke({color:0x987656,width:.8});
  }
}

function plankFloor(g:Graphics,project:Project,wallDepth:number,lit=false) {
  const trim=project([0,ground,wallDepth])[1];
  if (lit) g.rect(-160,trim-.65,width+320,height-trim+230).fill(0xb59571);
  else g.rect(0,trim-.65,width,height-trim+1).fill(0xb59571);
  const planks=[0xb79873,0xbfa281,0xbc9b78,0xa88765,0xc4a482,0xb49470];
  const near=-365;
  for(let i=-11;i<11;i++){
    const left=i*104,right=left+104;
    face(g,[[left,ground,near],[right,ground,near],[right,ground,wallDepth],[left,ground,wallDepth]],project,planks[(i+12)%planks.length]);
    line(g,[project([left,ground,near]),project([left,ground,wallDepth])],0x6f5543,1,.55);
    for(let j=0;j<5;j++) {
      const x=left+14+j*17, z=-290+(i*73+j*137+1200)%548;
      line(g,[project([x,ground,z]),project([x+4,ground,z+70]),project([x+1,ground,z+127])],0x765c47,.78,.28);
    }
    for(let z=-220+i%3*45;z<wallDepth-18;z+=235) {
      line(g,[project([left,ground,z]),project([right,ground,z])],0x765c47,.9,.55);
    }
  }
  if (lit) return windowLight(g,wallDepth,project);
  const daylight=roomUnproject([windowBox.x+60,trim],wallDepth)[0];
  face(g,[[daylight,ground,wallDepth],[daylight+268,ground,wallDepth],[daylight+526,ground,-318],[daylight+122,ground,-318]],project,0xffe4a9,.29);
}

function desk(g:Graphics,project:Project,legacyShadow=true,finish=false) {
  const {left,right,back,front}=deskRange;
  face(g,[[left-9,ground,front-8],[right+6,ground,front-8],[right+22,ground,back+42],[left+15,ground,back+42]],project,0x503d32,.18);
  for(const z of [back-12,front+12]){
    const color=z>80?0x836249:0x906043;
    for(const x of [left+9,right-16]){
      face(g,[[x,worktop-5,z],[x+12,worktop-5,z],[x+10,ground,z],[x+1,ground,z]],project,color);
      face(g,[[x,worktop-5,z],[x,worktop-5,z+11],[x+1,ground,z+11],[x+1,ground,z]],project,0x75513b);
      line(g,[project([x+4,worktop-27,z]),project([x+4,ground+6,z])],0xba8b62,1,.75);
    }
  }
  face(g,[[left+10,worktop-102,13],[right-6,worktop-102,13],[right-6,worktop-111,13],[left+10,worktop-111,13]],project,0x845d45);
  face(g,[[left,worktop,front],[left,worktop,back],[left,worktop-12,back],[left,worktop-12,front]],project,0x865339);
  face(g,[[right,worktop,front],[right,worktop,back],[right,worktop-12,back],[right,worktop-12,front]],project,0x8e6146);
  face(g,[[left,worktop,front],[right,worktop,front],[right,worktop,back],[left,worktop,back]],project,0xc99a64);
  face(g,[[left,worktop,front],[right,worktop,front],[right,worktop-12,front],[left,worktop-12,front]],project,wood);
  line(g,[project([left,worktop,0]),project([right,worktop,0])],0xe2bb85,1.5);
  if(finish){
    const [x0,y0]=project([0,worktop,45]),[x1,y1]=project([0,worktop+1,45]);
    const unit=Math.hypot(x1-x0,y1-y0);
    for(const [from,to,depth,wave] of [[-66,117,18,2],[-67,91,39,-2],[-34,120,63,2.4],
      [-67,70,91,2.7],[-20,120,112,-2.2],[-67,109,140,1.9]]){
      const points=Array.from({length:13},(_,i)=>{
        const u=i/12;
        return project([from+(to-from)*u,worktop,depth+wave*Math.sin(u*Math.PI*2)]);
      });
      line(g,points,0x906343,Math.max(.85,.69*unit),.53);
    }
    const knot=(size:number)=>Array.from({length:21},(_,i)=>{
      const a=i/20*Math.PI*2;
      return project([94+size*9*Math.cos(a),worktop,36+size*6*Math.sin(a)]);
    });
    for(const size of [1,.55]) line(g,knot(size),0x9b6d47,Math.max(.7,.51*unit),.57);
    for(const [from,to,y] of [[-68,21,-111],[27,123,-113],[-49,123,-115]]){
      line(g,[[from,y,0] as Vec3,[(from+to)/2,y-.55,0] as Vec3,[to,y+.4,0] as Vec3].map(project),
        0xedc698,Math.max(.85,.60*unit),.58);
    }
  } else {
    for(let i=0;i<13;i++){
      const x=left+6+i*15,z=13+(i*37)%115;
      line(g,[project([x,worktop,z]),project([x+Math.min(32,right-x-1),worktop,z+1.8])],0x925f40,.8,.62);
    }
    for(let i=0;i<5;i++){
      const x=left+12+i*38;
      line(g,[project([x,worktop-5-i%3,0]),project([x+28,worktop-6-i%3,0])],0xd6a779,.8,.64);
    }
  }
  if (legacyShadow) g.ellipse(...project([-96,ground+.2,0]),29,4).fill({color:0x51402e,alpha:.26});
}

function foregroundLeft(g:Graphics,reveal=false) {
  poly(g,[[-193,362],[140,362],[193,405],[-193,423]],0x9f764f);
  poly(g,[[-193,416],[193,405],[193,437],[-193,455]],0x654836);
  poly(g,[[193,405],[140,362],[140,389],[193,437]],0x704d37);
  line(g,[[-145,412],[175,408]],0xd0a474,2);
  for(const y of [434,447,467,495,524]) {
    line(g,[[-174,y+8],[146,y-5]],0x785540,1.6);
  }
  g.rect(-130,440,284,reveal?240:128).fill(0x6f5140);
  g.rect(133,437,20,reveal?240:128).fill(0x543d31);
  if (reveal) {
    for (const y of [457,506,555]) {
      g.roundRect(-85,y,206,39,2).fill(0x7d5a44).stroke({color:0x513b2e,width:1.4});
      line(g,[[-80,y+2],[116,y+2]],0xb8865d,1.2,.68);
      line(g,[[-70,y+25],[-25,y+24],[26,y+27],[110,y+24]],0x593f30,1,.58);
      g.roundRect(12,y+13,28,8,2).fill(0xad8453);
      g.roundRect(17,y+15,18,4,1).fill(0x4c3930);
    }
  }
  for(let i=0;i<7;i++){
    const x=12+i%3*4,y=395-i*3;
    poly(g,[[x-22,y-9],[x+88,y-7],[x+120,y+3],[x-5,y+6]],i===6?0xe3c591:0xbe9b71);
    line(g,[[x-5,y+6],[x+120,y+3]],0x8c6a4e,.79);
  }
  g.ellipse(14,377,27,5).fill({color:ink,alpha:.23});
  g.roundRect(-8,340,36,39,7).fill(0x536a60).stroke({color:0x384b45,width:1.5});
  g.ellipse(10,343,16,4).fill(0x87907a);
  for(const [x,y] of [[0,310],[9,318],[15,304],[23,315]]) line(g,[[x,y],[10+(x-12)*.5,343]],0x795739,2.6);
}

function foregroundRight(g:Graphics,reveal=false) {
  poly(g,[[848,393],[1170,392],[1170,468],[780,450]],0xa77a50);
  poly(g,[[780,450],[1170,466],[1170,494],[780,479]],0x644637);
  g.rect(822,477,277,reveal?200:100).fill(0x73513e);
  g.rect(824,478,18,reveal?200:100).fill(0x553e32);
  if (reveal) {
    g.rect(848,495,164,47).fill(0x82593f).stroke({color:0x49352c,width:1.3});
    line(g,[[850,498],[1009,504]],0xb5855c,1);
    g.rect(898,510,30,7).fill(0xae8252);
    g.rect(903,512,19,4).fill(0x4c3930);
  }
  line(g,[[782,451],[1013,460]],0xc89161,2);
  for(let i=0;i<8;i++){
    const y=429-i*2.5;
    poly(g,[[846,y-7],[964,y-6],[983,y+6],[818,y+9]],i===7?0xf1d8a5:0xb8956b);
    line(g,[[820,y+9],[983,y+6]],0x876747,.8);
  }
  poly(g,[[853,413],[938,410],[949,420],[843,425]],0xe8cc9a);
  line(g,[[862,416],[931,413],[937,417],[854,420]],0x9a805e,1);
  g.ellipse(941,396,57,8).fill({color:ink,alpha:.2});
  g.roundRect(890,373,108,22,9).fill(0xc9a475).stroke({color:0x956e4f,width:1});
  g.ellipse(891,384,8,10).fill(0xeac892).stroke({color:0x8e694a,width:1});
  g.ellipse(892,384,3,5).stroke({color:0x957150,width:1});
  line(g,[[935,373],[935,394]],0x736956,2);
}

export function createRoomArt(root:Container,count:RoomPlanCount,createAction:(parent:Container)=>Container,
  addWindowArt?:(outside:Container)=>void) {
  const depths=roomDepths[count];
  const scene=new Container();
  root.addChild(scene);
  const floor=layer(scene);
  const outside=new Container();
  scene.addChild(outside);
  const windowMask=layer(scene);
  outside.mask=windowMask;
  const layers=[layer(outside,sky),layer(outside,rooftops),layer(outside,courtyard)];
  addWindowArt?.(outside);
  const wallBase=roomProject([0,ground,depths[3]],0)[1];
  const wall=layer(scene,g=>frameAndWall(g,wallBase)), shelf=layer(scene,shelves);
  const drawers=layer(scene), stock=layer(scene), table=layer(scene);
  const action=createAction(scene);
  const left=layer(scene,foregroundLeft),right=layer(scene,foregroundRight);
  const flat=[...layers,wall,shelf,null,null,action,left,right];
  return (cameraX:number)=>{
    flat.forEach((drawing,index)=>{if(drawing) drawing.x=roomOffset(depths[index],cameraX);});
    windowMask.clear().rect(windowBox.x+wall.x,windowBox.y,windowBox.w,windowBox.h).fill(0xffffff);
    const project:Project=point=>roomProject(point,cameraX);
    plankFloor(floor.clear(),project,depths[3]);
    cabinetVolume(drawers.clear(),depths[5],project);
    cabinetFront(drawers,project(roomUnproject([737,93],depths[5]))[0],project([0,ground,depths[5]])[1]-93);
    supplies(stock.clear(),647+roomOffset(depths[6],cameraX),project([0,ground,depths[6]])[1]);
    desk(table.clear(),project);
  };
}

const sunlight={x:.65,y:-.59,z:-1} as const;

export function windowFloorPoint(point:Point2,wallDepth:number):Vec3 {
  const [x,y,z]=roomUnproject(point,wallDepth);
  const t=(ground-y)/sunlight.y;
  return [x+t*sunlight.x,ground,z+t*sunlight.z];
}

function windowLight(g:Graphics,wallDepth:number,project:Project) {
  const {x,y,w,h}=windowBox;
  // Two vertical panes, split by the upper transom. Their light and the frame
  // gaps land on the same world floor as the legs and the boots.
  const left=x+9,middle=x+w*.5,right=x+w-12,transom=y+84;
  for(const [a,b] of [[left,middle-5],[middle+5,right]]) {
    for(const [top,bottom] of [[y,transom-3],[transom+5,y+h]]) {
      for(const [inset,alpha] of [[0,.08],[2.4,.095],[5.2,.14]]) {
        const rays:Point2[]=[[a+inset,top+inset],[b-inset,top+inset],[b-inset,bottom-inset],[a+inset,bottom-inset]];
        face(g,rays.map(point=>windowFloorPoint(point,wallDepth)),project,0xffe7ad,alpha);
      }
    }
  }
}

function softShadow(g:Graphics,centre:Vec3,rx:number,rz:number,opacity:number,project:Project) {
  const [x,y,z]=centre;
  for(const [size,amount] of [[1,.22],[.76,.32],[.54,.46]]) {
    const points:Vec3[]=Array.from({length:22},(_,i)=>{
      const a=i/22*Math.PI*2;
      return [x+size*rx*Math.cos(a),y,z+size*rz*Math.sin(a)];
    });
    face(g,points,project,0x4d392d,opacity*amount);
  }
}

function placePlane(drawing:Container,z:number,camera:RoomLens) {
  const scale=(roomFocal+z)/(z-camera.z)*camera.focal/roomFocal;
  const [x,y]=projectAligned([0,0,z],camera);
  drawing.scale.set(scale);
  drawing.position.set(x-roomEye[0]*scale,y-roomEye[1]*scale);
}

interface RoomContacts {
  readonly boots:Vec3[];
  readonly atlas:Point2;
}

export const deskRange={left:-75,right:130,front:0,back:158} as const;
// Keep the paper stock behind the turning lane, before the cabinet.
export const roomStockDepth=326;

export function createRoomCameraArt(root:Container,action:Container,walker?:Graphics,finish=false) {
  const depths=[...roomDepths[10].slice(0,6),roomStockDepth,...roomDepths[10].slice(7)];
  const wallDepth=depths[3], cabinetDepth=depths[5], stockDepth=depths[6];
  const floor=layer(root);
  const outside=new Container();
  root.addChild(outside);
  const mask=layer(root);
  outside.mask=mask;
  const exterior=[
    layer(outside,g=>{g.rect(-850,-550,2600,1400).fill(0xa2c0bd);sky(g);}),
    layer(outside,rooftops),layer(outside,courtyard),
  ];
  const wall=layer(root,g=>frameAndWall(g,roomProject([0,ground,wallDepth],0)[1],finish));
  const shelf=layer(root,shelves);
  const cabinetSides=layer(root);
  const cabinetFace=layer(root,g=>cabinetFront(g,737,roomProject([0,ground,cabinetDepth],0)[1]-93));
  const stock=layer(root,g=>supplies(g,647,roomProject([0,ground,stockDepth],0)[1]));
  const receiver=layer(root);
  const deskGroup=new Container();
  root.addChild(deskGroup);
  const table=layer(deskGroup),topShadow=layer(deskGroup);
  root.addChild(action);
  if (walker) root.addChild(walker);
  const left=layer(root,g=>foregroundLeft(g,true)),right=layer(root,g=>foregroundRight(g,true));

  return (camera:RoomLens,contacts:RoomContacts,walkerBehind=false)=>{
    const project:Project=point=>projectAligned(point,camera);
    const plane=[...exterior,wall,shelf,cabinetFace,stock,action,left,right];
    plane.forEach((g,i)=>placePlane(g,depths[i],camera));
    const {x,y,w,h}=windowBox;
    mask.clear().rect(wall.x+x*wall.scale.x,wall.y+y*wall.scale.y,w*wall.scale.x,h*wall.scale.y).fill(0xffffff);
    plankFloor(floor.clear(),project,wallDepth,true);
    cabinetVolume(cabinetSides.clear(),cabinetDepth,project);
    desk(table.clear(),project,false,finish);
    receiver.clear();
    for(const point of contacts.boots) softShadow(receiver,point,19,18,.64,project);
    for(const z of [12,146]){
      for(const x of [-60,120]) softShadow(receiver,[x,ground,z],21,24,.48,project);
    }
    const lift=clamp((310-contacts.atlas[1])/28);
    const atlasX=roomUnproject(contacts.atlas,0)[0]+7*lift;
    softShadow(topShadow.clear(),[atlasX,worktop,15+22*lift],29+4*lift,14+10*lift,.71-.42*lift,project);

    if(walker){
      const desired=walkerBehind?root.getChildIndex(deskGroup):root.getChildIndex(action)+1;
      const current=root.getChildIndex(walker);
      // setChildIndex uses the final index after removal from the original slot.
      const index=desired-(current<desired?1:0);
      if (current!==index) root.setChildIndex(walker,index);
    }
  };
}
