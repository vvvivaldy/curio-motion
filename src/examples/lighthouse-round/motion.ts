import {sampleStep} from '../../core/contacts';
import {solveTwoBone} from '../../core/kinematics';
import {perspectiveScale,projectPerspective} from '../../core/perspective';
import type {Point2,Vec3} from '../../core/spatial';
import {clamp,mix,sampleTravel,smooth,tween} from '../../core/time';

export type Side = 'left' | 'right';
const sides: readonly Side[] = ['left','right'];
const sideSign = {left:-1,right:1} as const;

export const pier = {near:-416,far:334,left:-1250,right:1250} as const;
export const crate = {left:-77,right:153,front:-5,back:111,height:106} as const;
export const cameraSlide = 128;
const centre:Point2 = [487,259];
const lens = {y:300,z:-1010,focal:970} as const;

export function project(point:Vec3,cameraX:number):Point2 {
  return projectPerspective(point,{...lens,x:cameraX},centre);
}

export const projectionScale = (z:number) => perspectiveScale(z,lens);
export const viewHeading = (heading:number,position:Vec3,cameraX:number) =>
  heading - Math.atan2(cameraX - position[0],position[2] - lens.z);

export function localPoint(root:Vec3, heading:number, lateral:number, height:number, forward:number):Vec3 {
  const c = Math.cos(heading), s = Math.sin(heading);
  return [root[0] + c * forward - s * lateral,root[1] + height,root[2] + s * forward + c * lateral];
}

const route = {startX:-362,turnX:304,near:-98,far:169} as const;
const straight = route.turnX - route.startX;
const radius = (route.far - route.near) / 2;
const turnLength = Math.PI * radius;
const distance = 2 * straight + turnLength;
const walk = {start:.62,end:11.20,ramp:.67};
const stepCount = 22;
const stepTime = (walk.end - walk.start) / stepCount;
const passingTurnStep = 11;
const standingHipHeight = 161;
const walkingHipHeight = 149.5;
export const legLengths = [69,73] as const;
const stepWidth = 14;

function routeAt(station:number) {
  if (station <= straight) return {x:route.startX + station,z:route.near,heading:0};
  if (station >= straight + turnLength) {
    return {x:route.turnX - (station - straight - turnLength),z:route.far,heading:Math.PI};
  }
  const phase = (station - straight) / radius;
  return {x:route.turnX + radius * Math.sin(phase),z:route.near + radius * (1 - Math.cos(phase)),heading:phase};
}

function footprint(station:number,side:Side) {
  const {x,z,heading} = routeAt(station);
  const stance = station === 0 || station === distance ? 10*sideSign[side] : 0;
  return {position:localPoint([x,0,z],heading,stepWidth*sideSign[side],0,stance),heading};
}

const travelDistance = (time:number) => distance * sampleTravel(time,walk).progress;
const feetAtRest = {left:footprint(0,'left'),right:footprint(0,'right')};
const steps = Array.from({length:stepCount}, (_,index) => {
  const side = sides[index % 2];
  const beat = walk.start + (index + 1) * stepTime;
  const passing = index === passingTurnStep;
  // Give the foot extra swing time as it emerges from behind the planted leg.
  const start = walk.start + (index + (passing ? .025 : .18)) * stepTime;
  const end = beat + (passing ? .14 * stepTime : 0);
  const station = index >= stepCount - 2 ? distance : travelDistance(beat + .36 * stepTime);
  const to = footprint(station,side);
  const inTurn = station > straight && station < straight + turnLength;
  return {side,start,end,to,inTurn,flatStop:index >= stepCount-2};
}).map((step,index,placements) => ({
  ...step, from:placements[index - 2]?.to ?? feetAtRest[step.side],
}));

const stepsBySide = Object.fromEntries(sides.map(side => [side,steps.filter(step => step.side === side)])) as
  Record<Side,typeof steps>;

// The rendered boot uses these exact heel/toe vertices on the floor.
export const bootProfile: readonly Point2[] = [
  [-13,0],[26,0],[29,4],[27,9],[19,14],[10,15],
  [4,29],[-12,29],[-14,12],[-15,4],
];

function rotatedBootPoint([forward,height]:Point2,pitch:number):Point2 {
  return [forward * Math.cos(pitch) - height * Math.sin(pitch),height * Math.cos(pitch) + forward * Math.sin(pitch)];
}

