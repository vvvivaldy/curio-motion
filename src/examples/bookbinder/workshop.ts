import { Container, Graphics } from 'pixi.js';
import { createIllustratedObject } from '../../core/objects';

import { benchDepth, floorPoint } from './floor';

const ink = 0x41382f;
function beam(g: Graphics, points: number[], color: number) {
  g.poly(points).fill(color);
}
export function workshop(root: Container) {
  const g = new Graphics();
  root.addChild(g);
  g.rect(0, 0, 960, 540).fill(0xefe8d7);
  g.rect(0, 339, 960, 201).fill(0xd7c8ae);
  g.rect(0, 332, 960, 8).fill(0xb6a98d);
  // A high north window and the short shadows cast by its two mullions.
  g.rect(42, 32, 211, 219).fill(0xc4b89c);
  g.rect(48, 38, 199, 207).fill(0xf8f3da);
  g.rect(54, 44, 187, 195).fill(0xcfdbcd);
  for (const x of [113,176]) g.rect(x, 44, 5, 195).fill(0xf4eedb);
  g.rect(54, 134, 187, 6).fill(0xf4eedb);
  g.rect(34, 249, 226, 10).fill(0xb4a081);
  beam(g,[54,264,241,264,361,332,174,332],0xf5eedb);
  for (const x of [115,178]) beam(g,[x,264,x+6,264,x+125,332,x+119,332],0xe9dec9);
  // Closed stock cabinet, unlit and behind the action.
  g.rect(722, 71, 176, 254).fill(0xcbbea7);
  for (const y of [84,137,190,243]) {
    g.roundRect(732,y,156,44,2).fill(0xe1d5bd).stroke({color:0xc1b69c,width:1});
    g.rect(796,y+12,27,11).fill(0xb3a58d);
    g.rect(800,y+15,19,5).fill(0xf1e6cc);
  }
  g.rect(714, 67, 193, 7).fill(0xb7a98d);
  for (const y of [369,455,513]) g.moveTo(0,y).lineTo(960,y).stroke({width:1,color:0xb5a58a,alpha:.6});
  for (const [x,y,z] of [[112,340,455],[830,340,369],[612,455,513],[349,513,540]]) {
    g.moveTo(x,y).lineTo(x-18,z).stroke({width:1,color:0xb3a387});
  }
}

export function makeBench(root:Container) {
  const table = createIllustratedObject(root,{id:'bench',frame:{origin:[480,314],angle:0,scale:1},anchors:{top:[0,0]}});
  const t = table.art;
  const rearFloor = floorPoint(0,benchDepth.back)[1]-314;
  const frontFloor = floorPoint(0,benchDepth.front)[1]-314;
  for (const x of [-75,83]) {
    beam(t,[x,-2,x+9,-2,x+5,rearFloor,x,rearFloor],0x88775e);
  }
  for(const x of [-88,72]) {
    beam(t,[x,12,x+12,12,x+8,frontFloor,x+1,frontFloor],0x775d49);
    t.moveTo(x+3,21).lineTo(x+4,103).stroke({color:0x9a7956,width:2});
  }
  t.rect(-88,29,167,9).fill(0x856849);
  beam(t,[-97,-12,108,-12,108,2,-110,2],0xd3a06b);
  t.roundRect(-110,1,218,12,2).fill(0xa47850).stroke({color:ink,width:1.8});
  t.moveTo(-101,7).bezierCurveTo(-53,3,-31,11,13,7).stroke({width:1,color:0xcba174});
  const book = createIllustratedObject(table.container,{id:'ledger',frame:{origin:[0,-4],angle:0,scale:1},anchors:{base:[0,0]},regions:{title:{x:-21,y:-44,width:42,height:16}}});
  const b = book.art;
  b.roundRect(-27,-67,54,67,2).fill(0x2e534b).stroke({color:0x263e39,width:1.5});
  b.rect(-25,-66,5,64).fill(0x4e7060);
  b.rect(-17,-59,37,52).stroke({color:0xb3b18a,width:1});
  b.moveTo(-13,-48).lineTo(16,-48).stroke({color:0xcbb987,width:1});
  book.addLabel({id:'book-title',text:'ATLAS',region:'title',fontSize:10,minFontSize:6,padding:1,style:{fill:0xf2d9a2,letterSpacing:.3}});
  const ribbon = new Graphics();
  ribbon.poly([10,-66,16,-66,16,-22,13,-26,10,-22]).fill(0xd95b46);
  book.container.addChild(ribbon);
  return { table:table.container, book:book.container, ribbon };
}
