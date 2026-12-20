import {validateTimeline,type Timeline} from './time';
import type {Point2} from './spatial';
import {rectCorners,type Rect2} from './relations';

/** Clockwise, starting at the local top left, after projection to the composition. */
export type ScreenQuad=readonly [Point2,Point2,Point2,Point2];
export interface LabelProjection {
  readonly corners:ScreenQuad;
  readonly avoid?:readonly Rect2[];
}
export interface ReadingWindow {
  readonly from:number;
  readonly to:number;
  readonly targetWidth:number;
  readonly minHeight:number;
  readonly maxAngleDeg:number;
  readonly maxSpeed:number;
  readonly minFrames:number;
  readonly margin?:number;
}

function overlaps(quad:ScreenQuad,region:Rect2) {
  const box=rectCorners(region);
  // Separating axes for an oriented convex label and a screen-aligned subtitle.
  const edges:Point2[]=[[1,0],[0,1]];
  quad.forEach(([x,y],i)=>{
    const next=quad[(i+1)%4];
    if(next[0]!==x||next[1]!==y)edges.push([y-next[1],next[0]-x]);
  });
  return !edges.some(([a,b])=>{
    const project=([x,y]:Point2)=>x*a+y*b;
    const p=quad.map(project),q=box.map(project);
    return Math.max(...p)<=Math.min(...q)||Math.max(...q)<=Math.min(...p);
  });
}

/** The caller measures the actual text, not its unscaled font size or backing card.
 * Pass null for invisible frames. Distances use target pixels, speed uses pixels/second. */
export function inspectReadability(scene:Timeline & {width:number;height:number},window:ReadingWindow,
    sample:(frame:number)=>LabelProjection|null) {
  validateTimeline(scene);
  const {from,to,targetWidth,minHeight,maxAngleDeg,maxSpeed,minFrames,margin=0}=window;
  if(![from,to,minFrames].every(Number.isSafeInteger)||from<0||from>=to||to>scene.durationInFrames||minFrames<1||
    ![scene.width,scene.height,targetWidth,minHeight,maxAngleDeg,maxSpeed,margin].every(Number.isFinite)||
    Math.min(scene.width,scene.height,targetWidth,minHeight)<=0||Math.min(maxAngleDeg,maxSpeed,margin)<0||maxAngleDeg>180)
    throw new RangeError('Invalid reading window or thresholds');
  const scale=targetWidth/scene.width;
  if(!Number.isFinite(scale)||!Number.isFinite(scene.height*scale)||scale<=0)throw new RangeError('Invalid projection scale');
  let prior:Point2[]|undefined,start=from,passing=0;
  let longest={from,to:from,frames:0,seconds:0};
  const frames=[];
  for(let n=from;n<to;n++){
    const frame=sample(n);
    if(!frame){
      prior=undefined;start=n+1;
      frames.push({frame:n,visible:false as const,pass:false,reasons:['hidden']});
      continue;
    }
    const {corners,avoid=[]}=frame;
    if(corners.length!==4 || corners.some(p=>p.length!==2 || !p.every(Number.isFinite)))
      throw new RangeError('Expected four finite projected corners at frame '+n);
    // Folding across the near plane, mirroring or collapsing a projected
    // label invalidates both its size and the separating-axis test.
    const convex=corners.every(([x,y],i)=>{
      const [a,b]=corners[(i+1)%4],[c,d]=corners[(i+2)%4];
      const turn=(a-x)*(d-y)-(b-y)*(c-x);
      return Number.isFinite(turn)&&turn>0;
    });
    const [tl,tr,br,bl]=corners;
    const dx=tr[0]-tl[0],dy=tr[1]-tl[1],width=Math.hypot(dx,dy);
    const signedHeight=([x,y]:Point2)=>width ? (dx*(y-tl[1])-dy*(x-tl[0]))/width : 0;
    const heightPx=scale*Math.max(0,Math.min(signedHeight(bl),signedHeight(br)));
    const widthPx=scale*Math.min(width,Math.hypot(br[0]-bl[0],br[1]-bl[1]));
    const angleDeg=Math.atan2(dy,dx)*180/Math.PI;
    const screen=corners.map(([x,y]):Point2=>[x*scale,y*scale]);
    const speedPxPerSec=prior ? Math.max(...screen.map(([x,y],i)=>Math.hypot(x-prior![i][0],y-prior![i][1])))*scene.fps : null;
    prior=screen;
    const outside=screen.some(([x,y])=>x<margin||y<margin||x>targetWidth-margin||y>scene.height*scale-margin);
    const overlap=convex&&avoid.some(rect=>overlaps(corners,rect));
    const reasons=[];
    if(!convex)reasons.push('projection');
    if(heightPx<minHeight||widthPx<=0)reasons.push('size');
    if(Math.abs(angleDeg)>maxAngleDeg)reasons.push('tilt');
    if(speedPxPerSec!==null&&speedPxPerSec>maxSpeed)reasons.push('speed');
    if(outside)reasons.push('edge');
    if(overlap)reasons.push('overlap');
    const pass=reasons.length===0;
    frames.push({frame:n,visible:true as const,widthPx,heightPx,angleDeg,speedPxPerSec,outside,overlap,pass,reasons});
    if(!pass){start=n+1;continue}
    passing++;
    const length=n+1-start;
    if(length>longest.frames)longest={from:start,to:n+1,frames:length,seconds:length/scene.fps};
  }
  return {window,frames,passing,fraction:passing/(to-from),longest,pass:longest.frames>=minFrames};
}
