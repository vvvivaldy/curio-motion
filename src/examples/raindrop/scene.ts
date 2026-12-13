import {Graphics,Container,FillGradient} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {clamp,tween} from '../../core/time';
import {wash,bloom,grain,glint} from '../paint';
import {raindropSettings} from './settings';
import {glass,dropPose,dropEvents,type DropPose} from './motion';
import {glasshouse,greenFrame,sidePane} from './garden';

function snail(g:Graphics,p:DropPose){
 const k=p.snailResponse;
 const ink=0x5b3040;
 g.ellipse(997,369,77,9).fill({color:0x142542,alpha:.4});
 g.moveTo(947,372).bezierCurveTo(909,374,863,339,872+27*k,309+17*k)
  .bezierCurveTo(883+25*k,274+21*k,934+22*k,266+22*k,941+18*k,314+18*k)
  .quadraticCurveTo(947,347,1062,355).quadraticCurveTo(1040,375,947,372)
  .fill(0xffaf55).stroke({color:ink,width:3});
 g.moveTo(892+22*k,327+18*k).quadraticCurveTo(918,369,985,370).quadraticCurveTo(915,385,892+22*k,327+18*k).fill(0xffd675);
 for(const j of [0,1]){
  const x=884+j*38+k*12,y=259+j*6+26*k;
  g.moveTo(893+37*j+22*k,303+14*k).quadraticCurveTo(x+10,y+9,x,y).stroke({color:ink,width:9});
  g.moveTo(893+37*j+22*k,303+14*k).quadraticCurveTo(x+10,y+9,x,y).stroke({color:0xffae52,width:5});
  g.circle(x,y,14).fill(0xffefd0).stroke({color:ink,width:3});
  g.circle(x-4,y+1,8).fill(ink);g.circle(x-5,y-2,3).fill(0xffffff);
 }
 g.moveTo(888+27*k,310+19*k).quadraticCurveTo(898+26*k,324+10*k,905+27*k,307+17*k)
  .stroke({color:ink,width:3.1,cap:'round'});
 g.ellipse(920+23*k,306+16*k,9,5).fill(0xed6d45);
 const sx=998+5*k,sy=288+8*k;
 g.circle(sx,sy,65).fill(0xb0403b).stroke({color:ink,width:4});
 g.circle(sx-3,sy-7,59).fill(0xf56846);
 g.moveTo(sx+33,sy+51).bezierCurveTo(sx+65,sy+6,sx+37,sy-51,sx-9,sy-41)
  .bezierCurveTo(sx-56,sy-34,sx-48,sy+30,sx-10,sy+26)
  .bezierCurveTo(sx+16,sy+24,sx+13,sy-7,sx-2,sy-6)
  .stroke({width:8,color:0xffb358,cap:'round'});
 g.moveTo(sx-47,sy-23).quadraticCurveTo(sx-30,sy-54,sx+5,sy-52)
  .stroke({width:7,color:0xffdd85,cap:'round'});
 g.circle(sx+19,sy-49,4.2).fill(0xffdd85);
}
function perch(g:Graphics,p:DropPose,green:FillGradient){
 const y=p.leaf;
 g.moveTo(110,802).quadraticCurveTo(188,643,345,y).stroke({color:0x0d3345,width:26});
 g.moveTo(99,800).quadraticCurveTo(183,636,345,y).stroke({color:0x4a976e,width:8});
 g.moveTo(115,618).quadraticCurveTo(246,489+(y-545),645,503)
  .quadraticCurveTo(525,666,246,625).quadraticCurveTo(152,611,115,618)
  .fill(green).stroke({color:0x123850,width:4});
 g.moveTo(158,598).bezierCurveTo(227,y-34,462,y-6,637,501).quadraticCurveTo(471,y+61,158,598)
  .fill({color:0xa2d672,alpha:.65});
 g.moveTo(127,610).quadraticCurveTo(338,y-23,631,512).stroke({color:0xc2ec88,width:4});
 for(let i=0;i<5;i++){
  const x=220+i*66;
  g.moveTo(x,576-i*11+(y-545)*.7).quadraticCurveTo(x+23,599,x+80,604-i*8)
    .stroke({color:0x236959,width:2.1,alpha:.6});
 }
 g.ellipse(536,543,12,7).fill(0x71d6b7).stroke({color:0xc9f9ca,width:1.75});
 g.ellipse(534,540,5,2).fill(0xfdfddb);
 g.ellipse(564,535,7,5).fill(0x99deae);
 const proximity=clamp(1-(y-p.y-p.ry)/192);
 g.ellipse(Math.min(550,p.x),y-1,p.rx*.86,10).fill({color:0x0c4751,alpha:proximity*.58});
}
function body(g:Graphics,p:DropPose,blue:FillGradient){
 const {x,y,rx:w,ry:h,tipX:a,tipY:b,seam:r,stretch:v,pressure:k}=p;
 const upper=y-h,lower=y+h;
 // The far end of each arc is the actual glass contact. Two lobes
 // narrow into a neck, which then springs back without cutting the contour.
 const sy=.6+.13*k,dy=.43+.267*k;
 const seamRadius=.216*h*(1-.63*k)*(1-v);
 g.moveTo(x,upper)
  .bezierCurveTo(x+.313*w,upper,x+.61*w,y-h*(.855+.045*k),x+.8*w,y-h*sy)
  .bezierCurveTo(x+w*(.927+.14*v),y-h*dy,a-v*65,b-r-seamRadius,a,b-r)
  .lineTo(a,b+r)
  .bezierCurveTo(a-v*65,b+r+seamRadius,x+w*(.927+.14*v),y+h*dy,x+.8*w,y+h*sy)
  .bezierCurveTo(x+.61*w,y+h*(.855+.045*k),x+.313*w,lower,x,lower)
  .bezierCurveTo(x-w*.552,lower,x-w,y+.552*h,x-w,y)
  .bezierCurveTo(x-w,y-.552*h,x-.552*w,upper,x,upper)
  .closePath().fill(blue).stroke({color:0xbffff6,width:3.4,join:'round'});
 g.moveTo(x-w*.86,y+h*.15).bezierCurveTo(x-.57*w,y+.98*h,x+.68*w,y+.9*h,x+.83*w,y+.28*h)
  .bezierCurveTo(x+.78*w,y+1.11*h,x-.85*w,y+1.17*h,x-w*.86,y+h*.15).fill({color:0x97ffed,alpha:.72});
 g.moveTo(x-w*.79,y-h*.39).quadraticCurveTo(x-w*.58,y-h*.84,x-w*.17,y-h*.82)
  .stroke({color:0xeefff5,width:9,cap:'round',alpha:.97});
 g.ellipse(x+w*.03,y-h*.83,6.4,4).fill(0xf8ffef);
 g.circle(x-w*.76,y-h*.2,3).fill(0xf5ffff);
 for(let j=0;j<4;j++)g.circle(x-(.71-j*.095)*w,y+(.28+j*.079)*h,2.1+grain(j)*1.8).fill({color:0xadfff2,alpha:.68});
 if(v>.12){
  g.moveTo(x+w*.7,y-h*.55).quadraticCurveTo(x+w*.99,y-8,a-9,b-4)
    .stroke({width:2.6,color:0xedfff0,alpha:v*.68,cap:'round'});
 }
 // Gaze follows the snail, then turns back towards the leaf before release.
 const cx=x+.25*w*p.look,cy=y+.015*h,dx=.32*w,shade=0x0c2a52;
 const wide=1-p.shut;
 for(const j of [-1,1]){
  const ex=cx+dx*j,ey=cy-.05*h;
  g.ellipse(ex+j*w*.13,cy+h*.20,w*.147,5.7).fill({color:0xff8182,alpha:.85});
  if(wide>.16){
   g.ellipse(ex,ey,w*.159,21*wide).fill(shade);
   g.ellipse(ex+1.7*p.look,ey-5.3*wide,4.5,6*wide).fill(0xffffff);
   g.circle(ex-2,ey+8*wide,2.2*wide).fill(0x74f4f3);
  }else{
   g.moveTo(ex-10,ey-1).quadraticCurveTo(ex,ey+8,ex+10,ey-2).stroke({color:shade,width:4,cap:'round'});
  }
 }
 if(p.smile>.15){
  const u=p.smile;
  g.moveTo(cx-10,cy+12).quadraticCurveTo(cx,cy+14+3*u,cx+10,cy+12)
   .quadraticCurveTo(cx,cy+19+17*u,cx-10,cy+12).fill(shade).stroke({color:shade,width:2,join:'round'});
  g.ellipse(cx,cy+17+5*u,4*u,2*u).fill(0xffada0);
 }else g.ellipse(cx,cy+17,4.5+3*k,6.2-2*k).fill(shade);
}

