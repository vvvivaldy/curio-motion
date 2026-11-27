import type { Graphics } from 'pixi.js';
import {localPoint,type LocalFrame2D,type Point2} from '../../core/spatial';
import {mix} from '../../core/time';

const skin=0xc88260,ink=0x302728,crease=0x975d49,light=0xe3aa85;
const blend=(a:Readonly<Point2>,b:Readonly<Point2>,t:number):Point2=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const add=(a:Point2,b:Point2,scale=1):Point2=>[a[0]+b[0]*scale,a[1]+b[1]*scale];
const normal=(a:Point2):Point2=>[-a[1],a[0]];
function direction(from:Point2,to:Point2):Point2 {
  const [x,y]=add(to,from,-1);
  const length=Math.hypot(x,y);
  return [x/length,y/length];
}

// Projected anatomical keys from the thumb side to the little finger.
// In the turned palm, the finger bases stay below their contacts on the cover.
const digits=[
  {rest:[25,-6.3],open:[31,-9],base:[14,-5],openBase:[18,-3],turned:[22,-6],turnedBase:[20,1],gripBase:[21,3.8],width:2.85},
  {rest:[30,-.3],open:[37,-4],base:[15,-.7],openBase:[23,1],turned:[30,-7],turnedBase:[28,2],gripBase:[29,4.5],width:3.1},
  {rest:[27,5.1],open:[35,2.5],base:[14,3.9],openBase:[26,6],turned:[38,-5],turnedBase:[35,3],gripBase:[37,4.9],width:2.82},
  {rest:[22,9.4],open:[30,8.8],base:[12,7],openBase:[25,9],turned:[45,-1],turnedBase:[42,4],gripBase:[43,5.2],width:2.55},
] as const;
export const leftSupportBookPads:readonly Point2[]=[[-17,-2.6],[-9,-4.7],[-1,-3.8],[5.7,-1.7]];

export const leftSupportBookPalm:Point2=[-13,0];

export function leftSupportArt(
  bookOffset:Point2,palmOpen:number,fingersOpen:number,thumbOpen:number,turn:number,grip:number,
) {
  const fingers=digits.map((digit,i)=>{
    const open=blend(blend(digit.rest,digit.open,fingersOpen),digit.turned,turn);
    return blend(open,add(bookOffset,leftSupportBookPads[i]),grip);
  });
  const bases=digits.map(digit=>{
    const open=blend(blend(digit.base,digit.openBase,palmOpen),digit.turnedBase,turn);
    return blend(open,digit.gripBase,grip);
  });
  const thumb=blend(blend(blend([11,-9],[13,-13],thumbOpen),[12.2,-4.3],turn),[13.8,-.4],grip);
  const thumbWeb=blend(blend(blend([13.3,-4.5],[16,-5.8],palmOpen),[17,.5],turn),[17.6,3.2],grip);
  const heel=blend(blend([7,5.7],[11,7.2],palmOpen),[15,9.8],grip);
  const palmSupport=add(bookOffset,leftSupportBookPalm);
  const webs=bases.slice(0,-1).map((base,i)=>{
    const axis=direction(base,fingers[i]);
    const web=add(blend(base,bases[i+1],.49),axis,mix(4.7,1.2,Math.max(turn,grip)));
    return i===0 ? blend(web,palmSupport,grip) : web;
  });
  return {fingers,bases,thumb,thumbWeb,heel,webs,palmSupport:webs[0],palmOpen};
}

export function drawLeftSupportHand(
  g:Graphics, frame:LocalFrame2D, hand:ReturnType<typeof leftSupportArt>, elbow:Point2,
) {
  const p=(point:Point2)=>localPoint(point,frame);
  const {fingers,bases,thumb,thumbWeb,heel,webs,palmOpen}=hand;
  const forearm=direction(elbow,frame.origin), across=normal(forearm);
  const seam=add(frame.origin,forearm,-5);
  const upper=add(seam,across,-6.05), lower=add(seam,across,6.05);

  g.moveTo(...upper)
    .bezierCurveTo(...p([2,-5.8]),...p(add(thumb,[-6,-2.3])),...p(add(thumb,[-2.5,-1.6])))
    .quadraticCurveTo(...p(add(thumb,[2.4,-2.7])),...p(thumb))
    .quadraticCurveTo(...p(add(thumb,[-.2,2.4])),...p(thumbWeb));

  for(const [i, tip] of fingers.entries()) {
    const base=bases[i];
    const axis=direction(base,tip), side=normal(axis), radius=digits[i].width;
    const inside=add(tip,side,-radius), outside=add(tip,side,radius);
    const web=webs[i]??add(base,side,radius+1.1);
    g.quadraticCurveTo(...p(add(blend(base,tip,.52),side,-radius)),...p(inside))
      .quadraticCurveTo(...p(add(tip,axis,radius+.8)),...p(outside))
      .quadraticCurveTo(...p(add(blend(base,tip,.52),side,radius)),...p(web));
  }

  g.bezierCurveTo(...p(add(bases[3],[.5,5.2])),...p(add(heel,[7,2.1])),...p(heel))
    .quadraticCurveTo(...p([3,5.2]),...lower)
    .fill(skin).stroke({color:ink,width:1.6,join:'round',cap:'round'});

  g.moveTo(...p(blend([3,-2.9],[6,.6],palmOpen)))
    .quadraticCurveTo(...p(blend([9,-2],[13,4.4],palmOpen)),...p(blend([12,.2],[17,4.2],palmOpen)))
    .stroke({color:light,width:1.12,cap:'round'});
  g.moveTo(...p(add(thumbWeb,[-3.4,2.9]))).quadraticCurveTo(...p(add(thumbWeb,[-.3,3])),...p(add(thumbWeb,[2.5,2.1])))
    .stroke({color:crease,width:.95,cap:'round'});
}
