import type {Graphics} from 'pixi.js';
import type {Point2,Vec3} from '../../core/spatial';
import {mix} from '../../core/time';
import {crate,pier,project,projectionScale,type LighthousePose} from './motion';

type Pen = {color:number,width:number,alpha?:number};
type Projection = (point:Vec3) => Point2;

export function polygon(g:Graphics,points:readonly Point2[],color:number,pen?:Pen) {
  g.poly(points.flatMap(p=>[...p])).fill(color);
  if (pen) g.stroke({join:'round',...pen});
}

export function line(g:Graphics,points:readonly Point2[],pen:Pen) {
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.stroke({cap:'round',join:'round',...pen});
}

const waterLight = {color:0xe0ded0,width:1.2,alpha:.43};
const ink = 0x34484b;
const timberInk = 0x644f45;
const skyA = 0xb1cac8;
const skyB = 0xf2d9ad;
function hue(a:number,b:number,t:number) {
  const channel = (shift:number) => Math.round(mix((a>>shift)&255,(b>>shift)&255,t)) << shift;
  return channel(16) + channel(8) + channel(0);
}

function coast(g:Graphics,p:Projection) {
  const ridge = (z:number,base:number,points:readonly Point2[],fill:number) => {
    polygon(g,[p([points[0][0],base,z]),...points.map(([x,y])=>p([x,y,z])),
      p([points[points.length-1][0],base,z])],fill);
  };
  ridge(3260,-58,[[-5100,20],[-4200,106],[-3600,128],[-3320,181],[-2730,147],[-2080,232],
    [-1750,263],[-1530,220],[-1160,200],[-930,151],[-470,203],[-160,163],[340,194],[728,129],
    [1280,126],[1660,171],[2490,118],[4210,170]],0x94a9a0);
  ridge(2740,-64,[[-4000,49],[-3250,133],[-3000,126],[-2370,187],[-2150,184],[-1930,151],
    [-1490,129],[-1190,104],[-740,114],[-460,74],[100,97],[505,51],[950,61],[1390,38],[2360,82],[4050,60]],0x819e98);
}

function sea(g:Graphics,p:Projection,details?: () => void) {
  for (let i=0; i<44; i++) {
    g.rect(0,332 + i*8,1280,8.5).fill(hue(0x99b6b0,0x416f75,i/43));
  }
  if (details) { details(); return; }
  const reflections: readonly (readonly [number,number,number])[] = [
    [-900,770,122],[-672,753,83],[-490,1400,190],[-296,1070,139],[-132,570,45],[-26,1570,178],
    [42,679,95],[168,943,54],[310,533,104],[343,1800,107],[533,688,85],[736,804,76],[932,585,133],
    [-730,436,111],[-482,385,45],[-242,424,106],[363,402,112],[798,430,136],[-970,1120,161],
    [-630,2290,160],[-250,2104,279],[600,2031,204],[1103,1890,115],[410,1270,68],
  ];
  for (const [x,z,width] of reflections) {
    const [sx,sy] = p([x,-58,z]);
    const span = width * projectionScale(z);
    g.moveTo(sx,sy).quadraticCurveTo(sx+span*.45,sy-1.5,sx+span,sy)
      .stroke({...waterLight,width:1+projectionScale(z)*.9});
  }
  for (const [i,width] of [53,127,91,62,117,73,134,101,58,103,77].entries()) {
    const z = 2180 - i*133;
    const position = p([230 + i*4,-60,z]);
    line(g,[[position[0]-width/2,position[1]],[position[0]+width/2,position[1]]],
      {color:0xf0d69e,width:1.6,alpha:.34});
  }
}

export const lantern = {x:925,y:491,z:1480};
export const lanternAngleAt = (time:number) => time/8.4*(2*Math.PI)+.42;

export function lanternRayPoint(angle:number,reach:number,edge:number):Vec3 {
  return [
    lantern.x+reach*Math.cos(angle),
    lantern.y+edge*(12+reach*.065),
    lantern.z+reach*Math.sin(angle),
  ];
}

function lanternSweep(g:Graphics,p:Projection,angle:number,gain:number) {
  const ray = (reach:number,edge:number) => p(lanternRayPoint(angle,reach,edge));
  const frontLight = (1-Math.sin(angle))*.5;
  const range = 1180;
  const slices = 14;
  for (const [spread,strength,color,falloff] of [[1,.24,0xfff0ba,1.7],[.56,.29,0xfff6d2,2.4]] as const) {
    for (let i=0;i<slices;i++) {
      const from = i/slices*range, to = (i+1)/slices*range;
      const fade = (1-(i+.5)/slices)**falloff;
      g.poly([ray(from,-spread),ray(to,-spread),ray(to,spread),ray(from,spread)].flat())
        .fill({color,alpha:gain*strength*fade*(.93+.31*frontLight)});
    }
  }
}