function footAt(time:number,side:Side) {
  const placements = stepsBySide[side];
  const next = placements.find(step => time < step.end);
  const previous = placements.slice().reverse().find(step => time >= step.end);
  if (next && time > next.start) {
    const [fx,,fz] = next.from.position, [tx,,tz] = next.to.position;
    const step = sampleStep(time,{
      start:next.start,end:next.end,from:[fx,0],to:[tx,0],lift:next.inTurn ? 12 : 16,
      fromHeading:next.from.heading,toHeading:next.to.heading,
    });
    const u = clamp((time - next.start) / (next.end - next.start));
    const release = next.inTurn ? -.14 : -.29;
    const land = next.flatStop ? .07 : next.inTurn ? .12 : .23;
    const pitch = u < .24 ? mix(release,-.43,smooth(u/.24)) : mix(-.43,land,smooth((u-.24)/.76));
    return {position:[step.position[0],-step.position[1],mix(fz,tz,step.progress)] as Vec3,
      heading:step.heading,pitch,planted:false};
  }
  const anchor = previous?.to ?? feetAtRest[side];
  const arrival = previous ? (previous.flatStop ? .07 : previous.inTurn ? .12 : .23)
    * (1 - tween(time,previous.end,previous.end + .16)) : 0;
  const departure = next ? (next.inTurn ? -.14 : -.29) * tween(time,next.start-.13,next.start) : 0;
  return {...anchor,pitch:arrival + departure,planted:true};
}

function bootAt(foot:ReturnType<typeof footAt>) {
  const {position,heading,pitch} = foot;
  const pivot = pitch < 0 ? bootProfile[1] : bootProfile[0];
  const [px,py] = rotatedBootPoint(pivot,pitch);
  const transform = (lateral:number,forward:number,height:number):Vec3 => {
    const [x,y] = rotatedBootPoint([forward,height],pitch);
    return localPoint(position,heading,lateral,y - py,x + pivot[0] - px);
  };
  const profile = [-8,8].map(lateral => bootProfile.map(([x,y]) => transform(lateral,x,y)));
  return {profile,transform,ankle:transform(0,-2,22)};
}

export function lighthousePose(time:number) {
  const station = travelDistance(time);
  const body = routeAt(station);
  const gait = (time-walk.start)/stepTime;
  const moving = tween(time,walk.start,walk.start+.53) * (1-tween(time,walk.end-.65,walk.end+.12));
  const sway = 2.4 * Math.sin(Math.PI*gait) * moving;
  const elevation = (1.6 - 3.1 * Math.cos(2*Math.PI*(gait-.09))) * moving;
  const turning = tween(station,straight-80,straight+62) *
    (1-tween(station,straight+turnLength-49,straight+turnLength+40));
  const hipHeight = mix(standingHipHeight,walkingHipHeight-6.5*turning,moving);
  const root = localPoint([body.x,0,body.z],body.heading,sway,elevation,0);
  const torsoRoot = localPoint(root,body.heading,0,-13,0);
  const headHeading = routeAt(travelDistance(time + .16)).heading - .095*Math.cos(Math.PI*gait)*moving;
  const cameraX = mix(-172-cameraSlide/2,-172+cameraSlide/2,tween(time,.1,11.85));
  const legs = sides.map(side => {
    const foot = footAt(time,side);
    const boot = bootAt(foot);
    const hip = localPoint(root,body.heading,11.5*sideSign[side],hipHeight,0);
    const knee = solveTwoBone(hip,boot.ankle,...legLengths,[Math.cos(foot.heading),0,Math.sin(foot.heading)]);
    return {side,foot,boot,hip,knee};
  });
  const arms = sides.map(side => {
    const sign = sideSign[side];
    const drive = Math.cos(Math.PI*(gait-.10))*moving*sign;
    const shoulder = localPoint(torsoRoot,body.heading,26*sign,231,3);
    const angle = .08 + .21*drive;
    const elbow = localPoint(shoulder,body.heading,2.3*sign,-37*Math.cos(angle),37*Math.sin(angle));
    const lower = angle + .25 + .055*drive;
    const wrist = localPoint(elbow,body.heading,1.9*sign,-32*Math.cos(lower),32*Math.sin(lower));
    const knuckles = localPoint(wrist,body.heading,1*sign,-12*Math.cos(lower),12*Math.sin(lower));
    return {side,shoulder,elbow,wrist,knuckles};
  });
  return {cameraX,root,torsoRoot,heading:body.heading,headHeading,legs,arms,far:body.z > crate.back};
}

export type LighthousePose = ReturnType<typeof lighthousePose>;
