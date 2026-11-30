import {Graphics,type Container} from 'pixi.js';
import {pointInFrame3,yawFrame3,type Frame3} from '../../core/frame3';
import {projectPerspective,perspectiveScale} from '../../core/perspective';
import type {Point2,Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix,tween} from '../../core/time';
import {face,path3,solidBox,type Project3} from '../rigid-study-art';
import {cargoSize,cranePose,pads,slewPivot,tower} from './motion';
import {paintSite} from './site';
import {yardCraneSettings} from './settings';

const centre:Point2=[480,255];
const metal=[0xc18c48,0x8b6240,0xd9ab62] as const;
const outline={color:0x634f3a,width:1.55};
const rigInk={color:0x394645,width:2.25};

function towerArt(g:Graphics,p:Project3,eye:Vec3) {
  const base=yawFrame3(tower,0);
  const local:Project3=v=>p(pointInFrame3(base,v));
  solidBox(g,p,eye,base,[-54,0,-41],[54,12,42],[0x998c76,0x817966,0xb2a58a],outline);
  for(const z of [17,-17]){
    for(const x of [-24,24])solidBox(g,p,eye,base,[x-4,12,z-4],[x+4,325,z+4],metal,outline);
    for(let y=14;y<298;y+=38){
      path3(g,local,[[-24,y,z],[24,y,z],[y%76===14?-24:24,y+38,z],[y%76===14?24:-24,y,z]],{color:z<0?0xad7949:0x8b6746,width:3.1});
    }
  }
  for(const x of [-23,23]){
    for(const y of [14,89,164,239,314])path3(g,local,[[x,y,-17],[x,y,17]],{color:0x98724b,width:2.2});
  }
  solidBox(g,p,eye,base,[-39,312,-33],[39,328,33],metal,outline);
  solidBox(g,p,eye,base,[-17,327,-17],[17,slewPivot[1]+5,17],[0x797969,0x5e6459,0x949285],outline);
}

function boomArt(g:Graphics,p:Project3,eye:Vec3,boom:Frame3) {
  const local:Project3=v=>p(pointInFrame3(boom,v));
  for(const z of [17,-17]){
    const pen={color:z<0?0xbb834b:0x866445,width:z<0?3.3:2.7};
    path3(g,local,[[-133,7,z],[-102,32,z],[505,33,z],[548,12,z]],pen);
    for(let x=-101;x<=450;x+=55){
      path3(g,local,[[x,9,z],[x+28,32,z],[x+55,9,z]],pen);
    }
    path3(g,local,[[-108,10,z],[548,10,z]],{...pen,width:4});
  }
  for(const x of [-84,25,134,243,352,461]){
    path3(g,local,[[x,31,-17],[x,31,17]],{color:0x9a7044,width:2.0});
  }
  solidBox(g,p,eye,boom,[-132,-5,-29],[-83,31,27],[0x958b73,0x746e60,0xb5ac91],outline);
  solidBox(g,p,eye,boom,[-48,7,-29],[-4,35,22],metal,outline);
  solidBox(g,p,eye,boom,[7,-9,-35],[46,26,11],[0x9f8354,0x806844,0xba9c69],outline);
  face(g,local,[[11,8,-35],[40,8,-35],[40,22,-35],[11,22,-35]],0x566f6e,{
    color:0x485351,width:1.3,
  });
  path3(g,local,[[25,8,-36],[25,22,-36]],{color:0x9caca3,width:1.2});
}

function cargoArt(g:Graphics,p:Project3,eye:Vec3,cargo:Frame3,anchor:Vec3) {
  const {halfWidth:w,halfDepth:d,height:h}=cargoSize;
  solidBox(g,p,eye,cargo,[-w,0,-d],[w,h,d],[0xb58a6b,0x8e6b56,0xcca787],outline);
  const local:Project3=v=>p(pointInFrame3(cargo,v));
  for(const y of [13,23,36,45]){
    path3(g,local,[[-w+4,y,-d],[w-4,y,-d]],{color:0x8f7059,width:1.2,alpha:.76});
    path3(g,local,[[w,y,-d+4],[w,y,d-4]],{color:0x745e50,width:1,alpha:.65});
  }
  for(const x of [-24,24]){
    face(g,local,[[x-3,0,-d-1],[x+3,0,-d-1],[x+3,h,-d-1],[x-3,h,-d-1]],0x665f52);
    face(g,local,[[x-3,h,-d],[x+3,h,-d],[x+3,h,d],[x-3,h,d]],0x827968);
  }
  const [ax,ay]=p(anchor);
  g.ellipse(ax,ay+1,5.4,6.2).fill(0x645342).stroke({color:0xd9be91,width:1.5});
}

function hoistArt(g:Graphics,p:Project3,eye:Vec3,pose:ReturnType<typeof cranePose>) {
  const {trolley,ropeStart,ropeEnd,hook}=pose;
  solidBox(g,p,eye,trolley,[-22,-9,-22],[22,9,22],[0x586565,0x444e4c,0x77847e],outline);
  const local:Project3=v=>p(pointInFrame3(trolley,v));
  for(const x of [-12,12]){
    const [px,py]=local([x,2,-23]);
    g.circle(px,py,3.25).fill(0xc3aa75).stroke({color:0x45453d,width:1.2});
  }
  path3(g,p,[ropeStart,ropeEnd],rigInk);
  const [x,y]=p(ropeEnd),[hx,hy]=p(hook);
  g.moveTo(x,y).lineTo(hx,hy-3).quadraticCurveTo(hx-6,hy+7,hx,hy+7)
    .quadraticCurveTo(hx+6,hy+7,hx+6,hy-1).stroke({...rigInk,width:3,cap:'round',join:'round'});
}

function createDrawing(root:Container) {
  return root.addChild(new Graphics());
}

export const yardCraneScene:SceneDefinition<ReturnType<typeof cranePose>,Graphics>={
  settings:yardCraneSettings,pose:cranePose,createDrawing,
  draw(g,pose){
    const {camera,cargo,eye}=pose;
    const p=(point:Vec3)=>projectPerspective(point,camera,centre);
    const view:Vec3=[camera.x,camera.y,camera.z];
    g.clear();
    paintSite(g,p,pads);
    const [x,y,z]=cargo.origin;
    const shadowY=Math.max(...pads.map(pad=>pad.top*(1-tween(
      Math.hypot(x-pad.centre[0],z-pad.centre[2]),24,47,
    ))));
    const [sx,sy]=p([x+8+y*.11,shadowY,z+4]);
    const scale=perspectiveScale(z,camera);
    g.ellipse(sx,sy,44*scale,10*scale).fill({color:0x534c40,alpha:mix(.27,.18,tween(y-shadowY,0,108))});
    towerArt(g,p,view);
    boomArt(g,p,view,pose.boom);
    cargoArt(g,p,view,cargo,eye);
    hoistArt(g,p,view,pose);
  },
};
