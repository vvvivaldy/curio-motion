import {Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {createGripDrawing, drawGripDrawing, gripPose, setGripView} from './grip-scene';
import {createRoomArt} from './room-art';
import {roomCamera, roomPlanCounts, type RoomPlanCount} from './room-perspective';
import {bookbinderRoomMatrixSettings, bookbinderRoomSettings} from './room-settings';

function createRoomDrawing(root:Container,count:RoomPlanCount) {
  const layer=new Container();
  root.addChild(layer);
  const actionHost=new Container();
  const grip=createGripDrawing(actionHost,true,false);
  setGripView(grip.view,1,[480,270]);
  const project=createRoomArt(layer,count,parent=>parent.addChild(actionHost));
  return {layer,grip,project};
}

function setup(root:Container,counts:readonly RoomPlanCount[]) {
  return counts.map(count=>createRoomDrawing(root,count));
}

export function roomPose(time:number,matrix:boolean) {
  const {fps,durationInFrames}=bookbinderRoomSettings;
  // Keep grip ownership boundaries on the same integer frames in every segment.
  const frame=Math.round(time*fps);
  const index=matrix?Math.min(roomPlanCounts.length-1,Math.floor(frame/durationInFrames)):0;
  const actionTime=(frame-index*durationInFrames)/fps;
  return {index,grip:gripPose(actionTime),camera:roomCamera(actionTime)};
}

function createRoomScene(matrix:boolean):SceneDefinition<ReturnType<typeof roomPose>,ReturnType<typeof setup>> {
  return {
    settings:matrix?bookbinderRoomMatrixSettings:bookbinderRoomSettings,
    pose:time=>roomPose(time,matrix),
    createDrawing:root=>setup(root,matrix?roomPlanCounts:[10]),
    draw:(variants,pose)=>{
      variants.forEach(({layer},index)=>{layer.visible=index===pose.index;});
      const {grip,project}=variants[pose.index];
      project(pose.camera.x);
      drawGripDrawing(grip,pose.grip,true);
    },
  };
}

export const bookbinderRoomScene=createRoomScene(false);
export const bookbinderRoomMatrixScene=createRoomScene(true);
