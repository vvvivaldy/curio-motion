import type {Graphics} from 'pixi.js';
import {withGraphicsFrame} from '../../core/graphics-frame';
import type {KeeperPose} from './reaction';
import {caseFoot} from './secondary';
import type {Paint} from './harbor';

const ink=0x142638,cream=0xffdfa1,gold=0xe6a24c;
const edge={color:ink,width:6,cap:'round' as const,join:'round' as const};
export function boots(g:Graphics,p:KeeperPose){
  g.clear();
  p.feet.forEach(([x,y],i)=>{
    g.ellipse(x,y,74,8).fill({color:0x20172c,alpha:.59});
    withGraphicsFrame(g,{origin:[x,y],angle:0,scale:1},()=>{
      g.moveTo(-29,-88).lineTo(25,-94).lineTo(22,-40)
        .bezierCurveTo(59,-39,64,-17,56,-4).lineTo(-37,-4)
        .quadraticCurveTo(-44,-20,-31,-40).closePath().fill(0xe07732).stroke(edge);
      g.moveTo(-26,-37).lineTo(-19,-24).lineTo(21,-35).stroke({color:0xa63e31,width:6});
      g.roundRect(-38,-70,67,20,6).fill(0xffad45).stroke({color:ink,width:4});
      g.moveTo(18,-33).quadraticCurveTo(37,-33,45,-21).stroke({color:cream,width:5,cap:'round'});
      g.roundRect(-42,-12,104,12,5).fill(ink);
      g.rect(-35,-11,87,2).fill(i?0x993734:gold);
    });
  });
}
export function coat(g:Graphics,p:KeeperPose,v:Paint){
  g.clear();
  const [x,y]=p.collar;
  g.moveTo(x-109,y-28).quadraticCurveTo(x+6,y-76,x+119,y-14)
    .bezierCurveTo(x+166,y+28,618,487,625,545)
    .quadraticCurveTo(530,586,354,552)
    .bezierCurveTo(348,533,x-135,y+21,x-109,y-28).closePath().fill(v.coat).stroke(edge);
  g.moveTo(363,531).quadraticCurveTo(480,562,620,528).stroke({color:0x0d3447,width:9});
  g.moveTo(364,538).quadraticCurveTo(487,568,621,535).stroke({color:0x57aca1,width:3});
  g.moveTo(x+65,y+15).lineTo(524,545).stroke({color:ink,width:4});
  g.moveTo(x+61,y+9).lineTo(519,544).stroke({color:0x5fb6a7,width:2});
  for(let i=0;i<3;i++){
    const bx=x+32-p.lean*.3*i,by=y+57+39*i;
    g.circle(bx,by,10).fill(ink).circle(bx,by-2,7.5).fill(gold)
      .circle(bx-2,by-4,2.8).fill(cream);
  }
  g.moveTo(x-50,y+91).lineTo(x+5,y+93).lineTo(482,523).lineTo(447,527)
    .lineTo(422,506).closePath().fill(0x176674).stroke({color:ink,width:4});
  g.moveTo(x-48,y+95).lineTo(x+2,y+97).stroke({color:gold,width:4});
  // The closer wing overlaps the pocket, the other stays on the grip.
  g.moveTo(x-103,y-4).bezierCurveTo(x-166,y+5,303,484,344,519)
    .bezierCurveTo(384,539,x-58,y+39,x-103,y-4).closePath().fill(v.aqua).stroke(edge);
  g.moveTo(330,471).quadraticCurveTo(362,496,394,471).stroke({color:0x112c43,width:7});
  g.moveTo(331,480).quadraticCurveTo(367,501,387,483).stroke({color:gold,width:4});
  g.moveTo(349,503).lineTo(361,493).moveTo(363,507).lineTo(376,496)
    .stroke({color:ink,width:3,cap:'round'});
}
export function ribbon(g:Graphics,p:KeeperPose,v:Paint){
  const [x,y]=p.collar;
  const [,a,b,c]=p.movement.cloth;
  g.clear();
  g.moveTo(x-62,y+29).bezierCurveTo(242,280+a,239,502+b,74,411+c)
    .lineTo(82,385+c).bezierCurveTo(217,474+b,241,244+a,x-65,y-20).closePath()
    .fill(0xb4333d).stroke(edge);
  g.moveTo(x-87,y-24).bezierCurveTo(236,242+a,211,458+b,42,341+c)
    .lineTo(64,386+c).lineTo(35,406+c)
    .bezierCurveTo(181,516+b,252,294+a,x-83,y+32).closePath().fill(v.scarf).stroke(edge);
  g.moveTo(x-98,y-20).bezierCurveTo(252,257+a,191,453+b,66,365+c)
    .stroke({color:0xffb951,width:4});
  for(const i of [0,1])g.moveTo(78+i*13,369+i*6+c).lineTo(68+i*13,423+i*5+c).stroke({color:cream,width:5});
}
export function collar(g:Graphics,p:KeeperPose,v:Paint){
  const [x,y]=p.collar;
  g.clear().moveTo(x-124,y-37).quadraticCurveTo(x+2,y+6,x+123,y-38)
    .quadraticCurveTo(x+148,y-20,x+138,y+8)
    .quadraticCurveTo(x+50,y+67,x-114,y+21)
    .quadraticCurveTo(x-148,y+6,x-124,y-37).closePath().fill(v.scarf).stroke(edge);
  g.moveTo(x-109,y-18).quadraticCurveTo(x+20,y+29,x+114,y-20).stroke({color:0xffac55,width:4});
  g.moveTo(x-104,y+7).quadraticCurveTo(x+21,y+43,x+113,y).stroke({color:0xb82832,width:4});
  g.roundRect(x-143,y-27,41,53,10).fill(0xe4492a).stroke({color:ink,width:5});
  g.moveTo(x-128,y-17).lineTo(x-123,y+13).stroke({color:gold,width:4});
}

