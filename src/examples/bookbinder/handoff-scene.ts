import {Container,Graphics} from 'pixi.js';
import {localPoint,transformPoint,type Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {addAtlasVolume,drawForearm,drawRearThumb} from './grip-art';
import {handoffArtist,handoffPose} from './handoff-motion';
import {drawLeftSupportHand} from './handoff-hand';
import {createRoomCameraArt} from './room-art';
import {cameraForWorkshop,type RoomLens} from './room-camera';
import {attachRoomPan} from './room-pan';
import {ground} from './room-perspective';
import {bookbinderHandoffSettings} from './handoff-settings';
import {makeAtlasCover} from './workshop';

const camera={x:-41,z:-758,focal:1375,yaw:0} as const;
const boots:Vec3[]=[[-108,ground,0],[-79,ground,0]];
function createDrawing(root:Container,finish=false) {
  const scene=finish?root.addChild(new Container()):root;
  const action=new Container();
  const actor=new Graphics(),rightSleeve=new Graphics(),rightRear=new Graphics(),
    rightFront=new Graphics(),leftArm=new Graphics(),leftContact=new Graphics(),contactMask=new Graphics(),
    atlas=new Container();
  for(const layer of [actor,rightSleeve]) {
    layer.position.set(...handoffArtist.origin);
    layer.scale.set(handoffArtist.scale);
  }
  addAtlasVolume(atlas,true,finish);
  const cover=makeAtlasCover(atlas,true,finish);
  cover.book.position.set(0,0);
  cover.ribbon.x=7;
  action.addChild(leftArm,actor,rightRear,atlas,leftContact,contactMask,rightFront,rightSleeve);
  leftContact.mask=contactMask;
  return {actor,rightSleeve,rightRear,rightFront,leftArm,leftContact,contactMask,atlas,paint:createRoomCameraArt(scene,action,undefined,finish),pan:finish?attachRoomPan(scene):undefined};
}

type HandoffDrawing=ReturnType<typeof createDrawing>;
type HandoffPose=ReturnType<typeof handoffPose>;

function drawHandoff(drawing:HandoffDrawing,pose:HandoffPose,lens:RoomLens,finish=false){
  const {actor,rightSleeve,rightRear,rightFront,leftArm,leftContact,contactMask,atlas,paint,pan}=drawing;
  paint(lens,{boots,atlas:pose.atlas.origin});
  pan?.(lens);
  atlas.position.set(...pose.atlas.origin);
  atlas.rotation=pose.atlas.angle;
  atlas.scale.set(pose.atlas.scale);
  drawArtist(actor.clear(),pose.artist,rightSleeve.clear(),finish?'workshop':true);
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
}

export const bookbinderHandoffScene:SceneDefinition<HandoffPose,HandoffDrawing>={
  settings:bookbinderHandoffSettings,pose:handoffPose,createDrawing,
  draw:(drawing,pose)=>drawHandoff(drawing,pose,camera),
};

export const bookbinderWorkshopFinishScene:SceneDefinition<HandoffPose,HandoffDrawing>={
  settings:bookbinderHandoffSettings,pose:handoffPose,
  createDrawing:root=>createDrawing(root,true),
  draw:(drawing,pose,{time})=>drawHandoff(drawing,pose,cameraForWorkshop(time),true),
};
