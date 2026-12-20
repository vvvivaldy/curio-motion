import {validateTimeline,type FrameContext,type Timeline} from './time';
import type {CameraView} from './camera';
import type {Vec3} from './spatial';

export type FrameEdge='left'|'right'|'top'|'bottom'|'near';
export interface FramingOptions {
  /** Inclusive frame window. All distances and margins are in output pixels, except near. */
  readonly from:number;
  readonly through:number;
  readonly margin:number|{left:number;right:number;top:number;bottom:number};
  readonly near?:number;
  readonly subject:string;
}
export interface FramingWarning {
  readonly frame:number;
  readonly framesAhead:number;
  readonly subject:string;
  readonly edge:FrameEdge;
  /** Outside the full image or behind the near plane, not just in the safety margin. */
  readonly clipped:boolean;
  readonly overBy:number;
}

/** Inspect a projected boundary, e.g. the corners of a head including hair and hat.
 * No rounding of angles or pixel coordinates. Caller decides which poses are deliberate crops. */
export function inspectFraming(
  settings:Timeline & {width:number;height:number},
  {from,through,margin,near=0,subject}:FramingOptions,
  sample:(context:FrameContext)=>{view:CameraView;points:readonly Vec3[]},
){
  const {width,height}=settings;
  const {left,right,top,bottom}=typeof margin==='number'?{left:margin,right:margin,top:margin,bottom:margin}:margin;
  validateTimeline(settings);
  if(![from,through,width,height].every(Number.isSafeInteger)||from<0||through<from||through>=settings.durationInFrames||
    ![left,right,top,bottom,near].every(x=>Number.isFinite(x)&&x>=0)||
    left+right>=width||top+bottom>=height||!subject.trim())
    throw new RangeError('Invalid framing window, subject, image or margins');
  const warnings:FramingWarning[]=[];
  for(let frame=from;frame<=through;frame++){
    const {view,points}=sample({frame,time:frame/settings.fps});
    if(!points.length)throw new RangeError('Empty subject boundary at frame '+frame);
    const current=new Map<FrameEdge,FramingWarning>();
    function report(edge:FrameEdge,overBy:number,clipped:boolean){
      if(overBy<0||(overBy===0&&!clipped)||(current.get(edge)?.overBy??-Infinity)>=overBy)return;
      current.set(edge,{frame,framesAhead:frame-from,subject,edge,clipped,overBy});
    }
    for(const point of points){
      const z=view.depth(point);
      if(z<=near){report('near',near-z,true);continue}
      const [x,y]=view.project(point);
      report('left',left-x,x<0);
      report('right',x-width+right,x>width);
      report('top',top-y,y<0);
      report('bottom',y-height+bottom,y>height);
    }
    warnings.push(...current.values());
  }
  return {pass:!warnings.length,first:warnings[0]??null,firstClip:warnings.find(w=>w.clipped)??null,warnings};
}
