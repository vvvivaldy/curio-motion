import type {Graphics} from 'pixi.js';
import {cross3,dot3,pointInFrame3,sub3,type Frame3} from '../core/frame3';
import type {Point2,Vec3} from '../core/spatial';

export type Project3=(point:Vec3)=>Point2;
type Ink={color:number;width:number;alpha?:number};
type Fill={color:number;alpha?:number};

export function face(g:Graphics,project:Project3,points:readonly Vec3[],fill:number|Fill,ink?:Ink) {
  g.poly(points.flatMap(project)).fill(fill);
  if(ink)g.stroke({...ink,join:'round'});
}

export function path3(g:Graphics,project:Project3,points:readonly Vec3[],ink:Ink) {
  g.moveTo(...project(points[0]));
  for(const point of points.slice(1))g.lineTo(...project(point));
  g.stroke({...ink,cap:'round',join:'round'});
}

const sides=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]] as const;

export function solidBox(g:Graphics,project:Project3,eye:Vec3,frame:Frame3,lo:Vec3,hi:Vec3,
  colors:readonly [front:number,side:number,top:number],ink?:Ink) {
  const [l,b,n]=lo,[r,t,f]=hi;
  const vertices:Vec3[]=[[l,b,n],[r,b,n],[r,t,n],[l,t,n],[l,b,f],[r,b,f],[r,t,f],[l,t,f]];
  const world=vertices.map(point=>pointInFrame3(frame,point));
  for(const [i,indices] of sides.entries()){
    const corners=indices.map(index=>world[index]);
    const [a,b,c]=corners;
    if(dot3(cross3(sub3(b,a),sub3(c,a)),sub3(eye,a))>0){
      face(g,project,corners,colors[Math.floor(i/2)],ink);
    }
  }
}
