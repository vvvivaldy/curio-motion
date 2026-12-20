import type {Vec3,Point2} from '../../core/spatial';
import {composeFrame3,yawFrame3,pointInFrame3} from '../../core/frame3';
import {projectPerspective,type PerspectiveCamera} from '../../core/perspective';
import {mix,tween,clamp} from '../../core/time';
import {eventFrames,contactFrames,resolveMarkers} from '../../core/events';
import {lastPageSettings as settings} from './settings';

// Try 4. The upper hand, glance, taps and contact checks move together.
// The warning, flight and last chord have their own time.
export const handoverDelay=0;
export function pageMarkers(delay=0){
 if(!Number.isInteger(delay)||delay<0||delay>5)throw new RangeError('Handover delay must be 0–5 frames');
 return resolveMarkers(settings,[
  {id:'pass',role:'motion',at:78+delay},
  {id:'glance',role:'motion',at:{ref:'pass',offset:-14}},
  {id:'catch',role:'motion',at:{ref:'pass',offset:-6}},
  {id:'release',role:'motion',at:{ref:'pass',offset:6}},
  {id:'tap',role:'sound',at:{ref:'pass'}},
  {id:'contact',role:'check',at:{ref:'pass'}},
  {id:'insert',role:'camera',at:94},
  {id:'glow',role:'motion',at:101},
  {id:'eyes',role:'camera',at:132},
  {id:'raise',role:'motion',at:166},
  {id:'land',role:'motion',at:311},
  {id:'visitor',role:'camera',at:{ref:'land',offset:-19}},
  {id:'room',role:'camera',at:{ref:'land',offset:26}},
  {id:'rest',role:'motion',at:419},
 ]);
}
export function pageEvents(delay=0){
 const {glance,catch:receive,pass,release,glow,raise,land,rest}=pageMarkers(delay).frames;
 return eventFrames(settings,{look:9,reach:19,touch:36,grip:42,lift:54,
   glance,catch:receive,pass,release,fall:90,glow,notice:105,
   brake:109,hover:118,decision:149,raise,clear:200,launch:217,
   arc:265,land,smile:318,lower:360,seat:397,off:408,rest});
}
export function pageChecks(delay=handoverDelay){
 const e=pageEvents(delay);
 return contactFrames(settings,e.touch,e.grip,e.lift,e.catch,pageMarkers(delay).frames.contact,e.release,e.brake,e.launch,e.land,e.seat,e.off);
}
export const width=330,depth=288;
const base=yawFrame3([0,0,0],.46);
const rad=Math.PI/180;
type Knot=readonly [frame:number,value:number,speed?:number];
// A short run of Hermite arcs. Speed is in units per frame and is zero by default.
function arc(f:number,keys:readonly Knot[]){
 if(f<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++){
  const [a,x,v=0]=keys[i-1],[b,y,w=0]=keys[i];
  if(f>b)continue;
  const h=b-a,s=(f-a)/h;
  return mix(x,y,s*s*(3-2*s))+s*(1-s)*h*((1-s)*v-s*w);
 }
 return keys[keys.length-1][1];
}
const blend=(a:Point2,b:Point2,u:number):Point2=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
const pt=(x:number,y:number):Point2=>[x,y];
export const pageMotion=(delay=handoverDelay)=>{
 const e=pageEvents(delay),cuts=pageMarkers(delay).frames;
 return (time:number)=>{
  const f=time*settings.fps;
  const s=(a:number,b:number)=>tween(f,a,b);
  const pulse=(a:number,b:number,c:number)=>s(a,b)-s(b,c);
  const releaseAngle=94;
  const angle=arc(f,[
   [e.lift,164],[e.glance,145,-3.15],[e.catch,114,-3.15],[e.pass,100,-.85],[e.release,releaseAngle,-1.2],
   [e.glow,47,-5.1],[e.brake,10,-3.1],[113,4.35],[e.hover,6.1],
   [e.decision,6.1],[e.raise,9,.7],[e.clear,54,.36],[208,55],
   [e.lower,55],[375,32,-1.95],[391,3.8,-.81],[e.seat,0],[399,.23],[403,0],
  ]);
  const a=angle*rad,c=Math.cos(a),sn=Math.sin(a);
  const lid=composeFrame3(base,{origin:[0,0,0],x:[c,sn,0],y:[-sn,c,0],z:[0,0,1]});
  // A low insert looks into the gap. Recompute the lid, shadow and both
  // anchors in world space with the same pose as the wide master.
  const insert=f>=cuts.insert&&f<cuts.eyes;
  const lens:PerspectiveCamera=insert?{x:395,y:192,z:-1040,focal:1200}:{x:66,y:498,z:-1420,focal:1408};
  const centre:Point2=insert?[1043,329]:[686,55];
  const screen=(q:Vec3)=>projectPerspective(q,lens,centre);
  const book=(x:number,y:number,z:number)=>screen(pointInFrame3(base,[x,y,z]));
  const cover=(x:number,y:number,z:number)=>screen(pointInFrame3(lid,[x,y,z]));

  const approach=s(e.reach,e.touch),grip=s(e.touch,e.grip)-s(e.pass,e.release);
  const lowerHand=s(e.release,e.release+25);
  const catchHand=s(e.glance-9,e.catch);
  const take=s(e.catch,e.pass)-s(e.seat,e.off);
  const strain=pulse(e.grip,e.lift+1,e.pass),speed=pulse(e.fall,109,137);
  const shock=s(e.notice,122)-s(e.decision,177);
  const lean=s(e.look,38)*14+s(e.lift,98)*49+speed*27+shock*14-s(190,243)*21+s(360,e.seat)*41-s(e.seat,e.rest)*25;
  const down=13*pulse(2,35,75)+20*strain+28*speed-15*shock+10*s(e.smile,346)+19*pulse(359,e.seat,e.rest);
  const shoulder=pt(309+lean*.73,371+down*.78);
  const distant=pt(529+lean,350+down);
  const face=pt(415+lean+12*strain-13*shock-16*pulse(282,310,343),194+down-12*shock+16*pulse(273,315,347));
  const bow=.07+.14*s(4,38)-.16*s(e.glance,e.pass)+.18*s(91,106)-.21*shock+
    .1*s(152,178)-.25*pulse(219,262,305)+.14*s(285,314)-.08*s(365,398);
  const rest=pt(521,555);
  const origin=pt(396,531);
  const hold=cover(174,6,-1);
  // Release from the exact last support. A free hand is no longer a child of the cover.
  const releaseA=releaseAngle*rad;
  const releaseAnchor=book(174*Math.cos(releaseA)-6*Math.sin(releaseA),
    174*Math.sin(releaseA)+6*Math.cos(releaseA),-1);
  const lead=blend(origin,hold,approach);
  const leave=blend(hold,releaseAnchor,s(e.release,e.release+1));
  const front=blend(f<=e.pass?lead:leave,rest,lowerHand);
  front[1]-=36*pulse(e.reach,26,e.touch)+12*pulse(e.release,e.release+6,e.release+17);
  front[0]-=36*pulse(e.release,e.release+8,e.release+22);
  const frontWrist=pt(front[0]-73,front[1]+13+24*approach*(1-lowerHand));
  const frontElbow=pt(254+lean*.55+36*s(e.lift,e.pass),504+down*.49-57*pulse(e.lift,e.pass,106)+23*lowerHand);
  const backAnchor=cover(width-9,24,235);
  const back=blend(blend(pt(695,417),backAnchor,catchHand),pt(842,465),s(e.off,e.rest));
  back[0]+=58*pulse(e.glance-9,e.glance-1,e.catch);
  back[1]-=53*pulse(e.glance-9,e.glance-1,e.catch);
  back[1]-=22*pulse(e.off,414,e.rest);
  const backWrist=pt(back[0]-64-12*c,back[1]-45+49*sn-(insert?0:18)*catchHand*(1-sn));
  const backElbow=pt(mix(distant[0],backWrist[0],.44)+22,mix(distant[1],backWrist[1],.54)+52-19*speed-13*s(368,e.seat));
  const eyeOpen=1-Math.max(...[18,63,97,153,242,329,399].map(t=>pulse(t-2,t+1,t+4)));
  const surprise=s(e.notice,e.hover)-s(149,166)+.43*pulse(220,242,293);
  const smile=s(e.smile,340);
  const lit=f<e.glow?0:.24+.76*s(e.glow,111);
  const level=lit*(.72+.28*pulse(114,134,154)+.24*pulse(155,169,186)+.14*s(195,215));
  const cuffAngle=Math.atan2(frontWrist[1]-frontElbow[1],frontWrist[0]-frontElbow[0]);
  const perched=pt(frontWrist[0]-39*Math.cos(cuffAngle)+62*Math.sin(cuffAngle),
                   frontWrist[1]-39*Math.sin(cuffAngle)-62*Math.cos(cuffAngle)-7);
  const inside=book(284,13,39);
  const fly:Point2=f<e.launch?inside:[
    arc(f,[[e.launch,inside[0]],[232,1068,5],[245,1084,-3],[e.arc,878,-10],[279,712,-10],[289,591,-6],[300,516,-11],[308,perched[0]+5,-3],[e.land,perched[0]]]),
    arc(f,[[e.launch,inside[1]],[232,381,-19],[245,171,-10],[256,114],[e.arc,137,3],[280,187,1],[289,210,6],[300,352,17],[308,perched[1]-13,7],[e.land,perched[1]]]),
  ];
  const wake=clamp(s(e.launch-4,e.launch+2)-s(e.land-1,e.land+4));
  const glance=blend(pt(472,499),front,s(e.look,e.touch));
  const focus=blend(blend(glance,backAnchor,s(e.glance,e.catch)),fly,s(e.notice,e.notice+4)-s(353,368));
  const reaction=blend(focus,perched,s(403,e.rest));
  const headTilt=bow-.073*pulse(248,279,309);
  const track=clamp((reaction[0]-face[0]-105)/202);
  const [fx,fy]=reaction;
  const gaze=Math.atan2(fy-face[1]-15,fx-face[0]-37)-headTilt;
  const eyeX=9*Math.cos(gaze),eyeY=8*Math.sin(gaze);
  // Cuts track the cause, then the reaction. Allow quiet holds either side of the change of mind.
  const shot=insert?'crack':f>=cuts.eyes&&f<cuts.raise?'eyes':f>=cuts.visitor&&f<cuts.room?'visitor':'room';
  let zoom=1+.088*s(0,89)+.058*s(152,213)-.14*s(219,253)+.067*s(261,299)-.073*s(343,e.rest);
  let centreX=640+17*s(12,82)+14*pulse(166,215,250),centreY=360+12*s(22,75)+19*pulse(166,210,238);
  if(shot==='crack'){zoom=2.24+.17*s(cuts.insert,cuts.eyes-4);centreX=905;centreY=508;}
  if(shot==='eyes'){zoom=2.03+.16*s(cuts.eyes,cuts.raise-1);centreX=555;centreY=209;}
  if(shot==='visitor'){zoom=2.21-.66*s(cuts.land+3,cuts.room-1);centreX=497;centreY=335+105*s(cuts.visitor,cuts.land-2)-89*s(cuts.land+3,cuts.room-1);}
  return {e,f,angle,c,sn,lid,base,lens,centre,shot,zoom,centreX,centreY,
    grip,approach,lowerHand,take,catchHand,front,frontWrist,frontElbow,back,backWrist,backElbow,
    shoulder,distant,face,lean,down,strain,speed,shock,headTilt,track,eyeX,eyeY,eyeOpen,
    surprise,smile,lit,level,fly,perched,wake};
 };
};
export type PagePose=ReturnType<ReturnType<typeof pageMotion>>;
export function pageProject(p:PagePose,q:Vec3){return projectPerspective(q,p.lens,p.centre);}
