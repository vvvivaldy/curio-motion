import { Container, Graphics } from 'pixi.js';
import type { SceneDefinition } from '../../core/stage';
import type { Point2, Vec3 } from '../../core/spatial';
import { solveTwoBone } from '../../core/kinematics';
import { createProfileWalk, type Side, type Step } from '../../core/profile-walk';
import { sampleWalkFoot } from '../../core/walk-leg';
import { smooth } from '../../core/time';
import { sampleArmDrive } from '../../core/relaxed-arm';
import { createTrajectory } from '../../core/trajectory';
import { artistHip, drawArtist, type ArtistPose } from './artist';
import { floorPoint, laneAt, studioCamera } from './floor';
import { bookbinderSettings } from './settings';
import { makeBench, workshop } from './workshop';

export const route = createProfileWalk({ startX:0, stepLength:270/6.5, footLead:11, stepSeconds:.50625, motionProfile:'fluid',
  turnSign:-1, turnStepSeconds:.35, regularSteps:6, hipHeight:83, halfWidth:9, swingLift:16 });
const {scale,elevation} = studioCamera;
const neutralPelvisY = route.sample(0).pelvis[1];
const [outbound, turn, returning] = route.passages;
const standingHeight = -89.52, walkingHeight = -85.55, turningHeight = -83;
// Height is authored on the same timebase as the supports. IK only solves joints.
const heightPath = createTrajectory([
  {time:outbound.start, position:[0,standingHeight]},
  {time:outbound.start+.28, position:[0,walkingHeight]},
  {time:outbound.end-.28, position:[0,walkingHeight]},
  {time:outbound.end, position:[0,standingHeight]},
  {time:turn.start-.34, position:[0,standingHeight]},
  {time:turn.start, position:[0,turningHeight]},
  {time:turn.end, position:[0,turningHeight]},
  {time:turn.end+.34, position:[0,standingHeight]},
  {time:returning.start, position:[0,standingHeight]},
  {time:returning.start+.28, position:[0,walkingHeight]},
  {time:returning.end-.28, position:[0,walkingHeight]},
  {time:returning.end, position:[0,standingHeight]},
]);

// Small sagittal excursions measured about the mean shoulder-to-pelvis line.
// One cycle runs from a right heel strike to the next, including both footfalls.
function walkingTorsoPitch(step: Step | undefined, time: number) {
  if (!step || step.mode === 'turn') return 0;
  const pass = step.mode === 'outbound' ? outbound : returning;
  const duration = step.land - step.start;
  const onStep = (time - step.start) / duration;
  const cycle = Math.PI * (onStep + (step.side === 'right' ? 1 : 0));
  const moving = smooth((time - pass.start) / duration) * smooth((pass.end - time) / duration);
  const excursion = .64 * Math.sin(cycle) + 1.08 * Math.cos(2 * cycle + .22);
  return (1.7 + excursion) * Math.PI / 180 * moving;
}

