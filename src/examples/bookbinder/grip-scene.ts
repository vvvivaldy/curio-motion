import { Container, Graphics } from 'pixi.js';
import { createGripTrack, handFrameForGrip } from '../../core/grip';
import { solvePlanarLimb } from '../../core/kinematics';
import { inverseTransformPoint, localPoint, rotatePoint, type LocalFrame2D, type Point2, type Vec3 } from '../../core/spatial';
import type { SceneDefinition } from '../../core/stage';
import { mix, tween } from '../../core/time';
import { artistRightShoulder, drawArtist, type ArtistPose } from './artist';
import { addAtlasVolume, atlasGripGeometry, drawBackFingers, drawForearm, gripPads, projectAtlas } from './grip-art';
import { bookbinderGripSettings } from './grip-settings';
import { makeBench, workshop } from './workshop';

export { atlasGripGeometry as gripGeometry } from './grip-art';

const atFrame = (frame: number) => frame / bookbinderGripSettings.fps;
export const gripFrames = {
  approach:24, hover:30, touch:38, closed:46, pickup:50, raised:71, tilted:84,
  lower:95, landed:113, release:118, open:125, clear:132, away:142,
} as const;

const artistPosition: Point2 = [384,447];
const artistScale = 1.34;
const support: LocalFrame2D = {origin:[501,310],angle:0,scale:1};
const objectInHand: LocalFrame2D = {origin:[45,76],angle:0,scale:1};
const emptyHand: LocalFrame2D = {origin:[383,324],angle:1.67,scale:1};
const closedOnSupport = handFrameForGrip(support,objectInHand);
const hover: Point2 = [closedOnSupport.origin[0]-4,closedOnSupport.origin[1]-15];
const aside: Point2 = [hover[0]-28,hover[1]];

