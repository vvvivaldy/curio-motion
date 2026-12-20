import score from './audio.json';

const [first,second] = score.tracks[0].cues.map(c=>c.frame);
const half = Math.PI/2;
// Start and finish at rest. Each quarter cycle joins its neighbors with zero
// velocity. The gentler swell does not reach the height of the first one.
export function tidePose(t:number) {
  const frame=t*24;
  const phase=Math.max(0,Math.min(4,(frame-first)/((second-first)/2)+1));
  const crest=Math.sin(phase*half)**2;
  const level=(phase<2?52:38)*crest;
  const tilt=.132*Math.sin(phase*Math.PI)*Math.sin(half*phase/2);
  const dt=frame-(frame>=second?second:first);
  const flash=dt<0 || dt>=13 ? 0 : Math.exp(-dt*.29)*(1-dt/13);
  return {phase,flash,tilt,level,surface:350-level};
}
export type Tide = ReturnType<typeof tidePose>;

// The front edge is sampled relative to the mooring. At x=480, the water
// and the float share the exact same height on every frame.
export function waterline(x:number,{phase,tilt,surface}:Tide) {
  const u=x-480;
  const angle=phase*Math.PI;
  return surface + 13*(Math.sin(angle-u/66)-Math.sin(angle)) + 8*Math.sin(u/29-angle*2)*Math.sin(u/84) +
    (350-surface)*.44*(1-Math.cos(u/93)) + tilt*Math.sin(u/80)*43;
}
