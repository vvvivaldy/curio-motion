import {sampleStep, type Step2D} from '../../core/contacts';
import {solveTwoBone} from '../../core/kinematics';
import type {Point2,Vec3} from '../../core/spatial';
import {clamp,mix,tween} from '../../core/time';
import {createTrajectory} from '../../core/trajectory';
import {bootAnkleHeight, type ArtistLeg, type ArtistPose} from './artist';
import {projectAligned, type RoomLens} from './room-camera';
import {ground,roomFocal} from './room-perspective';

export const roomStepFrames={load:10,leftLift:21,leftLand:35,rightLift:44,rightLand:57,stand:66,orbit:73,stop:150} as const;
const frames=roomStepFrames;
const at=(frame:number)=>frame/24;
const heading=1.30, stride=42, art=1.53;
const across:Vec3=[Math.sin(heading),0,Math.cos(heading)];
const forward:Vec3=[Math.cos(heading),0,-Math.sin(heading)];
const station:Vec3=[-222,ground,-100];
const orbitRadius=944;
export const stepCameraOverscan=122;

function world(lateral:number,height=0,ahead=0):Vec3 {
  return [station[0]+art*(across[0]*lateral+forward[0]*ahead),ground+height*art,
    station[2]+art*(across[2]*lateral+forward[2]*ahead)];
}

type Side='right'|'left';
const steps:Record<Side,Step2D>={
  right:{start:at(frames.rightLift),end:at(frames.rightLand),from:[-16,0],to:[stride-16,0],lift:8.5},
  left:{start:at(frames.leftLift),end:at(frames.leftLand),from:[16,0],to:[stride+16,0],lift:11},
};
const hips=createTrajectory([
  {time:at(frames.load),position:[0,0]},
  {time:at(frames.leftLift),position:[-12,2]},
  {time:at(frames.leftLand),position:[14,9],velocity:[65,9]},
  {time:at(frames.rightLift),position:[43,13],velocity:[7,0]},
  {time:at(frames.rightLand),position:[44,3],velocity:[-5,-17]},
  {time:at(frames.stand),position:[stride,0]},
]);
const pivot=world(stride);

function footAt(time:number,side:Side,lateral:number,drop:number) {
  const track=steps[side];
  const step=sampleStep(time,track);
  const phase=clamp((time-track.start)/(track.end-track.start));
  const angle=step.planted?0:-(side==='left'?.185:.145)*Math.sin(Math.PI*phase)**2;
  const [footX,footY]=step.position;
  const ahead=side==='right'?1:4;
  const sole=world(footX,-footY,ahead);
  const ankle=world(footX,bootAnkleHeight-footY,ahead);
  const hip=world(lateral+(side==='right'?-10:10),83-drop);
  const knee=solveTwoBone(hip,ankle,42*art,41*art,forward);
  return {sole,ankle,knee,hip,angle,planted:step.planted,heading:heading+(side==='right'?.11:-.09)};
}

export function sideStepPose(time:number) {
  const theta=mix(-.078,.075,tween(time,at(frames.orbit),at(frames.stop)));
  const camera:RoomLens={x:pivot[0]+orbitRadius*Math.sin(theta),z:pivot[2]-orbitRadius*Math.cos(theta),
    focal:roomFocal,yaw:-theta};
  const [lateral,drop]=hips.sample(time).position;
  const root=world(lateral,-drop);
  const lean=-4.1*tween(time,at(10),at(22))*(1-tween(time,at(22),at(37)))
    +4.9*tween(time,at(35),at(44))*(1-tween(time,at(49),at(63)));
  const glance=tween(time,at(7),at(20))*(1-tween(time,at(31),at(58)));
  const rightSupport=tween(time,at(13),at(27))*(1-tween(time,at(35),at(46)));
  const leftSupport=tween(time,at(32),at(48))*(1-tween(time,at(54),at(65)));
  const armBalance={right:.17*rightSupport+.052*leftSupport,left:.06*rightSupport+.175*leftSupport};
  const gaze=heading-.025-.26*glance;
  return {camera,root,heading,gaze,pivot,lean,armBalance,feet:{
    right:footAt(time,'right',lateral,drop),left:footAt(time,'left',lateral,drop),
  }};
}

export function sideStepDrawing({camera,root,heading,gaze,lean,armBalance,feet}:ReturnType<typeof sideStepPose>) {
  const viewRay=Math.atan2(root[0]-camera.x,root[2]-camera.z);
  const origin=projectAligned(root,camera),scale=art*camera.focal/(root[2]-camera.z);
  const local=(value:Vec3):Point2=>{
    const [x,y]=projectAligned(value,camera);
    return [(x-origin[0])/scale,(y-origin[1])/scale];
  };
  const leg=(foot:typeof feet.right):ArtistLeg=>{
    const [x,y]=local(foot.sole);
    return {knee:local(foot.knee),ankle:[x,y-bootAnkleHeight],angle:foot.angle,
      footHeading:foot.heading-Math.atan2(foot.sole[0]-camera.x,foot.sole[2]-camera.z),
      footDepth:-foot.sole[2]};
  };
  const yaw=heading-viewRay;
  const artist:ArtistPose={facing:1,view:'front',walking:false,phase:0,yaw,headYaw:gaze-viewRay,
    armBalance,upperBodyOffsetX:lean,nearLeg:leg(feet.right),farLeg:leg(feet.left)};
  return {origin,scale,artist};
}
