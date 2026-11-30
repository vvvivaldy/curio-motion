import {Graphics,type Container} from 'pixi.js';
import {solvePlanarLimb} from '../../core/kinematics';
import type {Point2} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {tween} from '../../core/time';
import {bookbinderPressSettings} from './handoff-settings';

const black=0x313c34,green=0x52655a,brass=0xca9c56,wood=0x896446;
const lengths=[178,166] as const;
export function solvePressLinks(root:Point2,target:Point2) {
  return solvePlanarLimb(root,target,...lengths,
    {bendSide:-1,endAngle:0,wristRange:[-Math.PI,Math.PI],minFlexion:.18,maxFlexion:2.36});
}
export function pressPose(time:number) {
  const down=tween(time,.42,2.15)*(1-tween(time,2.77,4.55));
  const root:Point2=[306+46*down,153],target:Point2=[603,242+77*down];
  const solved=solvePressLinks(root,target);
  return {root,target,elbow:solved.joint,down,lengths};
}

function line(g:Graphics,a:Point2,b:Point2,color:number,width:number) {
  g.moveTo(...a).lineTo(...b).stroke({color,width,cap:'round'});
}
function joint(g:Graphics,[x,y]:Point2,r:number) {
  g.circle(x,y,r).fill(brass).stroke({color:black,width:2});
  g.circle(x,y,r*.49).fill(0xe5ba70).stroke({color:0x8f673d,width:1.1});
  line(g,[x-r*.28,y+.5],[x+r*.28,y-.5],0x805a39,1.2);
}
function createDrawing(root:Container) {
  const set=new Graphics(),mechanism=new Graphics();
  root.addChild(set,mechanism);
  set.rect(0,0,960,540).fill(0xe4d4ac);
  set.rect(0,344,960,196).fill(0xb0a98a);
  for(const x of [28,204,379,554,729,904]){
    set.rect(x,350,161,92).stroke({color:0x8f8f73,width:1.5});
    set.rect(x+4,354,153,83).stroke({color:0xc7bc96,width:1});
  }
  set.rect(0,340,960,8).fill(0x796e52);
  set.poly([0,428,960,428,960,540,0,540]).fill(wood);
  set.rect(0,428,960,13).fill(0xc69561);
  set.rect(0,448,960,8).fill(0x5e4938);
  for(let i=0;i<16;i++) {
    const x=(i*147)%980-55, y=463+i%5*13;
    set.moveTo(x,y).quadraticCurveTo(x+42,y-2,x+95,y+.8).stroke({color:0xad8057,width:1,alpha:.62});
  }
  set.roundRect(222,400,518,31,6).fill(0x43534a).stroke({color:black,width:3});
  set.rect(224,403,515,5).fill(0x7e8c71);
  set.roundRect(252,165,27,248,4).fill(green).stroke({color:black,width:3});
  set.roundRect(682,160,28,254,4).fill(green).stroke({color:black,width:3});
  set.rect(264,172,4,226).fill(0x8d9b81);
  set.rect(688,166,4,229).fill(0x8d9b81);
  set.roundRect(246,130,465,46,5).fill(0x536758).stroke({color:black,width:3});
  set.rect(256,139,444,27).fill(0x36473f);
  set.rect(258,142,440,2).fill(0xa69062);
  set.roundRect(588,176,30,214,4).fill(0x648071).stroke({color:black,width:2.3});
  set.rect(595,185,16,195).fill(0x35453e);
  for(const point of [[264,154],[692,154],[240,418],[720,418]] as Point2[]) joint(set,point,6);
  // Papers and an awl give the mechanism the scale of a bindery tool.
  for(let i=0;i<6;i++) {
    set.poly([752,412-i*3,847,411-i*3,871,421-i*3,766,425-i*3]).fill(i===5?0xe8ca90:0xb79a6d);
    line(set,[766,425-i*3],[871,421-i*3],0x88694b,.8);
  }
  set.ellipse(158,420,35,6).fill({color:0x51392d,alpha:.2});
  line(set,[109,402],[164,415],0x6e4e35,12);
  line(set,[159,414],[199,420],0xa7a394,3);
  return mechanism;
}

export const bookbinderPressScene:SceneDefinition<ReturnType<typeof pressPose>,Graphics>={
  settings:bookbinderPressSettings,pose:pressPose,createDrawing,
  draw(g,{root,elbow,target}) {
    g.clear();
    const paperBottom=416, platenBottom=target[1]+92, paperTop=Math.max(394,platenBottom);
    g.roundRect(521,paperTop,162,paperBottom-paperTop,2).fill(0xe1c58d).stroke({color:0xa0855c,width:1});
    for(let i=1;i<=4;i++) {
      const y=paperTop+(paperBottom-paperTop)*i/5;
      line(g,[524,y],[680,y],0x9f845d,.8);
    }
    g.roundRect(root[0]-25,132,50,41,6).fill(0xa27146).stroke({color:black,width:2.5});
    g.rect(root[0]-19,137,38,3).fill(0xd3a572);
    g.roundRect(596,target[1]-14,14,96,3).fill(0xa3ab98).stroke({color:black,width:2});
    g.rect(600,target[1]-8,3,81).fill(0xc6c6ab);
    g.roundRect(519,platenBottom-14,168,14,3).fill(0x58695b).stroke({color:black,width:2.1});
    g.rect(524,platenBottom-12,158,3).fill(0x9b9879);
    for(const [a,b,fill,shine] of [
      [root,elbow,0xb47b4b,0xd4a770],[elbow,target,0x71877a,0x9baa89],
    ] as const){
      line(g,a,b,black,30);
      line(g,a,b,fill,25);
      const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
      line(g,[a[0]+dx*.13+dy/l*7,a[1]+dy*.13-dx/l*7],
        [a[0]+dx*.87+dy/l*7,a[1]+dy*.87-dx/l*7],shine,2);
    }
    joint(g,root,12);joint(g,elbow,13);joint(g,target,11);
  },
};