export function trunk(g:Graphics,v:Paint){
  // Local origin is the centre of the handle, above the case.
  g.moveTo(-44,47).lineTo(-44,16).quadraticCurveTo(-44,0,-25,0)
    .lineTo(25,0).quadraticCurveTo(44,0,44,16).lineTo(44,47)
    .stroke({color:ink,width:18,cap:'round'});
  g.moveTo(-42,41).lineTo(-42,15).quadraticCurveTo(-42,2,-25,2)
    .lineTo(27,2).quadraticCurveTo(42,2,42,12).lineTo(42,40)
    .stroke({color:0x995331,width:7,cap:'round'});
  g.roundRect(-103,45,206,158,20).fill(v.bag).stroke(edge);
  g.roundRect(-95,53,190,140,15).stroke({color:0xf69e46,width:3});
  g.rect(-103,76,206,7).fill(0x5f3131);
  for(const sign of [-1,1]){
    const x=sign*63;
    g.roundRect(x-9,44,18,158,4).fill(0x553039).stroke({color:ink,width:3});
    g.roundRect(x-13,71,26,27,4).fill(gold).stroke({color:ink,width:4});
    g.circle(x,84,4).fill(ink);
    g.rect(sign*(-caseFoot[0]-15)-15,194,30,caseFoot[1]-194).fill(ink);
    for(const y of [60,111,176])g.circle(x,y,2.6).fill(cream);
  }
  g.roundRect(-31,60,62,28,4).fill(gold).stroke({color:ink,width:4});
  g.circle(0,71,6).fill(ink).rect(-3,72,6,9).fill(ink);
  withGraphicsFrame(g,{origin:[-5,138],angle:-.19,scale:1},()=>{
    g.roundRect(-37,-24,74,48,6).fill(0xffdc8a).stroke({color:0x7d3232,width:4});
    g.moveTo(-32,-18).lineTo(0,5).lineTo(32,-18).stroke({color:0x9e4630,width:4});
    g.circle(0,4,9).fill(0xda3e30);
  });
}
export function glove(g:Graphics,p:KeeperPose,grip:[number,number],v:Paint){
  const [x,y]=grip,[u,h]=p.collar;
  g.clear().moveTo(u+105,h-8).bezierCurveTo(u+156,h-12,x-99,y-24,x-42,y-10)
    .lineTo(x-33,y+29).quadraticCurveTo(u+107,h+98,u+86,h+23)
    .closePath().fill(v.aqua).stroke(edge);
  g.moveTo(x-65,y-12).lineTo(x-59,y+41).stroke({color:ink,width:8});
  g.moveTo(x-74,y-10).lineTo(x-68,y+40).stroke({color:gold,width:5});
  g.moveTo(x-55,y-9).quadraticCurveTo(x-33,y-21,x-14,y-17)
    .quadraticCurveTo(x+17,y-19,x+19,y+2)
    .quadraticCurveTo(x+15,y+20,x+4,y+11)
    .quadraticCurveTo(x-5,y+23,x-17,y+14)
    .quadraticCurveTo(x-28,y+27,x-42,y+23)
    .lineTo(x-50,y+24).closePath().fill(0x944133).stroke({color:ink,width:5});
  g.moveTo(x-19,y+10).lineTo(x-20,y-4).moveTo(x+2,y+9).lineTo(x,y-5)
    .stroke({color:0x5a2430,width:4,cap:'round'});
}
