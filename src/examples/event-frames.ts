import {validateTimeline,type Timeline} from '../core/time';

/** Name a few points on the existing timeline. No stateful event dispatch.
 * Values are local, zero-based frames. Declaration order is chronological. */
export function eventFrames<const T extends Record<string,number>>(timeline:Timeline,markers:T):Readonly<T>{
  validateTimeline(timeline);
  let previous=-1;
  for(const [name,frame] of Object.entries(markers)){
    if(!name||!Number.isSafeInteger(frame)||frame<0||frame>=timeline.durationInFrames||frame<previous)
      throw new RangeError('Unexpected frame for '+name+': '+frame);
    previous=frame;
  }
  return Object.freeze({...markers});
}

export function contactFrames(timeline:Timeline, ...events:number[]){
  const frames=new Set<number>();
  for(const frame of events){
    if(!Number.isSafeInteger(frame)||frame<0||frame>=timeline.durationInFrames)throw new RangeError('Invalid contact');
    for(const n of [frame-1,frame,frame+1])if(n>=0&&n<timeline.durationInFrames)frames.add(n);
  }
  return [...frames].sort((a,b)=>a-b);
}
