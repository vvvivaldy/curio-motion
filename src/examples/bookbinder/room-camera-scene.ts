import {Container, Graphics} from 'pixi.js';
import type {Point2, Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {studioCamera} from './floor';
import {createGripDrawing, drawGripDrawing, gripPose, setGripView} from './grip-scene';
import {createRoomCameraArt, deskRange} from './room-art';
import {cameraForGrip, cameraForTrial, cameraForWalk, lensTrials, projectAligned, type RoomLens} from './room-camera';
import {attachRoomPan} from './room-pan';
import {lensTrialFrames, roomCameraSettings, roomLensTrialSettings, roomWalkSettings} from './room-camera-settings';
import {ground} from './room-perspective';
import {studioPose} from './scene';

const standingGrip=gripPose(0);
const standingBoots:Vec3[]=[[-105,ground,0],[-77,ground,0]];
type RoomGrip=ReturnType<typeof gripPose>;

function drawing(root:Container,walking=false,pan=true) {
  const scene=new Container(), action=new Container();
  root.addChild(scene);
  const grip=createGripDrawing(action,true,false);
  setGripView(grip.view,1,[480,270]);
  const walker=walking?new Graphics():undefined;
  const paint=createRoomCameraArt(scene,action,walker);
  const setPan=pan?attachRoomPan(scene):undefined;
  return {grip,walker,paint,setPan};
}

function drawGripShot(target:ReturnType<typeof drawing>,pose:{camera:RoomLens;grip:RoomGrip}) {
  target.paint(pose.camera,{boots:standingBoots,atlas:pose.grip.atlas.origin});
  target.setPan?.(pose.camera);
  drawGripDrawing(target.grip,pose.grip,true);
}

export function gripCameraPose(time:number) {
  return {camera:cameraForGrip(time),grip:gripPose(time)};
}

export function trialCameraPose(time:number) {
  const frame=Math.round(time*roomCameraSettings.fps);
  const index=Math.floor(frame/lensTrialFrames);
  const local=(frame-index*lensTrialFrames)/roomCameraSettings.fps;
  return {camera:cameraForTrial(local,lensTrials[index]),grip:gripPose(84/roomCameraSettings.fps)};
}

export function walkCameraPose(time:number) {
  const walk=studioPose(time);
  const z=88-166*Math.cos(walk.sample.heading);
  const x=walk.x-480+24;
  return {camera:cameraForWalk(time),walk,x,z,behind:z>deskRange.back};
}

export function roomWalkLayout({camera,walk,x,z}:ReturnType<typeof walkCameraPose>) {
  const actor=walk.artist;
  const scale=camera.focal/(z-camera.z)*studioCamera.scale;
  const origin=projectAligned([x,ground-(walk.y-walk.pelvisGroundY),z],camera);
  const boots:Vec3[]=[];
  const groundLeg=(leg:typeof actor.nearLeg,footFloor:number)=>{
    const footZ=z-leg.footDepth*3.2;
    const toWorld=(local:Point2,depth:number):Vec3=>[
      x+local[0]*studioCamera.scale,ground-(walk.y+local[1]*studioCamera.scale-footFloor),depth,
    ];
    const projected=(point:Vec3):Point2=>{
      const [sx,sy]=projectAligned(point,camera);
      return [(sx-origin[0])/scale,(sy-origin[1])/scale];
    };
    const ankle=toWorld(leg.ankle,footZ);
    const foot:Vec3=[ankle[0]+actor.facing*9,ground,footZ];
    if(leg.contact!=='air') boots.push(foot);
    const knee=projected(toWorld(leg.knee,(footZ+z)/2));
    return {leg:{...leg,knee,ankle:projected(ankle)},foot};
  };
  const nearLeg=groundLeg(actor.nearLeg,walk.nearGroundY);
  const farLeg=groundLeg(actor.farLeg,walk.farGroundY);
  return {origin,scale,boots,floor:[nearLeg.foot,farLeg.foot] as const,
    actor:{...actor,nearLeg:nearLeg.leg,farLeg:farLeg.leg}};
}

function drawWalkShot(target:ReturnType<typeof drawing>,pose:ReturnType<typeof walkCameraPose>) {
  const {camera,behind}=pose;
  const {origin,scale,boots,actor}=roomWalkLayout(pose);
  const walker=target.walker!;
  walker.clear();
  walker.position.set(...origin);
  walker.scale.set(scale);
  drawArtist(walker,actor,undefined,true);
  const still=standingGrip;
  target.paint(camera,{boots,atlas:still.atlas.origin},behind);
  target.setPan?.(camera);
  target.grip.actor.visible=false;
  target.grip.forearm.visible=false;
  target.grip.rearThumb.visible=false;
  target.grip.sleeve.visible=false;
  drawGripDrawing(target.grip,still,true);
}

export const bookbinderRoomCameraScene:SceneDefinition<ReturnType<typeof gripCameraPose>,ReturnType<typeof drawing>>={
  settings:roomCameraSettings,pose:gripCameraPose,createDrawing:root=>drawing(root),draw:drawGripShot,
};
export const bookbinderRoomLensTrialsScene:SceneDefinition<ReturnType<typeof trialCameraPose>,ReturnType<typeof drawing>>={
  settings:roomLensTrialSettings,pose:trialCameraPose,createDrawing:root=>drawing(root,false,false),draw:drawGripShot,
};
export const bookbinderRoomWalkScene:SceneDefinition<ReturnType<typeof walkCameraPose>,ReturnType<typeof drawing>>={
  settings:roomWalkSettings,pose:walkCameraPose,createDrawing:root=>drawing(root,true),draw:drawWalkShot,
};
