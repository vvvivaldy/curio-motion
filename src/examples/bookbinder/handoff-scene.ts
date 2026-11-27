import {Container,Graphics} from 'pixi.js';
import {localPoint,transformPoint,type Vec3} from '../../core/spatial';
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
    rightFront=new Graphics(),leftArm=new Graphics(),leftContact=new Graphics(),contactMask=new Graphics(),
    atlas=new Container();
  for(const layer of [actor,rightSleeve]) {
    layer.position.set(...handoffArtist.origin);
    layer.scale.set(handoffArtist.scale);
  }
  addAtlasVolume(atlas,true);
  const cover=makeAtlasCover(atlas,true);
  cover.book.position.set(0,0);
  cover.ribbon.x=7;
  action.addChild(leftArm,actor,rightRear,atlas,leftContact,contactMask,rightFront,rightSleeve);
  leftContact.mask=contactMask;
  return {actor,rightSleeve,rightRear,rightFront,leftArm,leftContact,contactMask,atlas,paint:createRoomCameraArt(root,action)};
}

export const bookbinderHandoffScene:SceneDefinition<ReturnType<typeof handoffPose>,ReturnType<typeof createDrawing>>={
  settings:bookbinderHandoffSettings,pose:handoffPose,createDrawing,
  draw({actor,rightSleeve,rightRear,rightFront,leftArm,leftContact,contactMask,atlas,paint},pose) {
    paint(camera,{boots,atlas:pose.atlas.origin});
    atlas.position.set(...pose.atlas.origin);
    atlas.rotation=pose.atlas.angle;
    atlas.scale.set(pose.atlas.scale);
    drawArtist(actor.clear(),pose.artist,rightSleeve.clear(),true);
    drawRearThumb(rightRear.clear(),pose.right,pose.rightPads.rearThumb);
    const shoulder=transformPoint(pose.leftArm.shoulder,handoffArtist);
    const elbow=transformPoint(pose.leftArm.elbow,handoffArtist);
    drawLeftSupportHand(leftArm.clear(),pose.left,pose.leftHand,shoulder,elbow);
    // The far forearm stays behind the body and book. Only fingers curling
    // onto the front board can cover its lower edge.
    contactMask.clear();
    leftContact.clear();
    if(pose.leftClosed>0){
      contactMask.poly([[-21.5,-12],[27,-12],[27,.65],[-21.5,.65]]
        .flatMap(([x,y])=>localPoint([x,y],pose.atlas))).fill(0xffffff);
      drawLeftSupportHand(leftContact,pose.left,pose.leftHand,shoulder,elbow);
    }
    drawForearm(rightFront.clear(),transformPoint(pose.rightArm.shoulder,handoffArtist),
      transformPoint(pose.rightArm.elbow,handoffArtist),pose.right,pose.rightPads,true);
  },
};
