import {Container,Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {createGripDrawing,drawGripDrawing,gripPose,setGripView} from './grip-scene';
import {createRoomCameraArt} from './room-art';
import {attachRoomPan} from './room-pan';
import {sideStepDrawing,sideStepPose,stepCameraOverscan} from './room-step-motion';
import {bookbinderRoomStepSettings} from './room-step-settings';

const atlas=gripPose(0);
function createDrawing(root:Container) {
  const room=new Container(),action=new Container(),body=new Graphics();
  root.addChild(room);
  const grip=createGripDrawing(action,true,false);
  setGripView(grip.view,1,[480,270]);
  for(const layer of [grip.actor,grip.rearThumb,grip.forearm,grip.sleeve]) layer.visible=false;
  drawGripDrawing(grip,atlas,true);
  return {body,paint:createRoomCameraArt(room,action,body),pan:attachRoomPan(room,stepCameraOverscan)};
}

export const bookbinderRoomStepScene:SceneDefinition<ReturnType<typeof sideStepPose>,ReturnType<typeof createDrawing>>={
  settings:bookbinderRoomStepSettings,
  pose:sideStepPose,
  createDrawing,
  draw({body,paint,pan},pose){
    const {origin,scale,artist}=sideStepDrawing(pose);
    const boots=Object.values(pose.feet).filter(foot=>foot.planted).map(foot=>foot.sole);
    paint(pose.camera,{boots,atlas:atlas.atlas.origin});
    pan(pose.camera);
    body.clear();
    body.position.set(...origin);
    body.scale.set(scale);
    drawArtist(body,artist,undefined,true);
  },
};
