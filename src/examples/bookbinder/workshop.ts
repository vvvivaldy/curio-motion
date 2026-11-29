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

export function makeBench(root:Container, detailed = false) {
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
  if (detailed) {
    // Longer, low-contrast lines read as grain against the amber wood plane.
    t.moveTo(-89,-7).bezierCurveTo(-51,-9,5,-5,45,-7).bezierCurveTo(67,-8,83,-10,101,-7)
      .moveTo(-98,-2).bezierCurveTo(-60,-6,-33,0,7,-1).bezierCurveTo(35,-1,63,-5,104,-2)
      .stroke({color:0xb88859,width:.78,alpha:.78,cap:'round'});
    t.moveTo(-94,9).bezierCurveTo(-55,12,-44,6,-5,9).bezierCurveTo(34,12,75,6,101,9)
      .moveTo(23,6).bezierCurveTo(43,2,66,3,91,6)
      .stroke({color:0x734f38,width:.71,alpha:.59,cap:'round'});
    t.moveTo(36,-5).bezierCurveTo(41,-8,47,-7,52,-5).bezierCurveTo(47,-3,40,-4,36,-5)
      .stroke({color:0xb18156,width:.66,alpha:.78});
    for (const x of [-84,76]) {
      t.roundRect(x,19,4.1,7.5,1.1).fill(0x654c3b);
      t.moveTo(x+1,25.5).lineTo(x+3,25.5).stroke({color:0xb98b5d,width:.62,cap:'round'});
    }
  }
  return {table:table.container,...makeAtlasCover(table.container,detailed)};
}

export function makeAtlasCover(root:Container,detailed = false,finish = false) {
  const book = createIllustratedObject(root,{id:'ledger',frame:{origin:[0,-4],angle:0,scale:1},anchors:{base:[0,0]},regions:{title:{x:-21,y:-44,width:42,height:16}}});
  const b = book.art;
  b.roundRect(-27,-67,54,67,2).fill(0x2e534b).stroke({color:0x263e39,width:1.5});
  b.rect(-25,-66,5,64).fill(0x4e7060);
  b.rect(-17,-59,37,52).stroke({color:0xb3b18a,width:1});
  b.moveTo(-13,-48).lineTo(16,-48).stroke({color:0xcbb987,width:1});
  if (detailed) {
    b.rect(-23.8,-64.5,2,61.6).fill(0x587467);
    b.moveTo(-20.1,-64).lineTo(-20.1,-3).stroke({color:0x193d36,width:.9,cap:'round'});
    for (const y of [-60,-48,-36,-24,-12]) {
      b.moveTo(-26, y).quadraticCurveTo(-23.4,y-.85,-21.5,y-.4)
        .stroke({color:0x839177,width:.65,alpha:.88,cap:'round'});
    }
    b.moveTo(-13,-55).lineTo(12,-55).moveTo(-13,-10.5).lineTo(14,-10.5)
      .stroke({color:0xa69d72,width:.58,alpha:.75,cap:'round'});
    // Small stamped compass rose sits inside the frame, clear of the title.
    b.circle(1.5,-20,5.2).stroke({color:0xb8a577,width:.63,alpha:.86});
    b.poly([1.5,-26,3,-21.3,7.4,-20,3,-18.6,1.5,-14.1,-.05,-18.6,-4.4,-20,-.05,-21.3])
      .fill(0xc1ad7c);
    b.circle(1.5,-20,1.05).fill(0x3b6458);
  }
  if(finish) {
    // The cover has a pressed border and rubbed edges, inset from the silhouette and the lettering.
    b.roundRect(-18.5,-60.5,40,55,1.5).stroke({color:0x193e38,width:1.12,alpha:.83});
    b.moveTo(19.7,-57).quadraticCurveTo(20.5,-52.6,20.5,-46)
      .moveTo(20.5,-26).quadraticCurveTo(20.5,-19,19.8,-13)
      .stroke({color:0x85937a,width:.82,alpha:.72,cap:'round'});
    b.moveTo(-15.1,-8.4).quadraticCurveTo(-7.2,-7.4,-.1,-7.4)
      .moveTo(8.5,-7.4).quadraticCurveTo(13.8,-7.5,17.3,-8.9)
      .stroke({color:0x98a085,width:.72,alpha:.43,cap:'round'});
  }
  const title = book.addLabel({id:'book-title',text:'ATLAS',region:'title',fontSize:10,minFontSize:6,padding:1,style:{fill:0xf2d9a2,letterSpacing:.3}});
  if (detailed) title.resolution = 3;
  const ribbon = new Graphics();
  ribbon.poly([10,-66,16,-66,16,-22,13,-26,10,-22]).fill(0xd95b46);
  book.container.addChild(ribbon);
  return {book:book.container,ribbon};
}
