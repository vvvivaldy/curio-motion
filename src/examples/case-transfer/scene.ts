import {Graphics} from 'pixi.js';
import {solvePlanarLimb} from '../../core/kinematics';
import type {Point2} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {mix,tween} from '../../core/time';
import {caseTransferSettings} from './settings';

const ink=0x293f43;
const start:Point2=[405,374], end:Point2=[513,410];
const restedWrist:Point2=[316,339];
const lengths=[88,56] as const;
const progress=(f:number,a:number,b:number)=>tween(f,a,b);
const point=(a:Point2,b:Point2,w:number):Point2=>[mix(a[0],b[0],w),mix(a[1],b[1],w)];

export function caseTransferPose(time:number) {
  const f=time*caseTransferSettings.fps;
  const lift=progress(f,38,53), across=progress(f,61,79), down=progress(f,70,83);
  const object:Point2=[mix(start[0],end[0],across),start[1]-65*lift+101*down];
  const approach=progress(f,8,32), withdraw=progress(f,95,108);
  const grip=progress(f,21,32)*(1-progress(f,85,92));
  const shoulder:Point2=[313+13*approach+61*across-53*withdraw,246+8*approach+23*across-24*withdraw];
  const contact:Point2=[object[0]-17,object[1]-74];
  const raised:Point2=[start[0]-31,start[1]-109];
  const inbound=point(point(restedWrist,raised,progress(f,8,22)),contact,progress(f,22,32));
  const cleared:Point2=[inbound[0],inbound[1]-23*progress(f,90,95)];
  const outbound=point(cleared,[345,340],withdraw);
  // The animation uses the same dimensions and wrist as the drawn glove.
  const arm=solvePlanarLimb(shoulder,outbound,...lengths,{
    bendSide:1,endAngle:0,wristRange:[-Math.PI,Math.PI],minFlexion:.08,maxFlexion:2.9,
  });
  return {object,shoulder,wrist:outbound,elbow:arm.joint,grip,handle:[object[0],object[1]-68] as Point2};
}

function line(g:Graphics,points:readonly Point2[],color:number,width=1,alpha=1) {
  g.moveTo(...points[0]);for(const p of points.slice(1)) g.lineTo(...p);
  g.stroke({color,width,alpha,cap:'round',join:'round'});
}

