import {validateTimeline,type Timeline} from './time';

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
  validateTimeline(timeline);
  const frames=new Set<number>();
  for(const frame of events){
    if(!Number.isSafeInteger(frame)||frame<0||frame>=timeline.durationInFrames)throw new RangeError('Invalid contact');
    for(const n of [frame-1,frame,frame+1])if(n>=0&&n<timeline.durationInFrames)frames.add(n);
  }
  return [...frames].sort((a,b)=>a-b);
}

export type MarkerRole='motion'|'sound'|'camera'|'caption'|'check';
export interface SceneMarker {
  readonly id:string;
  readonly role:MarkerRole;
  readonly at:number|{readonly ref:string;readonly offset?:number};
}

/** Resolve once at authoring time. Nothing fires when a frame is sampled.
 * The serializable events array preserves declaration order at a tie. */
export function resolveMarkers<const T extends readonly SceneMarker[]>(timeline:Timeline,markers:T){
  validateTimeline(timeline);
  const byId=new Map<string,SceneMarker>(),resolved=new Map<string,number>();
  for(const marker of markers){
    const {id,role,at}=marker;
    if(typeof id!=='string'||!id.trim()||byId.has(id))throw new RangeError('Empty or duplicate marker '+id);
    if(!['motion','sound','camera','caption','check'].includes(role))throw new RangeError('Bad role for '+id);
    if(typeof at!=='number'&&(!at||typeof at.ref!=='string'||
      (at.offset!==undefined&&!Number.isSafeInteger(at.offset))))throw new RangeError('Bad reference for '+id);
    byId.set(id,marker);
  }
  // Iterate to support deeply chained cue sheets without growing the call stack.
  for(const id of byId.keys()){
    let key=id;
    const pending=new Set<string>();
    while(!resolved.has(key)){
      if(pending.has(key))throw new RangeError('Marker cycle at '+key);
      const item=byId.get(key);
      if(!item)throw new RangeError('Unknown marker '+key);
      pending.add(key);
      if(typeof item.at==='number')break;
      key=item.at.ref;
    }
    for(const name of [...pending].reverse()){
      const {at}=byId.get(name)!;
      const frame=typeof at==='number'?at:resolved.get(at.ref)!+(at.offset??0);
      if(!Number.isSafeInteger(frame)||frame<0||frame>=timeline.durationInFrames)
        throw new RangeError('Out of range marker '+name);
      resolved.set(name,frame);
    }
  }
  const {fps,durationInFrames}=timeline;
  const events=markers.map(({id,role})=>{
    const frame=resolved.get(id)!;
    return Object.freeze({id,role,frame,time:frame/fps});
  }).sort((a,b)=>a.frame-b.frame);
  const frames=Object.freeze(Object.fromEntries(events.map(({id,frame})=>[id,frame]))) as
    Readonly<Record<T[number]['id'],number>>;
  return Object.freeze({fps,durationInFrames,frames,events:Object.freeze(events)});
}

/** Markers are frames. A span may end one past the final frame. */
export function markerSpan(timeline:Timeline,from:number,to:number=timeline.durationInFrames){
  validateTimeline(timeline);
  if(![from,to].every(Number.isSafeInteger)||from<0||from>=to||to>timeline.durationInFrames)
    throw new RangeError('Expected a nonempty frame interval within the scene');
  return Object.freeze({from,to,durationInFrames:to-from});
}
