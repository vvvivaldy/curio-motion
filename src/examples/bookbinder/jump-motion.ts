import {solveTwoBone} from '../../core/kinematics';
import {sampleRelaxedArm} from '../../core/relaxed-arm';
import type {Point2, Vec3} from '../../core/spatial';
import {sampleSpringImpulse,type SpringImpulse} from '../../core/spring';
import {clamp,mix,tween} from '../../core/time';
import {createTrajectory} from '../../core/trajectory';
import {placeWalkBoot} from '../../core/walk-leg';
import {artistHip,artistShoulder,bookbinderRelaxedArm,type ArtistPose} from './artist';
import {floorPoint,studioCamera} from './floor';
import {bookbinderJumpSettings} from './jump-settings';

const atFrame=(frame:number)=>frame/bookbinderJumpSettings.fps;
const prepare=12, crouch=28, roll=32, takeoff=36;
const standHeight=85.8;
const actorX=169, actorDepth=29;
const stance={near:{x:-9,z:10},far:{x:12,z:-10}} as const;
type FootKey=readonly [flightPhase:number,advance:number,lift:number];

interface JumpEffort {
  contact:number;
  height:readonly [loaded:number,launch:number,contact:number];
  gravity:number;
  x:readonly [loaded:number,launch:number,contact:number,settled:number];
  foot:readonly FootKey[];
  pitch:readonly [toeAtRelease:number, heelAtContact:number];
  lean:readonly [loaded:number,release:number,apex:number,contact:number];
  arm:readonly [back:number,release:number,apex:number,contact:number,balance:number];
}

const short={
  contact:47,height:[73,92,84],gravity:670,x:[-5,1.5,1.5,0],
  foot:[[0,0,0],[.17,-2,17],[.46,-1,39],[.71,2,28],[.91,1,9],[1,0,0]],
  pitch:[.33,.065],lean:[.31,.055,.065,.15],
  arm:[-.71,.83,.86,.16,.15],
} satisfies JumpEffort;
const direct={
  contact:50,height:[65,94,80],gravity:695,x:[-11,12,64,84],
  foot:[[0,0,0],[.16,1,32],[.36,18,53],[.53,34,57],[.72,61,45],[.89,82,18],[1,84,0]],
  pitch:[.47,-.15],lean:[.58,.48,.40,.48],
  arm:[-1.02,1.89,1.93,.37,.30],
} satisfies JumpEffort;
const power={
  contact:54,height:[58,96.6,70],gravity:620,x:[-15,17,113,146],
  foot:[[0,0,0],[.068,.8,16],[.14,3.5,34],[.31,20,62],[.50,50,76],[.68,102,64],[.83,138,41],[.94,145,16],[1,146,0]],
  pitch:[.53,-.24],lean:[.76,.53,.42,.72],
  arm:[-1.2,2.53,2.78,-.78,.68],
} satisfies JumpEffort;

const lightResponse={frequencyHz:2.15,dampingRatio:.47,frames:12,fade:3,brake:8,stand:23};
const heavyResponse={frequencyHz:.86,dampingRatio:.96,frames:40,fade:11,brake:8,stand:35};
const forcefulResponse={frequencyHz:1.34,dampingRatio:.94,frames:36,fade:10,brake:10,stand:39};
type LandingResponse=typeof lightResponse;

function footTrajectory(keys:readonly FootKey[]) {
  return createTrajectory(keys.map(([u,x,lift],i)=>{
    const prev=keys[i-1],next=keys[i+1];
    if(!prev||!next) return {time:u,position:[x,lift]};
    const tangent=(axis:1|2)=>{
      const incoming=(keys[i][axis]-prev[axis])/(u-prev[0]);
      const outgoing=(next[axis]-keys[i][axis])/(next[0]-u);
      return incoming*outgoing>0 ? 2*incoming*outgoing/(incoming+outgoing) : 0;
    };
    return {time:u,position:[x,lift],velocity:[tangent(1),tangent(2)]};
  }));
}