function lighthouse(g:Graphics,p:Projection,time:number,lightGain:number) {
  const island = (pts:readonly Vec3[],fill:number) => polygon(g,pts.map(p),fill);
  island([[595,-65,1470],[656,-21,1500],[727,14,1460],[804,31,1470],[955,26,1450],[1030,3,1440],
    [1162,6,1490],[1250,-28,1420],[1316,-52,1420],[1290,-72,1390],[650,-74,1400]],0x576f6b);
  island([[595,-65,1470],[721,-43,1390],[814,-52,1360],[938,-34,1380],[1087,-52,1360],
    [1243,-48,1370],[1316,-52,1420],[1290,-79,1390],[653,-79,1400]],0x4b6665);
  const {x,z} = lantern;
  const angle = lanternAngleAt(time);
  lanternSweep(g,p,angle,lightGain);
  const face = (pts:readonly Point2[],color:number,pen?:Pen) =>
    polygon(g,pts.map(([dx,y])=>p([x+dx,y,z])),color,pen);
  const towerPen = {color:0x56635d,width:1.45};
  face([[-70,17],[69,17],[34,440],[-33,440]],0xe7d6ad,towerPen);
  face([[18,18],[66,18],[34,440],[3,440]],0xc1bda0);
  face([[-58,122],[60,122],[55,188],[-51,188]],0xa95f4f);
  face([[-43,302],[45,302],[40,363],[-39,363]],0xaf6956);
  face([[22,122],[60,122],[55,188],[17,188]],0x93554d);
  face([[10,302],[45,302],[40,363],[6,363]],0x93554d);
  face([[-7,49],[10,49],[11,86],[2,94],[-7,86]],0x586765);
  face([[-7,229],[7,229],[7,255],[-7,255]],0x586765);
  face([[-44,454],[43,454],[36,525],[-36,525]],0xfae2a3,towerPen);
  face([[7,458],[36,458],[31,521],[8,521]],0xffebb9);
  const glow = p([x+18*Math.cos(angle),lantern.y,z]);
  const frontLight = (1-Math.sin(angle))*.5;
  g.ellipse(...glow,4.5+frontLight*2,7.4).fill({color:0xfff5cc,alpha:.45+frontLight*.4});
  for (const offset of [-23,0,22]) line(g,[p([x+offset,455,z]),p([x+offset,525,z])],{color:0x646559,width:1.5});
  face([[-58,437],[60,437],[60,452],[-58,452]],0x586460,towerPen);
  face([[-50,525],[50,525],[7,556],[-8,556]],0x596a68,towerPen);
  line(g,[p([x,556,z]),p([x,577,z])],{color:0x596a68,width:1.7});
}

function boards(g:Graphics,p:Projection) {
  const boardEnds = [pier.near,-239,-184,-130,-77,-21,36,96,160,225,278,pier.far];
  const shades = [0x97735b,0xa17d63,0xa68368,0xaa876c,0xa78368,0xb08d71,0xa9896f,0xad8f76,0xb09378,0xaf947b,0xb5997f];
  const floor = (x:number,z:number) => p([x,0,z]);
  for (let i=0;i<boardEnds.length-1;i++) {
    const a = boardEnds[i], b = boardEnds[i+1];
    polygon(g,[floor(pier.left,a),floor(pier.right,a),floor(pier.right,b),floor(pier.left,b)],shades[i]);
    line(g,[floor(pier.left,b),floor(pier.right,b)],{color:timberInk,width:1.8,alpha:.85});
    line(g,[floor(pier.left,b-2),floor(pier.right,b-2)],{color:0xe0b88e,width:1.2,alpha:.67});
    const offset = ((i*137)%360)-190;
    for (const join of [offset-510,offset,offset+512]) {
      line(g,[floor(join,a),floor(join,b)],{color:timberInk,width:1.3,alpha:.72});
      for (const z of [a+9,b-10]) {
        for (const dx of [-7,7]) g.circle(...floor(join+dx,z),1.5*projectionScale(z)).fill({color:0x5a5149,alpha:.7});
      }
    }
    for (let j=0;j<8;j++) {
      const x = -847 + j*209 + (i*61 + j*37)%109;
      const z = a + 10 + (j*19 + i*11)%(b-a-18);
      const len = 43 + (i*89 + j*53)%147;
      g.moveTo(...floor(x,z)).quadraticCurveTo(...floor(x+len*.47,z + (j%2 ? -4 : 3)),...floor(x+len,z))
        .stroke({color:j%3===0?0xe2c29c:timberInk,width:j%3===0?1.2:.8,alpha:.47,cap:'round'});
    }
  }
  line(g,[floor(pier.left,pier.far),floor(pier.right,pier.far)],{color:0x6b6452,width:4});
}

