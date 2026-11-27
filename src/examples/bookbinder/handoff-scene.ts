import {Container,Graphics} from 'pixi.js';
import {transformPoint,type Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {addAtlasVolume,drawForearm,drawRearThumb} from './grip-art';
import {handoffArtist,handoffPose} from './handoff-motion';
import {drawLeftSupportHand} from './handoff-hand';
import {createRoomCameraArt} from './room-art';
import {ground} from './room-perspective';
import {bookbinderHandoffSettings} from './handoff-settings';
import {makeAtlasCover} from './workshop';

const camera={x:-41,z:-758,focal:1375,yaw:0} as const;
const boots:Vec3[]=[[-108,ground,0],[-79,ground,0]];
function createDrawing(root:Container) {
  const action=new Container();
  const actor=new Graphics(),rightSleeve=new Graphics(),rightRear=new Graphics(),
    rightFront=new Graphics(),leftHand=new Graphics(),atlas=new Container();
  for(const layer of [actor,rightSleeve]) {
    layer.position.set(...handoffArtist.origin);
    layer.scale.set(handoffArtist.scale);
  }
  addAtlasVolume(atlas,true);
  const cover=makeAtlasCover(atlas,true);
  cover.book.position.set(0,0);
  cover.ribbon.x=7;
  action.addChild(actor,rightRear,atlas,leftHand,rightFront,rightSleeve);
  return {actor,rightSleeve,rightRear,rightFront,leftHand,atlas,paint:createRoomCameraArt(root,action)};
}

export const bookbinderHandoffScene:SceneDefinition<ReturnType<typeof handoffPose>,ReturnType<typeof createDrawing>>={
  settings:bookbinderHandoffSettings,pose:handoffPose,createDrawing,
  draw({actor,rightSleeve,rightRear,rightFront,leftHand,atlas,paint},pose) {
    paint(camera,{boots,atlas:pose.atlas.origin});
    atlas.position.set(...pose.atlas.origin);
    atlas.rotation=pose.atlas.angle;
    atlas.scale.set(pose.atlas.scale);
    drawArtist(actor.clear(),pose.artist,rightSleeve.clear(),true);
    drawRearThumb(rightRear.clear(),pose.right,pose.rightPads.rearThumb);
    drawLeftSupportHand(leftHand.clear(),pose.left,pose.leftHand,
      transformPoint(pose.leftArm.elbow,handoffArtist));
    drawForearm(rightFront.clear(),transformPoint(pose.rightArm.shoulder,handoffArtist),
      transformPoint(pose.rightArm.elbow,handoffArtist),pose.right,pose.rightPads,true);
  },
};