function buildJump(effort:JumpEffort,response:LandingResponse) {
  const {contact,gravity}=effort;
  const airFrames=contact-takeoff, duration=atFrame(airFrames);
  const [loadedHeight,launchHeight,contactHeight]=effort.height;
  const [loadedX,launchX,contactX,finishX]=effort.x;
  const launchVelocity=(contactHeight-launchHeight)/duration+.5*gravity*duration;
  const horizontalVelocity=(contactX-launchX)/duration;
  const [releaseToe,impactPitch]=effort.pitch;
  const footPath=footTrajectory(effort.foot);
  const flat=contact+4;
  const settled=contact+Math.max(response.frames,response.stand)+1;
  const impulse:SpringImpulse={start:atFrame(contact),velocity:gravity*duration-launchVelocity,
    frequencyHz:response.frequencyHz,dampingRatio:response.dampingRatio,duration:atFrame(response.frames),fade:atFrame(response.fade)};

  const sample=(time:number)=>{
    const phase=(first:number,last:number)=>tween(time,atFrame(first),atFrame(last));
    const elapsed=time-atFrame(takeoff);
    const u=clamp(elapsed/duration);
    const lowering=phase(prepare,crouch);
    const spring=sampleSpringImpulse(time,impulse);
    const recovery=phase(contact+7,contact+response.stand);
    let pelvisHeight:number,pelvisX:number;
    if(time<=atFrame(crouch)){
      pelvisHeight=mix(standHeight,loadedHeight,lowering);
      pelvisX=loadedX*lowering;
    } else if(time<=atFrame(takeoff)){
      const pushSeconds=atFrame(takeoff-crouch);
      const v=(time-atFrame(crouch))/pushSeconds;
      const ease=v*v*(3-2*v), join=pushSeconds*v*v*(v-1);
      pelvisHeight=mix(loadedHeight,launchHeight,ease)+launchVelocity*join;
      pelvisX=mix(loadedX,launchX,ease)+horizontalVelocity*join;
    } else if(time<atFrame(contact)){
      pelvisHeight=launchHeight+launchVelocity*elapsed-.5*gravity*elapsed*elapsed;
      pelvisX=launchX+horizontalVelocity*elapsed;
    } else {
      const brakeSeconds=atFrame(response.brake);
      const v=clamp((time-atFrame(contact))/brakeSeconds);
      pelvisHeight=mix(contactHeight,standHeight,recovery)-spring.offset;
      pelvisX=mix(contactX,finishX,v*v*(3-2*v))+horizontalVelocity*brakeSeconds*v*(1-v)**2;
    }

    const [travel,clearance]=footPath.sample(u).position;
    const pitch=releaseToe*phase(roll,takeoff)*(1-phase(takeoff,takeoff+airFrames*.59))
      +impactPitch*phase(takeoff+airFrames*.59,contact)*(1-phase(contact,flat));
    const [loadLean,releaseLean,apexLean,contactLean]=effort.lean;
    const lean=(loadLean*lowering+(releaseLean-loadLean)*phase(crouch,takeoff)
      +(apexLean-releaseLean)*phase(takeoff,takeoff+airFrames*.48)
      +(contactLean-apexLean)*phase(takeoff+airFrames*.44,contact))*(1-phase(contact+2,contact+response.stand))
      +.007*spring.offset;
    const yaw=.21;
    const actor:ArtistPose={facing:1,phase:0,walking:false,view:'profile',yaw,headYaw:.25,torsoPitch:lean};
    const [x,floorY]=floorPoint(actorX+pelvisX,actorDepth);
    const bodyShift=-pelvisHeight-artistHip(actor,'near',true)[1];

    function leg(side:keyof typeof stance){
      const {x:restX,z}=stance[side];
      const station=restX+travel;
      // Small inter-leg variation fades fully at both contacts.
      const lift=clearance+(side==='near'?1.65:0)*(4*u*(1-u))**2;
      const boot=placeWalkBoot([station-pelvisX,-lift],pitch);
      const [hipX,hipY]=artistHip(actor,side,true);
      const hip:Vec3=[hipX,hipY+bodyShift,z*.65];
      const ankle:Vec3=[...boot.ankle,z];
      const knee=solveTwoBone(hip,ankle,40,40,[1,0,0]);
      const project=([x,y,z]:Vec3):Point2=>[x,y+z*studioCamera.elevation-bodyShift];
      const [stationX,groundY]=floorPoint(actorX+station,actorDepth+z);
      const contactX=stationX+(boot.contactX-station+pelvisX)*studioCamera.scale;
      return {hip,knee,ankle,stationX,contactX,groundY,lift,drawing:{
        knee:project(knee),ankle:project(ankle),angle:pitch,footHeading:0,footDepth:z,
      }};
    }
    const near=leg('near'),far=leg('far');
    const anatomy={...actor,nearLeg:near.drawing,farLeg:far.drawing};
    function arm(side:'right'|'left'){
      const lag=side==='right'?0:.55;
      const armPhase=(first:number,last:number)=>phase(first+lag,last+lag);
      const [back,launch,apex,counter,balance]=effort.arm;
      const sweep=armPhase(26,35.4);
      const rising=armPhase(takeoff,takeoff+airFrames*.34);
      const pull=armPhase(takeoff+airFrames*.37,contact+.5);
      const catchWeight=armPhase(contact+1,contact+9);
      const relax=armPhase(contact+10,contact+response.stand);
      const {upper,forearm}=bookbinderRelaxedArm;
      const swing=back*armPhase(14,27)+(launch-back)*sweep+(apex-launch)*rising
        +(counter-apex)*pull+(balance-counter)*catchWeight;
      const elbow=-.18*armPhase(15,27)+.035*sweep+.1*pull+.25*catchWeight;
      const fk=sampleRelaxedArm({...bookbinderRelaxedArm,
        upper:{...upper,pitch:upper.pitch+swing*(1-relax)},
        forearm:{...forearm,flexion:forearm.flexion+elbow*(1-relax)}});
      const [sx,sy]=artistShoulder(anatomy,side);
      const c=Math.cos(lean),s=Math.sin(lean),sign=side==='right'?1:-1;
      const project=([out,down,front]:Vec3):Point2=>[
        Math.cos(yaw)*(front*c-down*s)-Math.sin(yaw)*sign*out,down*c+front*s,
      ];
      const placed=(offset:Vec3):Point2=>{
        const [x,y]=project(offset);
        return [sx+x,sy+y];
      };
      return {elbow:placed(fk.elbow),wrist:placed(fk.wrist),palmAxis:project(fk.handDirection)};
    }
    const hands=time>=atFrame(14)&&time<atFrame(contact+response.stand+.55)
      ?{rightArm:arm('right'),leftArm:arm('left')}:{};
    return {x,y:floorY+bodyShift*studioCamera.scale,artist:{...anatomy,...hands},
      feet:{near,far},pelvisHeight,pelvisX,clearance,spring};
  };
  return {sample,impulse,frames:{prepare,crouch,roll,takeoff,contact,flat,settled}};
}

export const shortJump=buildJump(short,lightResponse);
export const forwardJump=buildJump(direct,lightResponse);
export const heavyForwardJump=buildJump(direct,heavyResponse);
export const powerJump=buildJump(power,forcefulResponse);
export const jumpPose=shortJump.sample;
export const forwardJumpPose=forwardJump.sample;
export const heavyForwardJumpPose=heavyForwardJump.sample;
