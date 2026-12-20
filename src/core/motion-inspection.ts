import {inverseTransformPoint, type Frame2D, type LocalFrame2D} from './spatial';
import {rectCorners, type GeometryCheck, type Rect2} from './relations';
import {surfaceBoxIntrusions, type AxisAlignedBox3} from './surface-clearance';
import {visibleTriangleFragments, type PaperTriangle3} from './paper-visibility';
import type {AffineView} from './frame3';

export interface TrackedObject {
  readonly id:string;
  readonly visible:boolean;
  /** Unclipped, projected screen extent. Keep the last position even while hidden. */
  readonly bounds:Rect2;
  readonly transform:LocalFrame2D;
  readonly hiddenReason?:'occluded'|'authored'|'fade';
  /** An actual vertical edge to watch for a one-frame reversal, in screen pixels. */
  readonly edgeX?:number;
}
export interface MotionFrame {
  readonly frame:number;
  readonly objects:readonly TrackedObject[];
  /** Optional world-to-screen pan and uniform zoom. Other camera changes need an authored cut or local coordinates. */
  readonly camera?:Frame2D;
  readonly constraints?:readonly GeometryCheck[];
}
export interface MotionRules {
  readonly width:number; readonly height:number;
  readonly cuts?:readonly number[];
  readonly maxTravel:number; readonly maxSizeRatio:number;
  readonly minEdgeJump?:number; readonly returnTolerance?:number;
}
export interface MotionFinding {
  readonly frame:number; readonly id:string;
  readonly severity:'suspect'|'violation';
  readonly reason:'disappearance'|'position'|'size'|'edge-reversal'|'constraint';
  readonly message:string;
}

/** Only an actual depth test can establish full coverage of an opaque triangle. */
export function coveredSurface(target:PaperTriangle3,others:readonly PaperTriangle3[],view:AffineView){
  return visibleTriangleFragments(target,[],view).length>0 && visibleTriangleFragments(target,others,view).length===0;
}
export function checkSolid(relation:string,surfaces:readonly PaperTriangle3[],solid:AxisAlignedBox3,tolerance=1e-6):GeometryCheck{
  if(!relation.trim())throw new RangeError('Provide a relation ID');
  const collisions=surfaceBoxIntrusions(surfaces,solid,tolerance);
  return {relation,status:collisions.length?'fail':'pass',message:collisions.length
    ? 'Intruding surfaces: '+collisions.map(c=>c.owner+'/'+c.id).join(', ') : 'No surface inside the solid'};
}

const identity:Frame2D={origin:[0,0],scale:1};
function localObservation(item:TrackedObject,camera:Frame2D,rules:MotionRules) {
  const {bounds:b,transform:t}=item;
  rectCorners(b);
  if(!item.id.trim()||typeof item.visible!=='boolean'||!Number.isFinite(t.angle)||!Number.isFinite(t.scale)||
    t.scale<=0||item.edgeX!==undefined&&!Number.isFinite(item.edgeX)||item.visible&&item.hiddenReason)
    throw new RangeError('Invalid tracked object '+item.id);
  const center=inverseTransformPoint(t.origin,camera);
  const edge=item.edgeX===undefined ? undefined : (item.edgeX-camera.origin[0])/camera.scale;
  const inside=b.x<rules.width && b.y<rules.height && b.x+b.width>0 && b.y+b.height>0;
  const dimensions=[b.width/camera.scale,b.height/camera.scale,t.scale/camera.scale];
  if(!dimensions.every(v=>Number.isFinite(v)&&v>0)||edge!==undefined&&!Number.isFinite(edge))
    throw new RangeError('Unrepresentable extent');
  return {item,center,dimensions,inside,edge};
}
type History=Map<string,ReturnType<typeof localObservation>>;
export function inspectMotion(samples:readonly MotionFrame[],rules:MotionRules) {
  const {width,height,maxTravel,maxSizeRatio,cuts=[],minEdgeJump=2,returnTolerance=.5}=rules;
  if(![width,height,maxTravel,maxSizeRatio,minEdgeJump,returnTolerance].every(Number.isFinite) ||
    Math.min(width,height,minEdgeJump)<=0 || maxTravel<0 || maxSizeRatio<1 || returnTolerance<0 ||
    cuts.some(n=>!Number.isSafeInteger(n)||n<=0))throw new RangeError('Invalid motion thresholds');
  const starts=new Set(cuts),findings:MotionFinding[]=[];
  let older:History=new Map(),previous:History=new Map(),last=-1;
  for(const {frame,camera=identity,objects,constraints=[]} of samples){
    if(!Number.isSafeInteger(frame)||frame<=last)throw new RangeError('Use strictly increasing nonnegative frame numbers');
    if(starts.has(frame)||frame!==last+1){older=new Map();previous=new Map()}
    const current:History=new Map();
    for(const item of objects){
      if(current.has(item.id))throw new RangeError('Duplicate tracked ID '+item.id);
      current.set(item.id,localObservation(item,camera,rules));
    }
    for(const [id,a] of previous){
      if(!a.item.visible||!a.inside)continue;
      const b=current.get(id);
      if(!b?.item.visible){
        if(!b || b.inside && !b.item.hiddenReason)
          findings.push({id,frame,severity:'suspect',reason:'disappearance',message:'Visible in the preceding frame without a declared exit'});
        continue;
      }
      if(!b.inside)continue;
      const travel=Math.hypot(b.center[0]-a.center[0],b.center[1]-a.center[1]);
      const ratio=Math.max(...a.dimensions.map((x,i)=>Math.max(x/b.dimensions[i],b.dimensions[i]/x)));
      if(travel>maxTravel)findings.push({id,frame,severity:'suspect',reason:'position',message:travel.toFixed(3)+' units in one frame'});
      if(ratio>maxSizeRatio)findings.push({id,frame,severity:'suspect',reason:'size',message:'Size ratio '+ratio.toFixed(3)});
      const p=older.get(id);
      if(p?.item.visible && p.inside && p.edge!==undefined && a.edge!==undefined && b.edge!==undefined &&
         Math.abs(p.edge-b.edge)<=returnTolerance && Math.min(Math.abs(a.edge-b.edge),Math.abs(a.edge-p.edge))>=minEdgeJump &&
         (a.edge-p.edge)*(b.edge-a.edge)<0) {
        findings.push({id,frame:frame-1,severity:'suspect',reason:'edge-reversal',message:'Edge moved and returned on adjacent frames'});
      }
    }
    for(const check of constraints)if(check.status!=='pass')findings.push({id:check.relation,frame,
      reason:'constraint',severity:check.status==='fail'?'violation':'suspect',message:check.message});
    older=previous;previous=current;last=frame;
  }
  return {samples,findings};
}
