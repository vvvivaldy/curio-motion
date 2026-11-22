import { Graphics, type Container } from 'pixi.js';
import { localPoint, type LocalFrame2D, type Point2 } from '../../core/spatial';
import { mix } from '../../core/time';

const D = 14;
export const atlasGripGeometry = {
  thickness:D,
  depthProjection:[-.8,-.64],
  coverDepths:{near:0,far:D},
  width:[-27,27],
  height:[-67,0],
  wrist:[-45,-76],
  thumb:[-13,-58,0],
  finger:[2,-59,D],
} as const;

export function projectAtlas([x,y,z]:readonly [number,number,number]):Point2 {
  const [dx,dy]=atlasGripGeometry.depthProjection;
  return [x+dx*z,y+dy*z];
}

const ink=0x302728, skin=0xc88260, behindSkin=0xad6d52, highlight=0xe2a47b;

export function addAtlasVolume(atlas:Container) {
  const volume=new Graphics();
  const [x0,x1]=atlasGripGeometry.width;
  const [top,base]=atlasGripGeometry.height;
  const p = (x:number,y:number,z:number) => projectAtlas([x,y,z]);
  const polygon = (corners:Point2[],color:number) => volume.poly(corners.flat()).fill(color)
    .stroke({color:0x263e39,width:1.15,join:'round'});
  polygon([p(x0,top,D),p(x1,top,D),p(x1,base,D),p(x0,base,D)],0x385649);
  polygon([p(x0,top,D),p(x0,top,0),p(x0,base,0),p(x0,base,D)],0x3f6052);
  polygon([p(x0,top,D),p(x1,top,D),p(x1,top,0),p(x0,top,0)],0xb9af82);
  // Paper sits inside the two green board edges.
  polygon([p(x0+1,top+.5,D-2),p(x1-1,top+.5,D-2),
    p(x1-1,top+.5,2),p(x0+1,top+.5,2)],0xdcd0a3);
  for(const z of [4,7,10])volume.moveTo(...p(x0+2,top+.52,z)).lineTo(...p(x1-2,top+.52,z))
    .stroke({color:0xac9e79,width:.48,cap:'round'});
  for(const z of [1,D-1])volume.moveTo(...p(x0,top,z)).lineTo(...p(x1,top,z))
    .stroke({color:0x547366,width:1.25,cap:'round'});
  atlas.addChild(volume);
  return volume;
}

const sub=(a:Point2,b:Point2):Point2=>[a[0]-b[0],a[1]-b[1]];
const plus=(a:Point2,b:Point2,s=1):Point2=>[a[0]+b[0]*s,a[1]+b[1]*s];
const normal=(a:Point2):Point2=>[-a[1],a[0]];
const unit=(a:Point2):Point2=>plus([0,0],a,1/Math.hypot(...a));
const morph=(a:Point2,b:Point2,t:number):Point2=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];

const wristAnchor:Point2=[...atlasGripGeometry.wrist];
export const thumbInHand=sub(projectAtlas(atlasGripGeometry.thumb),wristAnchor);
const fingersInHand=sub(projectAtlas(atlasGripGeometry.finger),wristAnchor);

type Quad = readonly [control:Point2, end:Point2];
type RearPath = { readonly start:Point2; readonly curves:readonly Quad[]; readonly end:Point2 };

function fingerPaths(pad:Point2):RearPath[] {
  return [0,4.2,9.1].map((shift,index)=>{
    const [x,y]=plus(pad,[shift,index*.75]);
    return {
      start:[x-12,y-13],
      curves:[
        [[x-5.5,y-19.6],[x+.1,y-16]],
        [[x+3.2,y-12.8],[x+2.8,y-6.6]],
        [[x+3,y+.6],[x+.3,y+2.6]],
        [[x-4.4,y+3.1],[x-4,y-3.6]],
      ],
      end:[x-11,y-8.8],
    };
  });
}

/** These paths and pad positions feed both the frame drawing and its contact evidence. */
export function gripPads(aperture:number,grip:number) {
  const thumb=morph([15+aperture*8,7+aperture*3],thumbInHand,grip);
  const finger=morph([19+aperture*12,9.5],fingersInHand,grip);
  const [tx,ty]=thumb;
  const dorsal=mix(16,29,aperture);
  const thumbArc:Quad[]=[
    [[dorsal+1,1.2],[tx-3.2,mix(2,4.2,grip)]],
    [[tx-2.5,mix(4.2,7.8,grip)],[tx+3,ty-2.3]],
    [[tx+3.2,ty+3.65],[tx-.8,ty+3.3]],
    [[tx-4.45,ty+2.5],[tx-5.1,ty-1.9]],
  ];
  const bridge=[
    {point:[11,-8.1] as Point2,depth:0},
    {point:[dorsal-4,-10.1] as Point2,depth:7},
    {point:[dorsal+1,-9.7] as Point2,depth:D},
  ];
  return {thumb,finger,thumbArc,rear:fingerPaths(finger),dorsal,bridge};
}

