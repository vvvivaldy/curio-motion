import {Container,Graphics} from 'pixi.js';
import {localPoint,transformPoint,type LocalFrame2D,type Point2,type Vec3} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {drawArtist} from './artist';
import {addAtlasVolume,drawForearm,drawRearThumb} from './grip-art';
import {handoffArtist,handoffPose} from './handoff-motion';
import {createRoomCameraArt} from './room-art';
import {ground} from './room-perspective';
import {bookbinderHandoffSettings} from './handoff-settings';
import {makeAtlasCover} from './workshop';

const camera={x:-41,z:-758,focal:1375,yaw:0} as const;
const boots:Vec3[]=[[-108,ground,0],[-79,ground,0]];
const skin=0xc88260,ink=0x302728;

function supportHand(g:Graphics,frame:LocalFrame2D,tips:Point2[]) {
  const p=(x:number,y:number)=>localPoint([x,y],frame);
  g.moveTo(...p(-3,-4.2)).quadraticCurveTo(...p(6,-6),...p(13,-5));
  for(const [index,[x,y]] of tips.entries()){
    const next=tips[index+1];
    g.quadraticCurveTo(...p(x-3.9,y+4),...p(x-3.05,y+.6))
      .quadraticCurveTo(...p(x-2.7,y-2.8),...p(x+.2,y-2.6))
      .quadraticCurveTo(...p(x+3.12,y-2.7),...p(x+3.12,y+.5));
    if(next) g.quadraticCurveTo(...p(x+3.4,y+4.9),...p((x+next[0])*.5,(y+next[1])*.5+4));
  }
  const [endX,endY]=tips.at(-1)!;
  g.quadraticCurveTo(...p(endX+4,endY+5),...p(endX-.4,endY+8))
    .bezierCurveTo(...p(endX-8,6.2),...p(22,9.6),...p(13,8.1))
    .quadraticCurveTo(...p(5,6),...p(-3,4.7))
    .quadraticCurveTo(...p(-5.2,.6),...p(-3,-4.2))
    .closePath().fill(skin).stroke({color:ink,width:1.55,join:'round'});
  g.moveTo(...p(4,2)).quadraticCurveTo(...p(13,6.1),...p(22,5.6))
    .stroke({color:0xe0a47d,width:1.14,cap:'round'});
  for (const [x,y] of tips) {
    g.moveTo(...p(x-1.5,y+.65)).quadraticCurveTo(...p(x,y-1),...p(x+1.4,y+.15))
      .stroke({color:0xe6aa83,width:.79,cap:'round'});
  }
}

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
    supportHand(leftHand.clear(),pose.left,pose.leftPads);
    drawForearm(rightFront.clear(),transformPoint(pose.rightArm.shoulder,handoffArtist),
      transformPoint(pose.rightArm.elbow,handoffArtist),pose.right,pose.rightPads,true);
  },
};
