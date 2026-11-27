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
  wrist:[-53,-31],
  thumb:[-21,-41,0],
  finger:[-24,-20,D],
} as const;

export function projectAtlas([x,y,z]:readonly [number,number,number]):Point2 {
  const [dx,dy]=atlasGripGeometry.depthProjection;
  return [x+dx*z,y+dy*z];
}

const ink=0x302728, skin=0xc88260, behindSkin=0xb67554, highlight=0xe2a47b;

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

// Matching keys keep the palm and wrist continuous as the thumb opens and settles.
const relaxed = {
  knuckle:[15,-6.4], thumb:[20.5,-3.4], thumbRoot:[17.2,1.2],
  bridge:[[19.5,3.5],[16,6.2],[10.5,6.7]],
} satisfies HandShape;
const open = {
  knuckle:[16,-10], thumb:[27,-9.4], thumbRoot:[23,-1.4],
  bridge:[[24.5,4.5],[18,9.8],[10,7.3]],
} satisfies HandShape;
const closed = {
  knuckle:[17,-8.3], thumb:thumbInHand, thumbRoot:[23,-3],
  bridge:[[24.1,3.9],[17.3,8.6],[11.6,7.3]],
} satisfies HandShape;

type HandShape = {
  knuckle:Point2;
  thumb:Point2;
  thumbRoot:Point2;
  bridge:[Point2,Point2,Point2];
};

function foldedFingers([x,y]:Point2,spread:number):RearPath {
  // Knuckles share an outline. Small changes of curvature mark the individual fingers.
  const p=(dx:number,dy:number):Point2=>[x+dx,y+dy*spread];
  return {
    start:p(-5.5,-7.7),
    curves:[
      [p(.2,-9.2),p(4.1,-7)],
      [p(6.6,-5.7),p(5.7,-3.1)],
      [p(7.8,-1.5),p(6.7,1.6)],
      [p(7.7,4.1),p(5.5,6.3)],
      [p(5,11.1),p(2.1,12.4)],
      [p(-3.2,14.1),p(-7,10.2)],
      [p(-10.7,7.6),p(-10.7,3)],
      [p(-10.8,-2),p(-8,-5.3)],
    ],
    end:p(-7,-6.6),
  };
}

/** These paths and pad positions feed both the frame drawing and its contact evidence. */
export function gripPads(aperture:number,grip:number) {
  const key=(rest:Point2,reach:Point2,hold:Point2)=>morph(morph(rest,reach,aperture),hold,grip);
  const thumb=key(relaxed.thumb,open.thumb,closed.thumb);
  const [tx,ty]=thumb;
  const thumbRoot=key(relaxed.thumbRoot,open.thumbRoot,closed.thumbRoot);
  const knuckle=key(relaxed.knuckle,open.knuckle,closed.knuckle);
  const finger=key([14,-.25],[18.7,3],fingersInHand);
  const thumbArc:Quad[]=[
    [[tx-5.9,ty-4.4],[tx-1.9,ty-4.4]],
    [[tx+3.5,ty-4.1],[tx+3.25,ty+.6]],
    [[tx+2.9,ty+3.8],[tx-.8,ty+3.9]],
    [[thumbRoot[0]+3.9,thumbRoot[1]-2],thumbRoot],
  ];
  const bridge=[0,D/2,D].map((depth,i)=>({
    point:key(relaxed.bridge[i],open.bridge[i],closed.bridge[i]),depth,
  }));
  const bridgeControls=[
    {point:plus(bridge[1].point,[3.1,-.1]),depth:D/4},
    {point:plus(bridge[2].point,[2.1,2.1]),depth:3*D/4},
  ];
  return {thumb,finger,thumbArc,knuckle,bridge,bridgeControls,rear:[foldedFingers(finger,mix(.33,mix(.82,.94,grip),aperture))]};
}

/** Distal fingers curl around the spine and descend onto the far cover.
 * The opaque atlas covers their projected tips. */
export function drawBackFingers(g:Graphics,hand:LocalFrame2D,pads:ReturnType<typeof gripPads>) {
  const p=(point:Point2)=>localPoint(point,hand);
  for (const outline of pads.rear) {
    g.moveTo(...p(outline.start));
    for(const [control,end] of outline.curves)g.quadraticCurveTo(...p(control),...p(end));
    g.lineTo(...p(outline.end)).closePath().fill(behindSkin).stroke({color:ink,width:1.2,join:'round'});
  }
  const [x,y]=pads.finger;
  g.moveTo(...p([x-4.6,y+3])).quadraticCurveTo(...p([x-2,y+5]),...p([x+2.7,y+4.7]))
    .moveTo(...p([x-3.6,y+6.1])).quadraticCurveTo(...p([x-1.5,y+8.5]),...p([x+1.7,y+8.2]))
    .stroke({color:ink,width:.68,alpha:.57,cap:'round'});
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
  const {thumb:[tx,ty],thumbArc,knuckle,bridge,bridgeControls}=pads;
  const at=(pt:Point2)=>localPoint(pt,hand);
  g.moveTo(...upper).quadraticCurveTo(...plus(elbowTop,axis,-5),...elbowTop)
    .bezierCurveTo(...plus(elbowTop,axis,7),...plus(forearmTop,axis,-8),...forearmTop)
    .bezierCurveTo(...plus(forearmTop,axis,3.8),...p(6,-6.6),...p(9,-6.8))
    .quadraticCurveTo(...p(13,knuckle[1]-1.1),...at(knuckle));
  for(const [control,end] of thumbArc)g.quadraticCurveTo(...at(control),...at(end));
  g.quadraticCurveTo(...p(bridge[0].point[0]-1,bridge[0].point[1]-2),...at(bridge[0].point));
  for(const [i,control] of bridgeControls.entries())
    g.quadraticCurveTo(...at(control.point),...at(bridge[i+1].point));
  g
    .bezierCurveTo(...p(5,5.3),...plus(forearmBottom,axis,4),...forearmBottom)
    .bezierCurveTo(...plus(forearmBottom,axis,-6),...plus(elbowBottom,axis,7),...elbowBottom)
    .quadraticCurveTo(...plus(elbowBottom,axis,-5),...lower)
    .quadraticCurveTo(...plus(start,shoulderAxis,-4),...upper)
    .closePath().fill(skin).stroke({color:ink,width:2,join:'round',cap:'round'});

  // Long dorsal plane without an ink crease across the wrist.
  g.moveTo(...plus(plus(elbow,axis,5),across,-4))
    .quadraticCurveTo(...plus(forearmTop,axis,-9),...p(5,-3.9))
    .quadraticCurveTo(...p(11,knuckle[1]+2),...p(16,knuckle[1]+2.3))
    .stroke({color:highlight,width:1.5,cap:'round'});
  g.moveTo(...p(tx-.7,ty-1.9)).quadraticCurveTo(...p(tx+1.3,ty-.9),...p(tx+1,ty+1.3))
    .stroke({color:highlight,width:1.25,cap:'round'});
  const [px,py]=bridge[0].point;
  g.moveTo(...p(px-8,py-.5)).quadraticCurveTo(...p(px-2,py-2.4),...p(px+.2,py-.2))
    .stroke({color:behindSkin,width:1.15,alpha:mix(.45,1,aperture),cap:'round'});
}