export function room(g:Graphics,clockOffset=0) {
  g.rect(0,0,960,540).fill(0xc9d2c0);
  g.rect(0,335,960,68).fill(0x899f90);
  g.rect(0,335,960,6).fill(0x667f75);
  g.rect(0,393,960,147).fill(0x9b947d);
  g.poly([0,394,960,394,960,405,0,428]).fill(0x827d68);
  for(const [x,y] of [[17,427],[100,451],[179,482],[267,522]])line(g,[[0,y],[960,y+18]],0x787965,1.5,.7);
  for(const [x,far] of [[58,244],[232,347],[474,499],[706,655],[884,762]])line(g,[[far,398],[x,540]],0x6f7565,1.15,.62);

  // The window, its sash and the exterior hills occupy three separate planes.
  g.rect(608,47,300,230).fill(0x72918b);
  g.rect(619,56,278,207).fill(0xe4ddbb);
  g.poly([619,184,678,154,734,182,789,119,897,165,897,261,619,261]).fill(0x99a88d);
  g.poly([619,215,684,177,757,212,829,174,897,206,897,261,619,261]).fill(0x718c81);
  g.poly([619,232,685,211,757,236,851,205,897,211,897,261,619,261]).fill(0x5b7976);
  g.rect(619,55,278,208).stroke({color:0x364f4e,width:5});
  g.rect(746,55,7,209).fill(0x627d71);g.rect(844,56,7,205).fill(0x627d71);
  g.rect(620,149,276,6).fill(0x627d71);
  g.poly([603,264,904,264,919,274,599,274]).fill(0xe2d3ab);
  g.rect(599,274,320,8).fill(0x748773);
  line(g,[[639,68],[672,108],[658,83]],0xf8f2d6,2,.56);
  line(g,[[770,164],[793,198]],0xf8f2d6,2,.44);
  for(const x of [637,870])g.circle(x,274,2.4).fill(0x445652);

  // Workshop wall with tool rack, gauges and staggered paper parts drawers.
  g.rect(52,91,178,107).fill(0x9aaf9b).stroke({color:0x7d9281,width:2});
  for(let y=104;y<193;y+=14)for(let x=64;x<228;x+=15)g.circle(x,y,1.28).fill(0x718b77);
  g.rect(61,102,158,7).fill(0x637b70);
  for(const [x,h,c] of [[80,41,0xb38a51],[114,52,0xc0ad7a],[145,29,0x496b66],[184,52,0x5a7970]]){
    g.roundRect(x,108,5,h,2).fill(c).stroke({color:0x58695e,width:1});
    g.roundRect(x-2,105,9,10,2).fill(0x506961);
  }
  g.rect(52,199,179,9).fill(0x6a8373);
  g.rect(77,264,95,117).fill(0x536e65);
  g.poly([77,264,97,253,189,253,172,264]).fill(0xa6ae8f);
  g.poly([172,264,189,253,189,368,172,381]).fill(0x435f59);
  for(let i=0;i<4;i++){
    const y=271+i*25;
    g.rect(83,y,82,20).fill(i%2?0xa9a286:0xbdb18d);
    g.roundRect(113,y+6,21,5,2).fill(0x60766c);
    g.rect(91,y+6,13,7).fill(0xddcfaa);
  }
  g.circle(338+clockOffset,105,34).fill(0x5b766d);g.circle(338+clockOffset,104,28).fill(0xdbd6b7);
  line(g,[[324+clockOffset,112],[338+clockOffset,103],[351+clockOffset,89]],0x485d58,2);
  g.circle(338+clockOffset,103,4).fill(0x7c745d);
  for(let i=0;i<7;i++){
    const angle=(Math.PI*.78)+(Math.PI*1.44*i/6), x=Math.cos(angle),y=Math.sin(angle);
    line(g,[[338+clockOffset+22*x,104+22*y],[338+clockOffset+25*x,104+25*y]],0x727968,1.2);
  }
  for(const x of [460,510,559]){
    g.roundRect(x,94,31,37,4).fill(0xa0ae96);
    g.rect(x+5,100,21,16).fill(0xd4c59d);
    line(g,[[x+7,121],[x+24,121]],0x718477,2);
  }
  g.poly([897,319,680,345,811,456,960,464,960,395]).fill({color:0xead8a3,alpha:.22});
}

export function support(g:Graphics,x:number,y:number,width:number,color:number) {
  g.ellipse(x+width/2+12,480,width*.61,12).fill({color:0x42534c,alpha:.27});
  g.rect(x+14,y+11,14,470-y).fill(0x405e60);
  g.rect(x+width-27,y+11,15,470-y).fill(0x405e60);
  g.poly([x+20,458,x+width-21,458,x+width-15,447,x+27,447]).fill(0x76908a);
  g.poly([x,y,x+13,y-12,x+width+13,y-12,x+width,y]).fill(color).stroke({color:ink,width:1.9});
  g.rect(x,y,width,15).fill(0x866950).stroke({color:ink,width:1.9});
  g.poly([x+width,y,x+width+13,y-12,x+width+13,y+1,x+width,y+15]).fill(0x6d5947);
  line(g,[[x+8,y+5],[x+width-8,y+5]],0xc5a77e,1);
  for(const offset of [9,width-9])g.circle(x+offset,y+9,2.35).fill(0x534a42);
}

