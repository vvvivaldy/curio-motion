import assert from 'node:assert/strict';
import { drawArtist, type ArtistPose } from '../src/examples/bookbinder/artist';
import { studioCamera } from '../src/examples/bookbinder/floor';
import { route, studioPose } from '../src/examples/bookbinder/scene';

type Point = readonly [number,number];

// Read the actual opaque outline Pixi receives. The dark outsole is the second
// filled path per leg, between the trouser shape and the upper boot.
function bootOutlines(pose:ArtistPose) {
  const fills:Point[][]=[];
  let points:Point[]=[];
  const graphics=new Proxy({} as Parameters<typeof drawArtist>[0],{
    get:(_,operation:string)=>(...args:number[])=>{
      if (operation.endsWith('To')) {
        for (let index=0;index<args.length;index+=2) points.push([args[index],args[index+1]]);
      }
      if (operation==='fill') fills.push(points);
      if (operation==='stroke'||operation==='fill') points=[];
      return graphics;
    },
  });
  drawArtist(graphics,pose);
  return [fills[1],fills[4]] as const;
}

const turn=route.passages.find(p=>p.mode==='turn')!;
const feet=['right','left'] as const;
type Side=typeof feet[number];
const previous=new Map<Side,{heading:number;bodyHeading:number;anchor:readonly number[];outline:Point[]}>();
let lockedPairs=0,bodyTurnsWhilePlanted=0,depthOverrides=0;
const {scale}=studioCamera;
for (let tick=0;tick<=(turn.end-turn.start)*96;tick++){
  const p=studioPose(turn.start+tick/96);
  const {artist,sample}=p;
  const outlines=bootOutlines(artist);
  const rightNear=artist.facing===1;
  const nearFirst=artist.nearLeg.footDepth < artist.farLeg.footDepth;
  assert.ok(outlines.every(outline=>outline.length>0));
  for(const anatomy of feet){
    const near=(anatomy==='right')===rightNear;
    const leg=near?artist.nearLeg:artist.farLeg;
    const foot=sample.feet[anatomy];
    assert.equal(leg.footHeading,foot.heading,'The foot heading must follow its anatomical side');
    if (leg.contact!=='flat') {
      previous.delete(anatomy);
      continue;
    }
    const index=near===nearFirst?0:1;
    const outline=outlines[index].map(([x,y])=>[p.x+x*scale,p.y+y*scale] as const);
    const ground=near?p.nearGroundY:p.farGroundY;
    assert.ok(Math.abs(Math.max(...outline.map(pt=>pt[1]))-ground)<1e-8,
      'The drawn flat sole must sit on its own projected support in camera-depth order');
    const last=previous.get(anatomy);
    if (last && foot.heading===last.heading &&
        foot.position.every((value,i)=>value===last.anchor[i])) {
      assert.equal(outline.length,last.outline.length);
      for(const [i,[x,y]] of outline.entries()){
        const [a,b]=last.outline[i];
        assert.ok(Math.hypot(x-a,y-b)<1e-8,
          'Turning the torso over a planted foot must preserve its full outsole');
      }
      lockedPairs++;
      if(last.bodyHeading!==sample.heading)bodyTurnsWhilePlanted++;
    }
    previous.set(anatomy,{heading:foot.heading,bodyHeading:sample.heading,anchor:foot.position,outline});
  }
  if(nearFirst)depthOverrides++;
}
assert.ok(lockedPairs>0&&bodyTurnsWhilePlanted>0&&depthOverrides>0);
console.log('Bookbinder boots: anatomical direction, stationary outsoles and foot-depth ordering',
  {lockedPairs,bodyTurnsWhilePlanted,depthOverrides});
