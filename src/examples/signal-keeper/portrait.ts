import type {Graphics} from 'pixi.js';
import {clipConvex} from '../../core/eye';
import {gazeEye} from '../../core/attention';
import type {Point2} from '../../core/spatial';
import {withGraphicsFrame} from '../../core/graphics-frame';
import type {KeeperPose} from './reaction';
import type {Paint} from './harbor';

const ink=0x18243a,berry=0x713238,cream=0xffeab3,honey=0xffbf4d;
const edge={color:ink,width:6,join:'round' as const,cap:'round' as const};
function eye(g:Graphics,p:KeeperPose,x:number,y:number,k:number,side:number){
  const R=43*k,open=p.open;
  const eye=gazeEye([x,y-16],[R,57],[21*k,26],p.look.direction,open);
  g.ellipse(x,y+3,51*k,48).fill(0xe79a57);
  g.ellipse(x,y,47*k,47).fill(0xffedba).stroke({color:berry,width:3});
  if(eye.aperture.length){
    g.poly(eye.aperture.flat()).fill(0xfff8d7);
    if(eye.pupil.length>=3){
      g.poly(eye.pupil.flat()).fill(0x1b293d);
      // Clip reflections against the actual iris, even at the nearly shut frame.
      for(const [dx,dy,r,tint] of [[7,-9,6,0xfffbdc],[-7,9,3.5,0x73daca]]){
        const polygon:Point2[]=Array.from({length:16},(_,i)=>[
          eye.center[0]+k*(dx+r*Math.cos(i*Math.PI/8)),eye.center[1]+dy+r*Math.sin(i*Math.PI/8)]);
        const spot=clipConvex(polygon,eye.pupil);
        if(spot.length>=3)g.poly(spot.flat()).fill(tint);
      }
    }
  }
  const first=eye.lid[0];
  g.moveTo(...first);
  for(const pt of eye.lid.slice(1))g.lineTo(...pt);
  g.stroke({color:ink,width:6,cap:'round'});
  const by=y-45-14*p.shock-5*p.interest;
  g.moveTo(x-34*k,by+side*7*p.focus).quadraticCurveTo(x,by-18,x+33*k,by-side*7*p.focus)
    .stroke({color:berry,width:8,cap:'round'});
  g.moveTo(x-33*k,y+38).quadraticCurveTo(x,y+58,x+29*k,y+39).stroke({color:0xe58645,width:3});
}

export function portrait(g:Graphics,p:KeeperPose,v:Paint){
  const yaw=p.look.head[0],pivot=12+50*yaw;
  g.clear();
  g.position.set(...p.head);g.rotation=p.tilt;
  // A continuous head outline. Features travel on the face, foreshortening the far eye.
  g.moveTo(-137,-49).lineTo(-151,-126).quadraticCurveTo(-119,-120,-84,-95)
    .bezierCurveTo(-31,-114,77,-121,111,-99).lineTo(150,-132).lineTo(147,-57)
    .bezierCurveTo(208,55,128,138,13,138).bezierCurveTo(-107,138,-198,54,-137,-49)
    .closePath().fill(v.crown).stroke(edge);
  g.poly([-140,-110,-128,-68,-100,-91]).fill(0xffab5a);
  g.poly([123,-91,145,-116,141,-70]).fill(0x863843);
  for(let i=0;i<4;i++){
    const x=-144+9*i;
    g.moveTo(x,-18+19*i).quadraticCurveTo(x+1,6+19*i,x+17,10+19*i)
      .stroke({color:0xef9754,width:4,cap:'round'});
  }
  g.moveTo(pivot,-47).bezierCurveTo(pivot-83,-112,-135,-61,-125+29*yaw,8)
    .bezierCurveTo(-108+23*yaw,78,pivot-43,92,pivot,114)
    .bezierCurveTo(pivot+75,85,155,61,148,1)
    .bezierCurveTo(142,-65,102+17*yaw,-93,pivot,-47)
    .closePath().fill(v.face).stroke({color:0x8e3f32,width:4});
  for(const i of [-1,1]){
    for(let j=0;j<3;j++){
      const x=pivot+i*(52+j*9),y=65-j*8;
      g.ellipse(x,y,4,2.4).fill(0xb7573b);
    }
  }
  eye(g,p,pivot-57+8*yaw,-1,1,-1);
  eye(g,p,pivot+58-13*yaw,-5,.94-.29*yaw,1);
  const gape=4+14*p.shock+5*p.interest;
  g.moveTo(pivot-18,40).quadraticCurveTo(pivot+5,37,pivot+21,43)
    .quadraticCurveTo(pivot+9,66+gape,pivot+5,66+gape).closePath().fill(berry).stroke({color:ink,width:3});
  g.moveTo(pivot-22,36).quadraticCurveTo(pivot-8,18,pivot+18,29)
    .lineTo(pivot+31,38).lineTo(pivot+6+11*yaw,61)
    .quadraticCurveTo(pivot-15,44,pivot-22,36).closePath().fill(honey).stroke({color:ink,width:4});
  g.moveTo(pivot+5,32).lineTo(pivot+18,34).lineTo(pivot+23,37).stroke({color:cream,width:3});
  withGraphicsFrame(g,{origin:[-9+9*yaw,-101],angle:-.095+p.movement.brim,scale:1},()=>{
    g.moveTo(-119,15).bezierCurveTo(-196,-77,20,-82,90,-66)
      .quadraticCurveTo(156,-52,125,13).closePath().fill(v.cap).stroke(edge);
    g.moveTo(-131,-30).bezierCurveTo(-82,-77,57,-67,106,-52).stroke({color:0x78b9b0,width:4,cap:'round'});
    g.moveTo(-118,-2).quadraticCurveTo(14,-30,128,-8).lineTo(125,21)
      .quadraticCurveTo(-12,12,-116,28).closePath().fill(0x112b42).stroke({color:ink,width:4});
    g.moveTo(-107,14).quadraticCurveTo(-14,-2,121,4).stroke({color:honey,width:5});
    g.moveTo(-51,16).quadraticCurveTo(72,-2,170,24)
      .bezierCurveTo(161,45,15,52,-51,16).fill(ink);
    g.moveTo(-31,19).quadraticCurveTo(68,8,156,23).stroke({color:0x3b6570,width:5});
    // Postal enamel badge.
    const bx=36+42*yaw;
    g.circle(bx,-27,27).fill(0x9b5630).stroke({color:ink,width:4});
    g.circle(bx,-29,24).fill(honey).stroke({color:0xffed9c,width:3});
    g.roundRect(bx-15,-38,30,19,3).fill(0x193b4b);
    g.moveTo(bx-13,-36).lineTo(bx,-26).lineTo(bx+13,-36).stroke({color:honey,width:2.6});
    g.circle(-104,8,7).fill(honey).stroke({color:berry,width:3});
  });
  if(p.flash>.001)g.circle(142,7,128).fill({fill:v.light,alpha:p.flash*.23});
}