function createDrawing(root:Container){
 const world=root.addChild(new Container());world.scale.set(1.5);
 const bg=world.addChild(new Graphics());glasshouse(bg);
 const character=world.addChild(new Graphics());
 const pane=world.addChild(new Graphics());sidePane(pane);
 const front=world.addChild(new Graphics());
 const border=world.addChild(new Graphics());greenFrame(border);
 return {world,character,front,bg,border,
  green:wash(0x9adc67,0x459366,0x146269),
  blue:wash(0x99fef8,0x36d2e6,0x239bdd,0x1577b8,0x68efd7),
  glow:bloom(0x9afff7,.69)};
}
export const raindropScene:SceneDefinition<DropPose,ReturnType<typeof createDrawing>>={
 settings:raindropSettings,pose:dropPose,createDrawing,
 draw({world,bg,character,front,border,blue,green,glow},p){
  character.clear();front.clear();
  world.pivot.set(640+102*p.cam,360-26*p.cam);
  world.position.set(960,540);
  world.scale.set(1.5*(1+.18*p.cam));
  bg.position.x=52*p.cam;
  border.position.x=-46*p.cam;
  snail(character,p);
  perch(front,p,green);
  const energy=p.pressure+.53*p.stretch;
  if(energy>.01){
   front.ellipse(glass+10,309,41,123).fill({fill:glow,alpha:energy});
   front.ellipse(glass,309,6,Math.max(3,p.seam+3)).fill({color:0xbffff7,alpha:.6*energy});
  }
  body(front,p,blue);
  for(const event of [dropEvents.launch,dropEvents.stick,dropEvents.snap,dropEvents.land]){
   const u=clamp((p.f-event)/15);
   if(u===0||u===1)continue;
   const hit=event===dropEvents.stick||event===dropEvents.snap;
   for(let i=0;i<8;i++){
    const a=grain(13+i)*Math.PI*2,spread=49+grain(101+i)*125;
    const x=(hit?glass:374)+(hit?-Math.abs(Math.cos(a))*.56:Math.cos(a))*u*spread;
    const y=(hit?309+(i%2?53:-53):544)+(hit?(i%2?1:-1)*Math.abs(Math.sin(a)):-Math.abs(Math.sin(a)))*u*spread+u*u*78-28*u;
    const r=(3+grain(i+56)*5)*(1-u);
    front.circle(x,y,r).fill(0x72e7ea).stroke({color:0xe9fffa,width:1.75*(1-u)});
   }
  }
  for(const [x,y,a] of [[256,366,0],[697,161,22],[933,172,26],[911,237,42],[592,239,73],[288,386,94],[449,401,106]]){
   const b=Math.sin(Math.PI*tween(p.f,a,a+17));
   if(b>.01)glint(front,x,y-14*b,13*b);
  }
 },
};
