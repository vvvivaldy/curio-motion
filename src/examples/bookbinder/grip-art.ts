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
  thumb:[-23.5,-50.5,0],
  finger:[-23.5,-26.7,D],
} as const;

export function projectAtlas([x,y,z]:readonly [number,number,number]):Point2 {
  const [dx,dy]=atlasGripGeometry.depthProjection;
  return [x+dx*z,y+dy*z];
}

const ink=0x302728, skin=0xc88260, behindSkin=0xb77a59, highlight=0xe2a47b, crease=0x845442;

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
  knuckle:[11,-8.4], thumb:[20,-7.4], thumbRoot:[15,-1.6],
  bridge:[[23,2.5],[16.6,8.1],[9.2,7.4]],
} satisfies HandShape;
const open = {
  knuckle:[12,-9.3], thumb:[25,-11.3], thumbRoot:[18.4,-3.6],
  bridge:[[24.6,2.2],[17,8],[10,6.8]],
} satisfies HandShape;
const closed = {
  knuckle:[13,-8.8], thumb:thumbInHand, thumbRoot:[27.4,-4.4],
  bridge:[[28.2,2.8],[23.9,8.6],[17.9,8.7]],
} satisfies HandShape;

type HandShape = {
  knuckle:Point2;
  thumb:Point2;
  thumbRoot:Point2;
  bridge:[Point2,Point2,Point2];
};

// Each row is a finger at the far side of the palm. Keep the same four
// rounded tips and webs during the transition from relaxed to loaded.
function fingerGroup([x,y]:Point2,opening:number,grip:number) {
  const spread=mix(mix(.78,1.1,opening),.92,grip);
  const end=mix(mix(0,2.5,opening),4.2,grip);
  const p=(dx:number,dy:number):Point2=>[x+dx,y+dy*spread];
  const curl=grip*4.7;
  const contour: RearPath = {
    start:p(-12,-9.5),
    curves:[
      [p(-5,-12),p(end-1,-11.3)],
      [p(end+5,-10.9),p(end+5,-7.2)], // index
      [p(end+5,-5.6),p(end+2.1,-5.1)],
      [p(end+8,-5.5),p(end+8.1,-1.1)], // middle
      [p(end+8.4,1.1),p(end+4.4,1.8)],
      [p(end+6.8,2.9),p(end+5.9,5.2)], // ring
      [p(end+5.3,7.9),p(end+1.9,7.5)],
      [p(end+3,9.5+curl),p(end+1.6,11.5+curl)], // little finger
      [p(end-.2,14.9+curl),p(end-5.6,12.5+curl)],
      [p(-10,15.2+curl),p(-11.4,10.3+curl)],
      [p(-14.7,10.8+curl),p(-14,6.4+curl*.55)],
      [p(-16.1,5.8+curl*.55),p(-13.7,3.5)],
      [p(-14.8,-1.3),p(-13.2,-5.8)],
    ],
    end:p(-12,-9.5),
  };
  const folds = [
    {start:p(-8,-3), curve:[p(-4.6,-5.3),p(end+2.1,-5.1)]},
    {start:p(-10,2.1), curve:[p(-4,1),p(end+4.4,1.8)]},
    {start:p(-13.1,6.4+curl*.45), curve:[p(-6.4,4.8+curl*.6),p(end+1.9,7.5)]},
    {start:p(-10.6,10.2+curl*.9), curve:[p(-7.4,8.9+curl*.72),p(end-1.4,9.4+curl*.7)]},
  ] satisfies {start:Point2;curve:Quad}[];
  return {contour,folds};
}

