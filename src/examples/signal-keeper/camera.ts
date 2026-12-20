import {cameraView,createCameraTrack,dolly,orbit,followTarget,shakeCamera,zoom,type CameraPose,type CameraView} from '../../core/camera';
import {add3,scale3} from '../../core/frame3';
import {tween} from '../../core/time';
import type {Vec3} from '../../core/spatial';
import {keeperReaction,type KeeperPose} from './reaction';

const wide:CameraPose={position:[0,0,-900],target:[0,0,0],focal:900};
const push=dolly(wide,93);
const focal=zoom(wide,900*900/(900-93));
const track=(shot:CameraPose)=>createCameraTrack([
  {...wide,time:.22},
  {...shot,time:1.29,position:[-64,19,shot.position[2]],target:[-64,19,0]},
  {...shot,time:1.84,position:[-64,19,shot.position[2]],target:[-64,19,0]},
  {...wide,time:2.94},
]);
const tracks=[track(push),track(focal),track(dolly(wide,89))];
export function harborCamera(p:KeeperPose){
  const {time,t,index}=p;
  const move=tracks[index](t);
  if(index<2)return move;
  const amount=tween(t,.29,1.18)-tween(t,1.63,2.84);
  const around=orbit(move,-.063*amount);
  const follow=followTarget(around,time,s=>{
    const [x,y]=keeperReaction(Math.max(6,s)).head;
    return add3(move.target,scale3([x-477,260-y,0],.24*amount));
  },.16);
  return shakeCamera(follow,t,{start:.69,duration:.39,seed:124,frequencyHz:11,amplitude:[2.5,1.35]});
}
export function harborView(p:KeeperPose){return cameraView(harborCamera(p),[640,360])}

/** Cards face the camera. The reference scale is one for every layer in the wide shot. */
export function card(view:CameraView,z:number){
  const center:Vec3=[0,0,z];
  const factor=(900+z)/900;
  const position=view.project(center);
  const scale=view.scaleAt(center)*factor;
  const [right,up]=[view.frame.x,view.frame.y];
  const world=(x:number,y:number)=>add3(center,add3(
    scale3(right,(x-640)*factor),scale3(up,(360-y)*factor)));
  return {position,scale,world};
}
/** Conservative landmarks in the rotated portrait, including crown and brim. */
export function keeperBoundary(view:CameraView,p:KeeperPose){
  const front=card(view,0),c=Math.cos(p.tilt),s=Math.sin(p.tilt);
  const outline=[[-168,-25],[-117,-140],[-24,-173],[77,-181],[126,-145],
    [168,-88],[158,36],[93,129],[-87,129],[-158,54]];
  return outline.map(([x,y])=>front.world(p.head[0]+c*x-s*y,p.head[1]+s*x+c*y));
}