export function studioPose(time:number) {
  const sample = route.sample(time);
  const yaw = sample.heading;
  const facing:1|-1 = Math.cos(yaw) >= 0 ? 1 : -1;
  const nearSide:Side = facing===1 ? 'right' : 'left';
  const farSide:Side = nearSide==='left' ? 'right' : 'left';
  const step = sample.stepIndex===null ? undefined : route.steps[sample.stepIndex];
  const fraction = step ? (time-step.start)/(step.land-step.start) : 0;
  const phase = step ? ((step.side===nearSide ? .5 : 0)+fraction/2)%1 : 0;
  const glance = 1.93*smooth((time-3.75)/.51)*(1-smooth((time-4.48)/.51));
  const bob = neutralPelvisY - sample.pelvis[1];
  const passage = sample.mode === 'outbound' ? outbound : sample.mode === 'return' ? returning : undefined;
  const swingWeight = passage ? smooth((time-passage.start)/.19) * smooth((passage.end-time)/.19) : 0;
  const at = (t: number) => route.sample(t).armDrive.right;
  const drive = (delay: number) => swingWeight * sampleArmDrive(at,time-delay,.10);
  const armSwing = passage ? { upper:drive(0), forearm:drive(.052), hand:drive(.078) } : undefined;
  const shoulderYawOffset = passage ? -.11 * drive(-.032) : 0;
  // Let the shoulders follow half the step rise while the hips keep the full support motion.
  const actor:ArtistPose = {facing,phase,yaw,headYaw:yaw+glance,view:'profile',armDrive:sample.armDrive.right,
    armSwing,shoulderYawOffset,
    torsoPitch: walkingTorsoPitch(step, time),
    upperBodyOffsetY: -.5 * bob,
    walking:sample.mode==='outbound'||sample.mode==='return'};
  const leftLane = laneAt(sample.feet.left.heading);
  const rightLane = laneAt(sample.feet.right.heading);
  // Feet have their own arc timings. The torso crosses lanes only with body heading.
  const bodyLane = laneAt(yaw);
  const centreX = .5 * bodyLane.x, centreZ=bodyLane.z;
  const [x,floorY] = floorPoint(sample.pelvis[0]+centreX,centreZ);

  function spatialLeg(side:Side, layer:'near'|'far'){
    const leg = sampleWalkFoot(route,time,side);
    const lane = side==='left' ? leftLane : rightLane;
    const dz = lane.z-centreZ + sample.feet[side].position[2]*.26;
    // Ankle, knee and hip share a physical floor and a single camera, even while
    // the two feet occupy different lanes halfway around the end of the bench.
    const ankle:Vec3=[facing*leg.ankle[0]+lane.x-centreX,leg.ankle[1],dz];
    const hip = artistHip(actor,layer,true);
    const root:Vec3=[facing*hip[0],hip[1],0];
    return {root,ankle,leg,dz,groundY:floorY+dz*elevation*scale};
  }
  const near=spatialLeg(nearSide,'near'),far=spatialLeg(farSide,'far');
  const bodyShift=heightPath.sample(time).position[1]-(near.root[1]+far.root[1])/2;
  function projectLeg(l:ReturnType<typeof spatialLeg>){
    const hip:Vec3=[l.root[0],l.root[1]+bodyShift,l.root[2]];
    const knee=solveTwoBone(hip,l.ankle,40,40,[Math.cos(yaw),0,Math.sin(yaw)]);
    const local=(p:Vec3):Point2=>[facing*p[0],p[1]+elevation*p[2]-bodyShift];
    return {knee:local(knee),ankle:local(l.ankle),angle:l.leg.angle,contact:l.leg.contact};
  }
  const artist = {...actor, nearLeg:projectLeg(near), farLeg:projectLeg(far)} satisfies ArtistPose;
  return {artist,x,y:floorY+(bob+bodyShift)*scale,behind:centreZ<0,sample,
    nearGroundY:near.groundY,farGroundY:far.groundY,bodyShift};
}

type Variant = 'normal'|'loose-ribbon'|'studio'|'empty'|'actor'|'force-front'|'force-behind';
function makeDrawing(root:Container, variant:Variant) {
  workshop(root);
  const actors = new Container();
  root.addChild(actors);
  const bench = makeBench(actors);
  const person = new Graphics();
  actors.addChild(person);
  if (variant === 'loose-ribbon') {
    root.addChild(bench.ribbon);
    bench.ribbon.position.set(480,310);
  }
  bench.table.visible = variant!=='actor' && variant!=='empty';
  person.visible = variant!=='studio' && variant!=='empty';
  return {actors,bench,person};
}
export function bookbinderTrial(variant:Variant='normal'):SceneDefinition<ReturnType<typeof studioPose>, ReturnType<typeof makeDrawing>> {
  return {settings:bookbinderSettings, pose:studioPose,
    createDrawing:root=>makeDrawing(root,variant),
    draw({actors,person},pose) {
      const behind = variant==='force-behind'||(variant!=='force-front'&&pose.behind);
      actors.setChildIndex(person,behind?0:1);
      person.clear();
      person.position.set(pose.x,pose.y);
      person.scale.set(scale);
      drawArtist(person,pose.artist);
    }};
}
export const bookbinderScene = bookbinderTrial();
