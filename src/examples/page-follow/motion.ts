import {createLook,eyelidOpen} from '../../core/attention';
import {cameraView,createCameraTrack,dolly,followTarget,zoom,type CameraKey,type CameraPose} from '../../core/camera';
import {rotatePoint,type Point2} from '../../core/spatial';
import {mix,tween} from '../../core/time';
import {pageMotion,pageMarkers,type PagePose} from '../last-page/motion';
import {pageFollowSettings as settings} from './settings';

const base=pageMotion(),fps=settings.fps,cuts=pageMarkers().frames;
const stage:CameraPose={position:[640,-335,-1200],target:[640,-335,0],focal:1200};
function key(frame:number,x:number,y:number,size:number,optical=false):CameraKey{
  const p={...stage,position:[x,-y,-1200] as [number,number,number],target:[x,-y,0] as [number,number,number]};
  return {...(optical?zoom(p,1200*size):dolly(p,1200*(1-1/size))),time:frame/fps};
}
const setups={
  room:createCameraTrack([
    key(0,640,332,1),key(88,628,314,1.064),
    key(cuts.raise,630,313,1.046),key(216,640,311,1.045),
    key(257,669,315,1.005),key(291,613,307,1.051),
    key(cuts.room,598,301,1.05),key(419,640,322,1),
  ]),
  crack:createCameraTrack([key(cuts.insert,905,508,2.13,true),key(128,905,505,2.37,true)]),
  eyes:createCameraTrack([key(cuts.eyes,534,201,1.87,true),key(165,534,195,2.07,true)]),
  visitor:createCameraTrack([
    key(cuts.visitor,493,320,2.01),key(cuts.land,477,449,2.06),
    key(cuts.land+6,477,449,2.06),key(cuts.room-1,478,346,1.52),
  ]),
};
const look=createLook({
  start:109/fps,eyeLead:3/fps,headDelay:3/fps,bodyDelay:6/fps,
  duration:12/fps,prepare:3/fps,settle:.35,distance:186,
  origin:[0,0],target:t=>{
    const {fly,face,headTilt}=base(t);
    return rotatePoint([fly[0]-face[0]-37,fly[1]-face[1]-15],-headTilt);
  },
  limits:{eyes:[.84,.73],head:[.46,.34],body:[.18,.135]},
  release:{at:352/fps,duration:15/fps},
});
function aim(t:number,p:PagePose){
  const {direction,head,body}=look(t);
  const blend=tween(p.f,106,114)-tween(p.f,351,366);
  const blink=eyelidOpen(t,{start:151/fps,close:2/fps,hold:1/fps,open:4/fps});
  // Let the eyes lead instead of closing when the insect crosses the moon.
  const open=p.f>148&&p.f<161?blink:p.f>236&&p.f<249?1:p.eyeOpen;
  const face:Point2=[p.face[0]+11*body[0],p.face[1]+15*body[1]];
  const arc=tween(p.f,229,244)-tween(p.f,277,296);
  const upward=Math.max(-1,Math.min(1,direction[1]*(1+2.4*arc)));
  return {face,eyeOpen:open,headTilt:p.headTilt+.26*head[1]-.087*arc,
    eyeX:mix(p.eyeX,8.3*direction[0],blend),eyeY:mix(p.eyeY,7.5*upward,blend)};
}
export function pageFollow(t:number){
  const p=base(t);
  const {shot:name}=p;
  if(name!=='room'&&name!=='eyes'&&name!=='crack'&&name!=='visitor')throw new Error('Unknown page shot '+name);
  const shot=setups[name](t);
  const camera=p.shot==='visitor'?followTarget(shot,t,s=>{
    const {fly}=base(s);
    // Aim partway to the visitor while retaining both the cuff and the hand.
    return [mix(shot.target[0],fly[0],.19),mix(shot.target[1],-fly[1],.14),0];
  },2/fps):shot;
  // Translate the two-dimensional frame parallel to the subject, like the rostrum camera.
  const [x,y]=camera.target;
  const view=cameraView({...camera,position:[x,y,camera.position[2]]},[640,360]);
  const z=545;
  const ratio=view.scaleAt([640,-360,z])*(1200+z)/1200;
  const distance=view.project([640,-360,z]);
  return {page:{...p,...aim(t,p),centreX:x,centreY:-y,zoom:view.scaleAt([x,y,0])},
    view,background:{ratio,distance}};
}
