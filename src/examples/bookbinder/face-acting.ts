import {clipConvex,eyeShape} from '../../core/eye';
import type {Point2} from '../../core/spatial';
import {clamp} from '../../core/time';

export interface BookbinderExpression {
  /** Authored direction in screen space, relative to the eye sockets. */
  readonly gaze:Point2;
  readonly focus:number;
  readonly blink:number;
  readonly smile:number;
}

export const bookbinderEyeSite={height:-184.3,angle:.60} as const;

export function bookbinderEye(expression:BookbinderExpression) {
  const {gaze:[x,y],focus,blink,smile}=expression;
  const open=clamp(.94-.23*focus+.032*smile)*(1-clamp(blink));
  const pupil:Point2=[-2.6*x,.42+1.48*y+(1-open)*.62];
  const shape=eyeShape({center:[0,-.4],radius:[5.95,4.25],openness:open,
    pupil:{center:pupil,radius:[1.72,2.14]}});
  const light:Point2[] = Array.from({length:14},(_,i)=>{
    const a=i*Math.PI/7;
    return [pupil[0]+.54+.47*Math.cos(a),pupil[1]-.68+.49*Math.sin(a)];
  });
  // The drawing bends the same points onto the head after local clipping.
  const glint=shape.pupil.length>2?clipConvex(light,shape.pupil):[];
  return {...shape,glint,open,pupilCentre:pupil};
}