function body(g:Graphics,pose:ReturnType<typeof caseTransferPose>) {
  const [x,y]=pose.shoulder, lean=(x-313)*.49;
  g.ellipse(275,488,83,15).fill({color:0x384f45,alpha:.32});
  g.moveTo(244,366).lineTo(276+lean*.64,348).lineTo(291,418).lineTo(277,476)
    .lineTo(247,475).lineTo(252,424).closePath().fill(0x435c5d).stroke({color:ink,width:2.9});
  g.moveTo(276,357).lineTo(312+lean*.46,354).lineTo(320,421).lineTo(312,479)
    .lineTo(281,479).lineTo(281,427).closePath().fill(0x586e6b).stroke({color:ink,width:2.9});
  g.roundRect(235,472,47,13,5).fill(0x31464b);
  g.roundRect(276,475,53,13,5).fill(0x2d4346);
  line(g,[[239,484],[273,484]],0x9d987c,1.3);
  line(g,[[281,487],[321,487]],0x9d987c,1.3);

  g.moveTo(x-43,y-12).quadraticCurveTo(x-53,y+14,252+lean,y+56)
    .lineTo(242+lean,y+91).quadraticCurveTo(233+lean,y+94,230+lean,y+86)
    .quadraticCurveTo(233+lean,y+59,238+lean,y+35)
    .quadraticCurveTo(x-56,y+2,x-43,y-12).closePath().fill(0xa98250).stroke({color:ink,width:2.5});
  g.roundRect(228+lean,y+81,16,22,6).fill(0x4d736a).stroke({color:ink,width:2});
  g.moveTo(x-25,y-24).bezierCurveTo(x-60,y-15,x-56,y+57,244+lean*.72,358)
    .quadraticCurveTo(282+lean*.7,381,319+lean*.8,358)
    .bezierCurveTo(x-7,y+67,x+21,y+30,x+9,y-9).closePath().fill(0xd2a057).stroke({color:ink,width:3});
  g.moveTo(x-44,y+8).quadraticCurveTo(x-13,y+30,x+11,y+20).lineTo(311+lean*.7,354)
    .quadraticCurveTo(272+lean*.7,367,248+lean*.72,350).closePath().fill(0x52736b).stroke({color:ink,width:2});
  line(g,[[x-46,y-17],[x-29,y+27],[x-29,y+63]],0x345752,7);
  g.circle(x-29,y+31,3.8).fill(0xd6c18d);
  g.roundRect(x-36,y+58,30,17,3).fill(0x65887b).stroke({color:0x36554e,width:1.5});
  g.rect(x-31,y+60,14,3).fill(0xd2be87);
  line(g,[[x-5,y+69],[x-9,y+91]],0x8cad93,1.25);
  g.roundRect(x-26,y-40,25,24,7).fill(0xb67853).stroke({color:ink,width:2.5});
  const hx=x-10,hy=y-69;
  g.moveTo(hx-31,hy-19).bezierCurveTo(hx-44,hy+12,hx-23,hy+35,hx+4,hy+35)
    .quadraticCurveTo(hx+23,hy+35,hx+29,hy+19).lineTo(hx+39,hy+12)
    .quadraticCurveTo(hx+43,hy+6,hx+32,hy+1).bezierCurveTo(hx+31,hy-34,hx-13,hy-42,hx-31,hy-19)
    .closePath().fill(0xc88b60).stroke({color:ink,width:2.8});
  g.ellipse(hx-25,hy+10,7,9).fill(0xb47652).stroke({color:ink,width:1.8});
  g.moveTo(hx-38,hy-10).quadraticCurveTo(hx-45,hy-40,hx-9,hy-49)
    .quadraticCurveTo(hx+22,hy-54,hx+34,hy-28).lineTo(hx+40,hy-23)
    .lineTo(hx+45,hy-24).quadraticCurveTo(hx+54,hy-17,hx+46,hy-13)
    .quadraticCurveTo(hx+6,hy-19,hx-35,hy-4).closePath().fill(0x557c70).stroke({color:ink,width:2.7});
  line(g,[[hx-31,hy-22],[hx-16,hy-37],[hx+10,hy-37],[hx+25,hy-30]],0x90a990,2.6,.88);
  line(g,[[hx-30,hy-2],[hx+16,hy-2]],0x364f4d,5);
  g.roundRect(hx+8,hy-12,26,19,4).fill(0xc1bd91).stroke({color:ink,width:2.4});
  g.roundRect(hx+12,hy-8,20,11,3).fill(0x8ba9a0);
  g.circle(hx+26,hy-3,2.7).fill(0x334f4c);
  line(g,[[hx+18,hy+21],[hx+28,hy+20]],0x754f45,1.5);
}