const ropeSeat = (high:number) => high-31;

function rail(g:Graphics,p:Projection,posts:readonly number[],z:number,high:number) {
  const band = (x:number,x2:number,y:number,width:number,front:number,rear:number,fill:number) =>
    polygon(g,[p([x,y,front]),p([x2,y,front]),p([x2,y+width,rear]),p([x,y+width,rear])],
      fill,{color:ink,width:1.7});
  for(let i=0;i<posts.length-1;i++){
    const x1=posts[i], x2=posts[i+1];
    band(x1,x2,high-13,12,z+2,z+14,0x907d62);
    band(x1,x2,high-13,12,z+2,z+2,0x746a57);
    const a=p([x1,ropeSeat(high),z]),b=p([x2,ropeSeat(high),z]);
    const mid=p([(x1+x2)/2,high-57,z]);
    for (const [color,width] of [[0x665b4d,5.4],[0xd0ab76,3.4]] as const) {
      g.moveTo(...a).quadraticCurveTo(...mid,...b).stroke({color,width,cap:'round'});
    }
  }
  for (const x of posts){
    const point = (dx:number,y:number,dz=0) => p([x+dx,y,z+dz]);
    const top = high+12;
    const nearLeft = point(-8,top), nearRight = point(8,top);
    const farRight = point(17,top,14), farLeft = point(1,top,14);
    const frontBaseLeft = point(-8,0), frontBaseRight = point(8,0), rearBaseRight = point(17,0,14);
    const postPen = {color:ink,width:1.45};
    polygon(g,[frontBaseRight,rearBaseRight,farRight,nearRight],0x6e6552,postPen);
    polygon(g,[frontBaseLeft,frontBaseRight,nearRight,nearLeft],0x958264,postPen);
    polygon(g,[nearLeft,nearRight,farRight,farLeft],0xbca27b,postPen);
    line(g,[point(-3,high-8),point(-4,16)],{color:0xbe9b71,width:1.2,alpha:.7});
    for(const y of [ropeSeat(high)+8,ropeSeat(high)]) {
      line(g,[point(-8,y),point(8,y-1),point(17,y-1,14)],{color:0xb79b6f,width:2.1});
    }
  }
}

function birds(g:Graphics,p:Projection,time:number) {
  const flock = [
    {x:-1010,y:562,z:2320,span:60,phase:.3,speed:114},
    {x:-873,y:607,z:2440,span:52,phase:1.8,speed:109},
    {x:-688,y:531,z:2580,span:46,phase:3.1,speed:106},
  ];
  for (const {x,y,z,span,phase,speed} of flock) {
    const beat = time*9.5+phase;
    const glide = .35+.65*(.5+.5*Math.sin(time*1.1+phase))**2;
    const wing = Math.sin(beat)*.49*glide;
    const [sx,sy] = p([x+time*speed,y+10*Math.sin(time*.95+phase)+2*Math.sin(beat)*glide,z]);
    const width = span*projectionScale(z);
    const at = (dx:number,dy:number):Point2 => [sx+width*dx,sy+width*dy];
    const color = 0x536c6b;
    g.moveTo(...at(-.08,0)).quadraticCurveTo(...at(-.45,-.22-wing*.50),...at(-1,-.14-wing))
      .quadraticCurveTo(...at(-.57,.04-wing*.54),...at(-.13,.10)).closePath().fill(color);
    g.moveTo(...at(.03,-.07)).quadraticCurveTo(...at(.43,-.29-wing*.54),...at(.76,-.30-wing*.86))
      .quadraticCurveTo(...at(.59,-.07-wing*.56),...at(.07,.05)).closePath().fill(color);
    g.moveTo(...at(-.31,.13)).quadraticCurveTo(...at(.10,-.13),...at(.44,-.08))
      .quadraticCurveTo(...at(.31,.07),...at(-.31,.13)).closePath().fill(color);
  }
}

export function paintHarbor(g:Graphics,p:Projection,time:number,effects?: {water?: () => void; lightGain?:number}) {
  for (let i=0; i<56; i++) g.rect(0,i*6,1280,6.2).fill(hue(skyA,skyB,i/55));
  const sun = p([540,495,3420]);
  g.circle(...sun,66).fill({color:0xffe8b0,alpha:.21});
  g.circle(...sun,55).fill(0xf6e5af);
  for (const [x,y,width] of [[-2541,414,167],[-1855,318,235],[2360,410,309],[-3090,575,226]] as const) {
    line(g,[p([x,y,3330]),p([x+width,y,3330])],{color:0xf4e5c7,width:2.3,alpha:.66});
  }
  coast(g,p);
  sea(g,p,effects?.water);
  lighthouse(g,p,time,effects?.lightGain??1);
  birds(g,p,time);
  boards(g,p);
  rail(g,p,[-1050,-695,-326,88,491,862,1215],pier.far,92);
}

