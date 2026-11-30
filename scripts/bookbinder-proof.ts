import { Graphics } from 'pixi.js';
import { createPixiStage } from '../src/core/stage';
import { bookbinderTrial, studioPose } from '../src/examples/bookbinder/scene';
import { makeBench } from '../src/examples/bookbinder/workshop';
import { bookbinderSettings } from '../src/examples/bookbinder/settings';
import { drawArtist, type ArtistPose } from '../src/examples/bookbinder/artist';

const query = new URLSearchParams(location.search);
const poses:ArtistPose[] = [
 {view:'front',facing:1,phase:0,walking:false},
 {view:'threeQuarter',facing:1,phase:0,walking:false},
 studioPose(0).artist,
 {view:'back',facing:1,phase:0,walking:false},
 studioPose(249/24).artist,
 studioPose(44/24).artist,
 {view:'threeQuarter',facing:1,phase:0,walking:false,bend:1},
 {view:'threeQuarter',facing:1,phase:0,walking:false,reach:1}
];
const variant=query.get('variant');
const matte=variant==='bench-white'||variant==='bench-black';
const stage = matte ? await createPixiStage(document.body,{
 settings:{...bookbinderSettings,background:variant==='bench-white'?0xffffff:0x000000},
 pose:()=>0,createDrawing:root=>makeBench(root),draw(){}
}) : query.has('poses') ? await createPixiStage(document.body,{
 settings:{width:240,height:272,fps:24,durationInFrames:poses.length,background:0xf7f4ec},
 pose:t=>poses[Math.round(t*24)],
 createDrawing:root=>{const g=new Graphics();root.addChild(g);g.position.set(120,247);return g;},
 draw(g,p){g.clear();drawArtist(g,p);}
}) : await createPixiStage(document.body,bookbinderTrial((query.get('variant')||'normal') as Parameters<typeof bookbinderTrial>[0]));
Object.assign(window,{getFrame:(n:number)=>{
 stage.draw(n);
 return document.querySelector('canvas')!.toDataURL('image/png').split(',')[1];}});