/** Distal fingers are drawn below all book faces. Only the exposed arch above
 * the far rim can be seen, as the folded ends descend on the opposite side. */
export function drawBackFingers(g:Graphics,hand:LocalFrame2D,pads:ReturnType<typeof gripPads>) {
  const p=(point:Point2)=>localPoint(point,hand);
  for (const outline of pads.rear) {
    g.moveTo(...p(outline.start));
    for(const [control,end] of outline.curves)g.quadraticCurveTo(...p(control),...p(end));
    g.lineTo(...p(outline.end)).closePath().fill(behindSkin).stroke({color:ink,width:1.35,join:'round'});
  }
}

export function drawForearm(
  g:Graphics,shoulder:Point2,elbow:Point2,hand:LocalFrame2D,aperture:number,pads:ReturnType<typeof gripPads>,
) {
  const axis=unit(sub(hand.origin,elbow));
  const across=normal(axis);
  const shoulderAxis=unit(sub(elbow,shoulder));
  const start=plus(elbow,shoulderAxis,-11);
  const cuffAcross=normal(shoulderAxis);
  const upper=plus(start,cuffAcross,-7.4);
  const lower=plus(start,cuffAcross,7.4);
  const elbowTop=plus(elbow,across,-8);
  const elbowBottom=plus(elbow,across,8);
  const forearmTop=plus(hand.origin,across,-5.8);
  const forearmBottom=plus(hand.origin,across,5.8);
  const p=(x:number,y:number)=>localPoint([x,y],hand);
  const {dorsal,thumb:[tx,ty],thumbArc,bridge}=pads;
  const at=(pt:Point2)=>localPoint(pt,hand);
  g.moveTo(...upper).quadraticCurveTo(...plus(elbowTop,axis,-5),...elbowTop)
    .bezierCurveTo(...plus(elbowTop,axis,7),...plus(forearmTop,axis,-8),...forearmTop)
    .bezierCurveTo(...plus(forearmTop,axis,4),...p(6,-7.2),...at(bridge[0].point))
    .quadraticCurveTo(...p(dorsal-8,-11.6),...at(bridge[1].point))
    .quadraticCurveTo(...p(dorsal-2,-12.2),...at(bridge[2].point))
    .quadraticCurveTo(...p(dorsal+5,-10.4),...p(dorsal+6,-6.3))
    .quadraticCurveTo(...p(dorsal+7,-3),...p(dorsal+3,-1.0));
  for(const [control,end] of thumbArc)g.quadraticCurveTo(...at(control),...at(end));
  g.quadraticCurveTo(...p(14.2,6.1),...p(10.7,5.6))
    .bezierCurveTo(...p(5,5.3),...plus(forearmBottom,axis,4),...forearmBottom)
    .bezierCurveTo(...plus(forearmBottom,axis,-6),...plus(elbowBottom,axis,7),...elbowBottom)
    .quadraticCurveTo(...plus(elbowBottom,axis,-5),...lower)
    .quadraticCurveTo(...plus(start,shoulderAxis,-4),...upper)
    .closePath().fill(skin).stroke({color:ink,width:2,join:'round',cap:'round'});

  // Tendons continue across the wrist. No crosswise line at the seam.
  g.moveTo(...plus(plus(elbow,axis,5),across,-4))
    .quadraticCurveTo(...plus(forearmTop,axis,-9),...p(6,-4.8))
    .quadraticCurveTo(...p(15.2,-7),...p(dorsal-4,-7.8))
    .stroke({color:highlight,width:1.6,cap:'round'});
  g.moveTo(...p(dorsal-7,-8.7)).quadraticCurveTo(...p(dorsal-5,-7.6),...p(dorsal-6,-5.9))
    .moveTo(...p(dorsal-1.5,-8.9)).quadraticCurveTo(...p(dorsal+.5,-7.6),...p(dorsal-.4,-5.7))
    .stroke({color:behindSkin,width:.9,alpha:.9*aperture,cap:'round'});
  g.moveTo(...p(tx-.8,ty+1.5)).quadraticCurveTo(...p(tx+1.5,ty+.9),...p(tx+.8,ty-1.3))
    .stroke({color:highlight,width:1.45,cap:'round'});
}
