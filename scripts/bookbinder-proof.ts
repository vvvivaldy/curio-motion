import { Graphics } from 'pixi.js';
import { createPixiStage } from '../src/core/stage';
import { bookbinderTrial } from '../src/examples/bookbinder/scene';
import { drawArtist, type ArtistPose } from '../src/examples/bookbinder/artist';

const query = new URLSearchParams(location.search);
const poses:ArtistPose[] = [
 {view:'front',facing:1,phase:0,walking:false},
 {view:'threeQuarter',facing:1,phase:0,walking:false},
 {view:'profile',facing:1,phase:0,walking:false},
 {view:'back',facing:1,phase:0,walking:false},
 {view:'profile',facing:-1,phase:0,walking:true},
 {view:'profile',facing:1,phase:.25,walking:true},
 {view:'threeQuarter',facing:1,phase:0,walking:false,load:1,reach:.35},
 {view:'threeQuarter',facing:1,phase:0,walking:false,reach:1}
];
const stage = query.has('poses') ? await createPixiStage(document.body,{
 settings:{width:240,height:272,fps:24,durationInFrames:poses.length,background:0xf7f4ec},
 pose:t=>poses[Math.round(t*24)],
 createDrawing:root=>{const g=new Graphics();root.addChild(g);g.position.set(120,247);return g;},
 draw(g,p){g.clear();drawArtist(g,p);}
}) : await createPixiStage(document.body,bookbinderTrial((query.get('variant')||'normal') as Parameters<typeof bookbinderTrial>[0]));
Object.assign(window,{getFrame:(n:number)=>{
 stage.draw(n);
 return document.querySelector('canvas')!.toDataURL('image/png').split(',')[1];}});
