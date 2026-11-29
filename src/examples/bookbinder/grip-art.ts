import { Graphics, type Container } from 'pixi.js';
import { localPoint, type LocalFrame2D, type Point2 } from '../../core/spatial';
import { mix } from '../../core/time';

const D = 14;
export const atlasGripGeometry = {
  thickness:D,
  depthProjection:[-.53,-.51],
  coverDepths:{near:0,far:D},
  width:[-27,27],
  height:[-67,0],
  wrist:[-57,-35],
  thumb:[-21,-44,D],
  fingers:[[-18,-47,0],[-14.6,-40,0],[-17,-33,0],[-21,-26.7,0]],
} as const;

export function projectAtlas([x,y,z]:readonly [number,number,number]):Point2 {
  const [dx,dy]=atlasGripGeometry.depthProjection;
  return [x+dx*z,y+dy*z];
}

const ink=0x302728, skin=0xc88260, highlight=0xe2a47b, crease=0x845442;

export function addAtlasVolume(atlas:Container, detailed = false, finish = false) {
  const volume=new Graphics();
  const [x0,x1]=atlasGripGeometry.width;
  const [top,base]=atlasGripGeometry.height;
  const p = (x:number,y:number,z:number) => projectAtlas([x,y,z]);
  const polygon = (corners:Point2[],color:number) => volume.poly(corners.flat()).fill(color)
    .stroke({color:0x263e39,width:1.15,join:'round'});
  polygon([p(x0,top,D),p(x1,top,D),p(x1,base,D),p(x0,base,D)],0x385649);
  polygon([p(x0,top,D),p(x0,top,0),p(x0,base,0),p(x0,base,D)],0x3f6052);
  if(finish) {
    // Broad tones inside the existing spine silhouette suggest a rounded binding.
    for(const [far,near,color] of [[12.7,9.6,0x39574b],[9.6,5.2,0x4c6d5e],[5.2,2.5,0x617e6b]]) {
      volume.poly([p(x0,top+1.5,far),p(x0,top+1.5,near),
        p(x0,base-1.5,near),p(x0,base-1.5,far)].flat()).fill(color);
    }
  }
  polygon([p(x0,top,D),p(x1,top,D),p(x1,top,0),p(x0,top,0)],0xb9af82);
  // Paper sits inside the two green board edges.
  polygon([p(x0+1,top+.5,D-2),p(x1-1,top+.5,D-2),
    p(x1-1,top+.5,2),p(x0+1,top+.5,2)],0xdcd0a3);
  if(finish) {
    // Two broad paper groups and interrupted flecks stay inside the block.
    for(const [far,near,color] of [[11.5,9.5,0xcabb8e],[8.6,6,0xe9ddb0],[4.7,2.65,0xf0e2b8]]) {
      volume.poly([p(x0+1.8,top+.5,far),p(x1-1.8,top+.5,far),
        p(x1-1.8,top+.5,near),p(x0+1.8,top+.5,near)].flat()).fill(color);
    }
    for(const [first,last,depth] of [[-23,-3,8.9],[2,23,8.5],[-20,12,5.25],[17,23,5]]) {
      volume.moveTo(...p(first,top+.52,depth)).lineTo(...p(last,top+.52,depth+.12))
        .stroke({color:0xa89a73,width:.53,alpha:.51,cap:'round'});
    }
  } else {
    for(const z of detailed ? [3.6,5.7,7.9,10.3] : [4,7,10]) {
      volume.moveTo(...p(x0+2,top+.52,z)).lineTo(...p(x1-2,top+.52,z))
        .stroke({color: detailed && z === 7.9 ? 0xc0ae84 : 0xac9e79,width:.48,cap:'round'});
    }
  }
  if (detailed) {
    volume.moveTo(...p(x0,top+3,D-1.4)).lineTo(...p(x0,base-3,D-1.4))
      .stroke({color:0x789181,width:.62,alpha:.82,cap:'round'});
  }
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
const thumbInHand=sub(projectAtlas(atlasGripGeometry.thumb),wristAnchor);
const fingersInHand=atlasGripGeometry.fingers.map(contact=>sub(projectAtlas(contact),wristAnchor));

type Quad = readonly [control:Point2, end:Point2];
type Outline = { readonly start:Point2; readonly curves:readonly Quad[] };

const relaxedTips:readonly Point2[]=[[28.6,-7.4],[34.2,-1.4],[31.7,5],[25.6,10.4]];
const reachingTips:readonly Point2[]=[[36.5,-10.7],[42,-3],[39.2,4],[32.9,11.8]];
const relaxedWebs:readonly Point2[]=[[20.5,-3.7],[20.4,2.2],[18.9,8]];
const reachingWebs:readonly Point2[]=[[24.5,-6.45],[24.9,.9],[23.2,7.25]];
const holdingWebs:readonly Point2[]=[[29.3,-8.5],[29.5,-1.45],[28.65,5.7]];
const fingerWidths = [2.75,3,2.72,2.3] as const;

/** A right hand viewed from its dorsal side: four near fingers share the
 * forearm's skin contour. Only the already occluded thumb needs a rear pass. */
export function gripPads(aperture:number,grip:number) {
  const key=(rest:Point2,reach:Point2,hold:Point2)=>morph(morph(rest,reach,aperture),hold,grip);
  const fingers=fingersInHand.map((held,i)=>key(relaxedTips[i],reachingTips[i],held));
  const indexRoot=key([13.4,-8.2],[13,-9.6],[14,-8.7]);
  const palmEdge=key([16.8,10.2],[20.1,11.3],[27.2,12.1]);
  const fingerCurves:Quad[]=[];
  // Webs follow the palm keys separately from the pads. Moving a pad
  // lengthens a finger without dragging the base across the cover.
  const webs=holdingWebs.map((point,i)=>key(relaxedWebs[i],reachingWebs[i],point));
  for (const [i,[x,y]] of fingers.entries()) {
    const width=fingerWidths[i];
    const base=webs[i]??palmEdge;
    fingerCurves.push(
      [[x-7.8,y-width],[x-1.1,y-width]],
      [[x+width+0.8,y-width],[x+width+0.65,y+.05]],
      [[x+width+.45,y+width*.78],[x-.3,y+width*.94]],
      [[x-5.15,y+width*1.05],base],
    );
  }

  const thumb=key([16.8,-3.6],[22.1,-6.2],thumbInHand);
  const [tx,ty]=thumb;
  const thumbRoot=key([8.2,-.2],[11.5,-1.1],[13.6,-2.8]);
  const rearThumb:Outline={
    start:thumbRoot,
    curves:[
      [[tx-10.6+grip*8,ty+3.1+grip*8],[tx-2.15,ty-2.9]],
      [[tx+2.2,ty-4.2],[tx+3.5,ty-1.2]],
      [[tx+4.2,ty+1.8],[tx+.5,ty+3.7]],
      [[tx-4.7,ty+5.1+grip*1.8],[tx-8,ty+4.25+grip*4.8]],
      [[tx-12.7,ty+5.45+grip*4.8],[thumbRoot[0]+1.4,thumbRoot[1]+5.8]],
    ],
  };
  const bridge=[
    {point:palmEdge,depth:0},
    {point:key([13.7,10.25],[15.5,10.5],[23.4,11.05]),depth:D/2},
    {point:key([9.6,7.55],[10.3,7.85],[18.6,8.95]),depth:D},
  ];
  const bridgeControls=[
    {point:plus(bridge[1].point,[2.25,1.4]),depth:D/4},
    {point:plus(bridge[2].point,[2.15,1.4]),depth:3*D/4},
  ];
  return {fingers,indexRoot,fingerCurves,webs,thumb,rearThumb,bridge,bridgeControls};
}

export function drawRearThumb(g:Graphics,hand:LocalFrame2D,pad:Outline) {
  const p=(point:Point2)=>localPoint(point,hand);
  g.moveTo(...p(pad.start));
  for(const [control,end] of pad.curves)g.quadraticCurveTo(...p(control),...p(end));
  g.closePath().fill(skin).stroke({color:ink,width:1.65,join:'round'});
}

export function drawForearm(
  g:Graphics,shoulder:Point2,elbow:Point2,hand:LocalFrame2D,pads:ReturnType<typeof gripPads>,detailed = false,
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
  const forearmTop=plus(hand.origin,across,-4.75);
  const forearmBottom=plus(hand.origin,across,4.75);
  const p=(x:number,y:number)=>localPoint([x,y],hand);
  const {indexRoot,fingerCurves,bridge,bridgeControls}=pads;
  const at=(pt:Point2)=>localPoint(pt,hand);
  g.moveTo(...upper).quadraticCurveTo(...plus(elbowTop,axis,-5),...elbowTop)
    .bezierCurveTo(...plus(elbowTop,axis,7),...plus(forearmTop,axis,-8),...forearmTop)
    .bezierCurveTo(...plus(forearmTop,axis,3.8),...p(6,-5.2),...p(9,-7.1))
    .quadraticCurveTo(...p(11,indexRoot[1]-1.05),...at(indexRoot));
  for(const [control,end] of fingerCurves)g.quadraticCurveTo(...at(control),...at(end));
  for(const [i,control] of bridgeControls.entries())
    g.quadraticCurveTo(...at(control.point),...at(bridge[i+1].point));
  g
    .bezierCurveTo(...p(5,4.2),...plus(forearmBottom,axis,4),...forearmBottom)
    .bezierCurveTo(...plus(forearmBottom,axis,-6),...plus(elbowBottom,axis,7),...elbowBottom)
    .quadraticCurveTo(...plus(elbowBottom,axis,-5),...lower)
    .quadraticCurveTo(...plus(start,shoulderAxis,-4),...upper)
    .closePath().fill(skin).stroke({color:ink,width:2,join:'round',cap:'round'});

  if (detailed) {
    const along = (t:number,v:number) => plus(morph(elbow,hand.origin,t),across,v);
    g.moveTo(...along(.13,4.8)).quadraticCurveTo(...along(.49,2.75),...along(.85,3.25))
      .quadraticCurveTo(...along(.56,4.95),...along(.24,5.8))
      .quadraticCurveTo(...along(.16,5.65),...along(.13,4.8))
      .closePath().fill({color:0xad6c52,alpha:.73});
  }
  g.moveTo(...plus(plus(elbow,axis,6),across,-3.8))
    .quadraticCurveTo(...plus(forearmTop,axis,-9),...p(4,-3.45))
    .quadraticCurveTo(...p(8,-4.35),...p(12,-5))
    .stroke({color:highlight,width:1.4,cap:'round'});
  // Each crease starts inside the web, so ink never divides the whole skin fill.
  for(const [i,[x,y]] of pads.webs.entries()) {
    const length=5.4+i*.6;
    g.moveTo(...p(x-.8,y))
      .quadraticCurveTo(...p(x-length*.55,y-.75),...p(x-length,y-.45));
  }
  g.stroke({color:crease,width:1.05,cap:'round'});
  for(const [i,[x,y]] of pads.fingers.entries()) {
    const dx=i===3?1.4:1.7;
    g.moveTo(...p(x-dx,y-1.3)).quadraticCurveTo(...p(x+1.3,y-1.15),...p(x+1.4,y+.1));
  }
  g.stroke({color:highlight,width:1.08,cap:'round'});
}
