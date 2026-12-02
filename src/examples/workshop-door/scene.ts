import {Graphics,type Container} from 'pixi.js';
import {pointInFrame3,yawFrame3} from '../../core/frame3';
import {projectPerspective} from '../../core/perspective';
import type {Point2,Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix,tween} from '../../core/time';
import {face,path3,solidBox,type Project3} from '../rigid-study-art';
import {workshopDoorSettings} from './settings';

const centre:Point2=[480,244];
export const doorJamb={left:-237,right:-65,height:250};
const hinge:Vec3=[doorJamb.left+3,0,-13];
const width=165, bottom=4, top=243;
export const doorLeafBounds:{lo:Vec3;hi:Vec3}={lo:[0,bottom,0],hi:[width,top,11]};
const hingeHeights=[52,193] as const;
const rim={color:0x534e3f,width:1.65};

export const workshopDoorTiming = {open:[15,65], close:[87,129]} as const;

export function workshopDoorPose(time:number) {
  const {open,close}=workshopDoorTiming;
  const opening=tween(time,open[0]/24,open[1]/24),closing=tween(time,close[0]/24,close[1]/24);
  const angle=1.12*(opening-closing);
  const camera={x:mix(-64,27,tween(time,.15,5.65)),y:156,z:-606,focal:664};
  const leaf=yawFrame3(hinge,angle);
  return {angle,camera,leaf,hinges:hingeHeights.map(y=>pointInFrame3(leaf,[0,y,0])),
    tip:pointInFrame3(leaf,[width,bottom,0])};
}

function room(g:Graphics,p:Project3,eye:Vec3) {
  const jamb=doorJamb;
  const plane=(left:number,right:number,y0:number,y1:number,z:number,color:number)=>face(g,p,
    [[left,y0,z],[right,y0,z],[right,y1,z],[left,y1,z]],color);
  const floor=(left:number,right:number,near:number,far:number,color:number)=>face(g,p,
    [[left,0,near],[right,0,near],[right,0,far],[left,0,far]],color);
  const box=(lo:Vec3,hi:Vec3,colors:readonly [number,number,number])=>solidBox(g,p,eye,yawFrame3([0,0,0],0),lo,hi,colors,rim);
  plane(-800,800,0,500,220,0x637372);
  floor(-850,850,0,220,0x929184);
  plane(-185,-127,127,205,218,0xd9ceae);
  for(const x of [-185,-156,-127])path3(g,p,[[x,127,217],[x,205,217]],{color:0x687471,width:2});
  path3(g,p,[[-185,169,217],[-127,169,217]],{color:0x687471,width:2});
  for(const z of [57,106,159,199])path3(g,p,[[-480,0,z],[650,0,z]],{color:0x76776c,width:1.3});

  for(const [left,right] of [[-850,jamb.left],[jamb.right,950]]){
    plane(left,right,0,440,0,0xe9ddc3);
    plane(left,right,0,49,-1,0x8d9b8d);
    plane(left,right,47,52,-2,0x6e8378);
  }
  plane(jamb.left,jamb.right,jamb.height,455,0,0xe9ddc3);
  floor(-1300,1400,-418,0,0xbc9874);
  for(const [i,z] of [-34,-78,-135,-204,-299,-393].entries()){
    path3(g,p,[[-1070,0,z],[1300,0,z]],{color:0x826c56,width:1.35});
    for(const x of [-560,-228,140,560]){
      const shift=(i%2)*65,next=[0,-34,-78,-135,-204,-299][i];
      path3(g,p,[[x+shift,0,z],[x+shift,0,next]],{color:0x987d60,width:1.25});
    }
  }

  box([jamb.left-13,0,-15],[jamb.left,251,8],[0xa77854,0x856651,0xc29870]);
  box([jamb.right,0,-15],[jamb.right+13,251,8],[0xa77854,0x856651,0xc29870]);
  box([jamb.left-13,249,-15],[jamb.right+13,263,8],[0xac805c,0x896752,0xc99e74]);
  box([jamb.left,0,-24],[jamb.right,3,6],[0x816d57,0x685a4c,0xa88b66]);

  box([65,190,-13],[294,198,1],[0x9e7959,0x7d6750,0xc6a481]);
  for(const x of [87,272])face(g,p,[[x,190,-13],[x+9,190,-13],[x+9,174,-2],[x,174,-2]],0x846d55,rim);
  const spines=[0x657d76,0x859784,0xa57556,0x778875,0x59706b];
  for(const [i,color] of spines.entries()){
    const x=105+i*30,h=[42,53,40,60,44][i];
    box([x,198,-13],[x+21,198+h,-1],[color,0x5d6051,0xe3d6b3]);
    path3(g,p,[[x+4,208,-14],[x+17,208,-14]],{color:0xd1bd91,width:1.15});
  }
  box([67,83,-89],[308,97,-29],[0xac7954,0x875f47,0xd0a376]);
  for(const x of [77,278])box([x,0,-82],[x+19,84,-64],[0x936a4e,0x765740,0xb9946d]);
  box([119,97,-78],[211,108,-43],[0x567973,0x46605d,0x738e80]);
  box([131,108,-76],[208,117,-42],[0xc7a078,0xa9805c,0xe5c89f]);
  for(const [y,x,len] of [[86,86,48],[91,115,56],[88,205,61],[92,237,54]]){
    path3(g,p,[[x,y,-89],[x+len,y+.4,-89]],{color:0x805d47,width:.9,alpha:.64});
  }
  for(const y of [110,113,116])path3(g,p,[[137,y,-76],[201,y,-76]],{color:0xe8d3ad,width:.9});

  for(const x of [-430,-354,9,358]){
    path3(g,p,[[x,104,-1],[x+21,104,-1]],{color:0xb6ac94,width:1.1,alpha:.65});
  }
}