/** These paths and pad positions feed both the frame drawing and its contact evidence. */
export function gripPads(aperture:number,grip:number) {
  const key=(rest:Point2,reach:Point2,hold:Point2)=>morph(morph(rest,reach,aperture),hold,grip);
  const thumb=key(relaxed.thumb,open.thumb,closed.thumb);
  const [tx,ty]=thumb;
  const thumbRoot=key(relaxed.thumbRoot,open.thumbRoot,closed.thumbRoot);
  const knuckle=key(relaxed.knuckle,open.knuckle,closed.knuckle);
  const finger=key([23,1.2],[24.5,2.0],fingersInHand);
  const thumbArc:Quad[]=[
    [[tx-7.3-grip*1.2,ty-2.9+grip*4.1],[tx-2.8-grip*.8,ty-4.1+grip*.2]],
    [[tx+2.7,ty-5.4],[tx+3.4,ty-1.6]],
    [[tx+4,ty+1.6+grip*3],[tx-.3+grip*.9,ty+3.7+grip*2.2]],
    [[thumbRoot[0]+2.9,thumbRoot[1]-1],thumbRoot],
  ];
  const bridge=[0,D/2,D].map((depth,i)=>({
    point:key(relaxed.bridge[i],open.bridge[i],closed.bridge[i]),depth,
  }));
  const bridgeControls=[
    {point:plus(bridge[1].point,[2.5,-.4]),depth:D/4},
    {point:plus(bridge[2].point,[2.1,2.1]),depth:3*D/4},
  ];
  const fingers=fingerGroup(finger,aperture,grip);
  return {thumb,finger,thumbArc,knuckle,bridge,bridgeControls,rear:[fingers.contour],fingerFolds:fingers.folds};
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
  for(const {start,curve:[control,end]} of pads.fingerFolds) {
    g.moveTo(...p(start)).quadraticCurveTo(...p(control),...p(end));
  }
  g.stroke({color:crease,width:1.2,cap:'round'});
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
  const forearmTop=plus(hand.origin,across,-4.75);
  const forearmBottom=plus(hand.origin,across,4.75);
  const p=(x:number,y:number)=>localPoint([x,y],hand);
  const {thumb:[tx,ty],thumbArc,knuckle,bridge,bridgeControls}=pads;
  const at=(pt:Point2)=>localPoint(pt,hand);
  g.moveTo(...upper).quadraticCurveTo(...plus(elbowTop,axis,-5),...elbowTop)
    .bezierCurveTo(...plus(elbowTop,axis,7),...plus(forearmTop,axis,-8),...forearmTop)
    .bezierCurveTo(...plus(forearmTop,axis,3.8),...p(6,-5.2),...p(9,-7.1))
    .quadraticCurveTo(...p(13,knuckle[1]-1.1),...at(knuckle));
  for(const [control,end] of thumbArc)g.quadraticCurveTo(...at(control),...at(end));
  g.quadraticCurveTo(...p(bridge[0].point[0]-1,bridge[0].point[1]-2),...at(bridge[0].point));
  for(const [i,control] of bridgeControls.entries())
    g.quadraticCurveTo(...at(control.point),...at(bridge[i+1].point));
  g
    .bezierCurveTo(...p(5,4.2),...plus(forearmBottom,axis,4),...forearmBottom)
    .bezierCurveTo(...plus(forearmBottom,axis,-6),...plus(elbowBottom,axis,7),...elbowBottom)
    .quadraticCurveTo(...plus(elbowBottom,axis,-5),...lower)
    .quadraticCurveTo(...plus(start,shoulderAxis,-4),...upper)
    .closePath().fill(skin).stroke({color:ink,width:2,join:'round',cap:'round'});

  // Separate tendons and the thumb saddle with broken lines that follow the
  // length of the anatomy. The skin silhouette remains one continuous path.
  g.moveTo(...plus(plus(elbow,axis,6),across,-3.8))
    .quadraticCurveTo(...plus(forearmTop,axis,-9),...p(4,-3.45))
    .quadraticCurveTo(...p(8,-4),...p(12,-5.2))
    .stroke({color:highlight,width:1.4,cap:'round'});
  const thumbBase=thumbArc[thumbArc.length-1][1];
  g.moveTo(...p(thumbBase[0]-.8,thumbBase[1]+.7))
    .quadraticCurveTo(...p(thumbBase[0]-3.4,thumbBase[1]+3.1),...p(thumbBase[0]-8.9,thumbBase[1]+1.8))
    .stroke({color:crease,width:1.1,cap:'round'});
  g.moveTo(...p(tx-.4,ty-2.06)).quadraticCurveTo(...p(tx+1.72,ty-1.46),...p(tx+1.16,ty+.68))
    .stroke({color:highlight,width:1.35,cap:'round'});
  g.moveTo(...p(bridge[1].point[0]-8.3,bridge[1].point[1]-1.8))
    .quadraticCurveTo(...p(bridge[1].point[0]-3.8,bridge[1].point[1]-.6),...at(plus(bridge[1].point,[.2,-1.25])))
    .stroke({color:crease,width:.9,alpha:mix(.52,.78,aperture),cap:'round'});
}