export function paintCrate(g:Graphics,p:Projection) {
  const {left,right,front,back,height} = crate;
  const outline = {color:0x314a54,width:2.6};
  const face = (points:readonly Vec3[],fill:number,pen?:Pen) => polygon(g,points.map(p),fill,pen);
  // This camera travels to the left of the crate, exposing its left side.
  face([[left,0,back],[left,0,front],[left,height,front],[left,height,back]],0x46626a,outline);
  face([[left,height,back],[right,height,back],[right,height,front],[left,height,front]],0x789593,outline);
  face([[left,0,front],[right,0,front],[right,height,front],[left,height,front]],0x50727c,outline);
  for (const y of [22,46,70,94]) {
    line(g,[p([left+1,y,front]),p([right-1,y,front])],{color:0x354f5b,width:2});
    line(g,[p([left+4,y-2,front]),p([right-4,y-2,front])],{color:0x83a2a3,width:1,alpha:.82});
  }
  for (const [lo,hi] of [[left+12,left+29],[right-29,right-12]]) {
    face([[lo,3,front],[hi,3,front],[hi,height-2,front],[lo,height-2,front]],0x64868a,outline);
    for (const y of [14,88]) {
      g.circle(...p([(lo+hi)/2,y,front]),2.7).fill(0x354f5b);
      g.circle(...p([(lo+hi)/2-1,y+1,front]),.9).fill(0xb3b9a6);
    }
  }
  face([[9,49,front],[66,49,front],[66,75,front],[9,75,front]],0xd3ae76,{color:0x554d42,width:1.8});
  for(const x of [15,60]) g.circle(...p([x,62,front]),2.0).fill(0x595346);
  line(g,[p([26,61,front]),p([48,61,front])],{color:0x806954,width:2.0});
  for (const z of [15,45,72,97]) {
    line(g,[p([left+2,height,z]),p([right-2,height,z])],{color:0x536d70,width:1.4,alpha:.85});
  }
  const rope = (cx:number,cz:number,rx:number,rz:number,y:number) => Array.from({length:33},(_,i) => {
    const a = i/32*Math.PI*2;
    return p([cx+rx*Math.cos(a),y,cz+rz*Math.sin(a)]);
  });
  for (const [cx,cz,rx,rz,y] of [[16,57,55,28,109],[20,61,48,25,112],[23,58,38,20,115]] as const) {
    const points = rope(cx,cz,rx,rz,y);
    line(g,points,{color:0x765e49,width:6});
    line(g,points,{color:0xe0bd89,width:3.7});
  }
  const loose = [[57,113,47],[81,110,30],[119,109,26],[131,106,10],[123,86,front-2],[137,70,front-2],
    [145,60,front-2]].map(([x,y,z])=>p([x,y,z]));
  line(g,loose,{color:0x665647,width:5.6});
  line(g,loose,{color:0xdfb985,width:3.3});
}

export function paintShadows(g:Graphics,p:Projection,pose:LighthousePose) {
  const floor = (x:number,z:number) => p([x,0,z]);
  const {left,right,front,back} = crate;
  polygon(g,[floor(left-24,front-15),floor(right+23,front-15),floor(right+38,back+18),floor(left+7,back+20)],0x8c7160);
  const [x,,z] = pose.root;
  for (const [i,alpha] of [.12,.12,.16].entries()) {
    const [sx,sy]=floor(x+4,z);
    const scale=projectionScale(z);
    g.ellipse(sx,sy,(59-i*9)*scale,(11-i*1.7)*scale).fill({color:0x51483e,alpha});
  }
  for (const {foot} of pose.legs) {
    const [x,y,z]=foot.position;
    const [sx,sy]=floor(x+6*Math.cos(foot.heading),z+6*Math.sin(foot.heading));
    g.ellipse(sx,sy,20*projectionScale(z),3.7).fill({color:0x393d3a,alpha:Math.max(0,.32-y/68)});
  }
}

export function paintForeground(g:Graphics,p:Projection) {
  const rope = (points:Vec3[]) => {
    line(g,points.map(p),{color:0x544b40,width:13});
    line(g,points.map(p),{color:0xb59a71,width:8});
    line(g,points.map(([x,y,z])=>p([x,y+2,z])),{color:0xd0b487,width:2.2});
  };
  rope([[-780,45,-280],[-622,13,-266],[-530,16,-259],[-446,ropeSeat(56),-254]]);
  rail(g,p,[-446],-254,56);
  rope([[378,ropeSeat(58),-242],[473,16,-266],[552,13,-277],[677,49,-289]]);
  rail(g,p,[378],-242,58);
}