function createDrawing(root:Container) {
  return root.addChild(new Graphics());
}

export const workshopDoorScene:SceneDefinition<ReturnType<typeof workshopDoorPose>,Graphics>={
  settings:workshopDoorSettings,pose:workshopDoorPose,createDrawing,
  draw(g,{camera,leaf,hinges,tip}) {
    g.clear();
    g.rect(0,0,960,540).fill(0xe9ddc3);
    const p=(point:Vec3)=>projectPerspective(point,camera,centre);
    const eye:Vec3=[camera.x,camera.y,camera.z];
    room(g,p,eye);
    face(g,p,[[hinge[0],0,hinge[2]],[tip[0],0,tip[2]],[tip[0]+49,0,tip[2]-31],[hinge[0]+35,0,hinge[2]-29]],
      {color:0x544b40,alpha:.2});
    solidBox(g,p,eye,leaf,doorLeafBounds.lo,doorLeafBounds.hi,[0x547976,0x455e58,0x6d9084],rim);
    const local:Project3=point=>p(pointInFrame3(leaf,point));
    for(const [lo,hi] of [[26,105],[124,221]]){
      face(g,local,[[15,lo,0],[149,lo,0],[149,hi,0],[15,hi,0]],0x486d6a,{color:0x334f49,width:1.55});
      path3(g,local,[[20,lo+4,0],[143,lo+4,0],[143,hi-5,0]],{color:0x779488,width:1.45});
      for(const x of [36,61,102,123])path3(g,local,[[x,lo+9,0],[x-2,hi-12,0]],{color:0x93a99a,width:.8,alpha:.38});
    }
    solidBox(g,p,eye,leaf,[128,102,-3],[148,140,0],[0x98754c,0x705b41,0xb49a64],{color:0x534935,width:1.3});
    const [kx,ky]=local([139,124,-7]);
    g.circle(kx,ky,5.2).fill(0xcea766).stroke({color:0x5a4b33,width:1.4});
    g.circle(kx-1.5,ky-1.5,1.45).fill(0xe9c987);
    for(const [i,y] of hingeHeights.entries()){
      const [x,,z]=hinges[i];
      face(g,p,[[x-13,y-8,z-3],[x,y-8,z],[x,y+8,z],[x-13,y+8,z-3]],0x98794f,rim);
      face(g,local,[[0,y-7,0],[16,y-7,0],[16,y+7,0],[0,y+7,0]],0xb69560,rim);
      path3(g,p,[[x,y-9,z],[x,y+9,z]],{color:0x554936,width:7});
      path3(g,p,[[x,y-8,z],[x,y+8,z]],{color:0xc7ab75,width:4});
    }
  },
};