export function brassCase(g:Graphics,base:Point2) {
  const [x,y]=base;
  g.roundRect(x-48,y-54,96,54,5).fill(0xa67946).stroke({color:ink,width:2.4});
  g.poly([x-47,y-53,x-36,y-63,x+51,y-63,x+48,y-53]).fill(0xddba75).stroke({color:ink,width:2.1});
  g.poly([x+48,y-53,x+51,y-63,x+60,y-54,x+60,y-12,x+48,y-1]).fill(0x785f43).stroke({color:ink,width:2.1});
  g.roundRect(x-39,y-47,77,39,3).fill(0xc9a568).stroke({color:0x795b42,width:1.5});
  g.roundRect(x-23,y-38,46,19,4).fill(0x737d68).stroke({color:0x4c5c53,width:1.4});
  line(g,[[x-13,y-29],[x+12,y-29]],0xddd2a7,1.35);
  for(const offset of [-29,30]) {
    g.rect(x+offset-3,y-53,6,14).fill(0x5d6656);
    g.rect(x+offset-2,y-49,4,5).fill(0xd8bd83);
  }
  for(const offset of [-33,33])g.circle(x+offset,y-13,2.2).fill(0x7e644a);
  line(g,[[x-18,y-61],[x-18,y-69],[x+18,y-69],[x+18,y-61]],0x364b48,6.8);
  line(g,[[x-15,y-69],[x+15,y-69]],0x9c9b76,2.2);
}

function foregroundArm(g:Graphics,pose:ReturnType<typeof caseTransferPose>) {
  const {shoulder,elbow,wrist,grip}=pose;
  line(g,[shoulder,elbow],ink,31);
  line(g,[shoulder,elbow],0xca9650,26);
  line(g,[elbow,wrist],ink,25);
  line(g,[elbow,wrist],0xdaac64,20);
  line(g,[[elbow[0]+2,elbow[1]-5],[wrist[0]-1,wrist[1]-4]],0xe5bc77,2.2);
  const [x,y]=wrist;
  g.roundRect(x-10,y-12,16,24,5).fill(0x355d59).stroke({color:ink,width:2.5});
  line(g,[[x-5,y-8],[x-5,y+8]],0x8aa798,1.8);
  const curl=mix(-4,14,grip);
  g.moveTo(x-1,y-9).quadraticCurveTo(x+10,y-12,x+21,y-10)
    .quadraticCurveTo(x+35,y-10,x+36,y-4).lineTo(x+34,y+curl)
    .quadraticCurveTo(x+32,y+curl+6,x+26,y+curl+3).lineTo(x+23,y+mix(1,10,grip))
    .quadraticCurveTo(x+14,y+12,x+6,y+9).lineTo(x-1,y+8).closePath()
    .fill(0x73968a).stroke({color:ink,width:2.6});
  g.moveTo(x+7,y+5).quadraticCurveTo(x+19,y+1,x+21,y+8+grip*4)
    .quadraticCurveTo(x+17,y+14+grip*4,x+11,y+12).stroke({color:0x385c57,width:3.2,cap:'round'});
  line(g,[[x+27,y-4],[x+28,y+4+grip*3]],0x4b7068,1.2);
}

interface Drawing {background:Graphics; action:Graphics}
export const caseTransferScene:SceneDefinition<ReturnType<typeof caseTransferPose>,Drawing>={
  settings:caseTransferSettings,pose:caseTransferPose,
  createDrawing(root) {
    const background=root.addChild(new Graphics()),action=root.addChild(new Graphics());
    for(const layer of [background,action]) {
      layer.scale.set(1.13);
      layer.position.set(-53,-48);
    }
    room(background);
    support(background,345,start[1],123,0xd1ad7e);
    support(background,461,end[1],180,0xbb996c);
    return {background,action};
  },
  draw({action:g},pose) {
    g.clear();
    body(g,pose);
    const supportY=pose.object[0]<461?start[1]:end[1];
    const shadow=.18*(1-Math.min(1,(supportY-pose.object[1])/64));
    g.ellipse(pose.object[0]+6,supportY-3,35,3).fill({color:0x344c44,alpha:shadow});
    brassCase(g,pose.object);
    foregroundArm(g,pose);
  },
};