function transition(time:number, first:number, last:number) {
  return tween(time,atFrame(first),atFrame(last));
}
function interpolate(a:Point2,b:Point2,t:number):Point2 {
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
function liftAt(time:number) {
  return transition(time,gripFrames.pickup,gripFrames.raised) *
    (1-transition(time,gripFrames.lower,gripFrames.landed));
}
function handAt(time: number): LocalFrame2D {
  const lifted=liftAt(time);
  if (time>=atFrame(gripFrames.pickup)&&time<atFrame(gripFrames.landed)) {
    const tilt=transition(time,63,gripFrames.tilted)*(1-transition(time,gripFrames.lower,gripFrames.landed));
    return handFrameForGrip({
      origin:[support.origin[0]+22*tilt+2*lifted,support.origin[1]-19*lifted],
      angle:-.25*tilt,scale:support.scale,
    },objectInHand);
  }
  const rise=transition(time,11,24.2);
  const comeForward=transition(time,11,21);
  const reach=transition(time,20,gripFrames.hover);
  const descend=transition(time,gripFrames.hover,gripFrames.touch);
  const liftAway=transition(time,gripFrames.open,gripFrames.clear);
  const withdraw=transition(time,130,139);
  const lower=transition(time,135.4,gripFrames.away);
  const backToRest=transition(time,137.6,gripFrames.away);
  const raisedAtSide:Point2=[mix(emptyHand.origin[0],aside[0],comeForward),mix(emptyHand.origin[1],aside[1],rise)];
  const overRim=interpolate(raisedAtSide,hover,reach);
  const atGrip=interpolate(overRim,closedOnSupport.origin,descend);
  const backAbove=interpolate(interpolate(atGrip,hover,liftAway),aside,withdraw);
  return {
    origin:[mix(backAbove[0],emptyHand.origin[0],backToRest),mix(backAbove[1],emptyHand.origin[1],lower)],
    angle:mix(mix(emptyHand.angle,closedOnSupport.angle,rise),emptyHand.angle,lower),
    scale:1,
  };
}

const gripTrack=createGripTrack({
  pickup:atFrame(gripFrames.pickup),release:atFrame(gripFrames.landed),
  initial:support,final:support,objectInHand,handAt,
});

export function gripPose(time: number) {
  const approach=transition(time,11,gripFrames.hover);
  const retreat=transition(time,gripFrames.clear,gripFrames.away);
  const grip=transition(time,gripFrames.touch,gripFrames.closed)*(1-transition(time,gripFrames.release,gripFrames.open));
  const hand=handAt(time);
  const {frame:atlas,owner}=gripTrack.sample(time);
  const aperture=transition(time,14,gripFrames.hover)*(1-transition(time,131,139));
  const pads=gripPads(aperture,grip);
  const asBookPoint=(point:Point2,z:number):Vec3=>{
    const ui=rotatePoint(inverseTransformPoint(localPoint(point,hand),atlas),-atlas.angle);
    const [dx,dy]=atlasGripGeometry.depthProjection;
    return [ui[0]-dx*z,ui[1]-dy*z,z];
  };
  const [nearZ,farZ]=[atlasGripGeometry.coverDepths.near,atlasGripGeometry.coverDepths.far];
  const geometry={
    thumb:asBookPoint(pads.thumb,nearZ),
    finger:asBookPoint(pads.finger,farZ),
    nearContour:pads.thumbArc.map(([control,end])=>[asBookPoint(control,nearZ),asBookPoint(end,nearZ)]),
    farContours:pads.rear.map(path=>({
      start:asBookPoint(path.start,farZ),
      curves:path.curves.map(([control,end])=>[asBookPoint(control,farZ),asBookPoint(end,farZ)]),
      end:asBookPoint(path.end,farZ),
    })),
    bridge:pads.bridge.map(({point,depth})=>asBookPoint(point,depth)),
  };
  const artist:ArtistPose={facing:1,walking:false,phase:0,view:'profile',headYaw:.18,
    torsoPitch:.17*approach*(1-retreat)+.075*liftAt(time)};
  const shoulder=artistRightShoulder(artist);
  const wrist:Point2=[(hand.origin[0]-artistPosition[0])/artistScale,(hand.origin[1]-artistPosition[1])/artistScale];
  const {joint:elbow}=solvePlanarLimb(shoulder,wrist,35,26,{bendSide:1,endAngle:hand.angle-.15,
    wristRange:[-Math.PI,Math.PI],minFlexion:.07,maxFlexion:2.62});
  const actor:ArtistPose={...artist,rightArm:{elbow,wrist,externalForearm:true}};
  return {actor,hand,atlas,elbow,wrist,shoulder,grip,aperture,pads,geometry,
    contact:grip===1,supported:owner!=='hand',owner,
    nearContact:localPoint(projectAtlas(atlasGripGeometry.thumb),atlas),
    farContact:localPoint(projectAtlas(atlasGripGeometry.finger),atlas),
    thumbPoint:localPoint(pads.thumb,hand),fingerPoint:localPoint(pads.finger,hand)};
}

function createDrawing(root:Container) {
  const view=new Container();
  root.addChild(view);
  view.scale.set(1.75);
  view.position.set(480-1.75*445,270-1.75*251);
  workshop(view);
  const bench=makeBench(view);
  const actor=new Graphics(), sleeve=new Graphics();
  for (const layer of [actor,sleeve]) {
    layer.position.set(...artistPosition);
    layer.scale.set(artistScale);
  }
  const fingers=new Graphics(),forearm=new Graphics(),atlas=new Container();
  addAtlasVolume(atlas);
  bench.book.position.set(0,0);
  bench.ribbon.x=7;
  atlas.addChild(bench.book);
  view.addChild(actor,fingers,atlas,forearm,sleeve);
  return {actor,fingers,forearm,atlas,sleeve};
}

export const bookbinderGripScene: SceneDefinition<ReturnType<typeof gripPose>,ReturnType<typeof createDrawing>> = {
  settings:bookbinderGripSettings,
  pose:gripPose,
  createDrawing,
  draw(drawing,pose){
    drawing.actor.clear();
    drawing.sleeve.clear();
    drawArtist(drawing.actor,pose.actor,drawing.sleeve);
    drawing.atlas.position.set(...pose.atlas.origin);
    drawing.atlas.rotation=pose.atlas.angle;
    drawing.atlas.scale.set(pose.atlas.scale);
    drawing.fingers.clear();
    drawBackFingers(drawing.fingers,pose.hand,pose.pads);
    drawing.forearm.clear();
    const world=(p:Point2):Point2=>[artistPosition[0]+p[0]*artistScale,artistPosition[1]+p[1]*artistScale];
    drawForearm(drawing.forearm,world(pose.shoulder),world(pose.elbow),pose.hand,pose.aperture,pose.pads);
  },
};
