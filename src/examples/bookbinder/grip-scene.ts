import { Container, Graphics } from 'pixi.js';
import { createGripTrack, handFrameForGrip } from '../../core/grip';
import { solvePlanarLimb } from '../../core/kinematics';
import { inverseTransformPoint, localPoint, rotatePoint, type LocalFrame2D, type Point2, type Vec3 } from '../../core/spatial';
import type { SceneDefinition } from '../../core/stage';
import { mix, tween } from '../../core/time';
import { artistRightShoulder, drawArtist, type ArtistPose } from './artist';
import { addAtlasVolume, atlasGripGeometry, drawRearThumb, drawForearm, gripPads, projectAtlas } from './grip-art';
import { bookbinderGripSettings } from './grip-settings';
import { makeAtlasCover, makeBench, workshop } from './workshop';

export { atlasGripGeometry as gripGeometry } from './grip-art';

const atFrame = (frame: number) => frame / bookbinderGripSettings.fps;
export const gripFrames = {
  approach:24, ready:30, touch:38, closed:46, pickup:50, raised:71, tilted:84,
  lower:95, landed:113, release:118, open:125, clear:132, away:142,
} as const;

const artistPosition: Point2 = [384,447];
const artistScale = 1.34;
const support: LocalFrame2D = {origin:[501,310],angle:0,scale:1};
const objectInHand: LocalFrame2D = {origin:[-atlasGripGeometry.wrist[0],-atlasGripGeometry.wrist[1]],angle:0,scale:1};
const emptyHand: LocalFrame2D = {origin:[375,320],angle:1.34,scale:1};
const closedOnSupport = handFrameForGrip(support,objectInHand);
const ready:Point2=[closedOnSupport.origin[0]-48,closedOnSupport.origin[1]+4];
const firstContact:Point2=[closedOnSupport.origin[0]-19,closedOnSupport.origin[1]+2];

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
      origin:[support.origin[0]+12*tilt+3*lifted,support.origin[1]-23*lifted],
      angle:-.25*tilt,scale:support.scale,
    },objectInHand);
  }
  const approach=transition(time,11,gripFrames.ready);
  const extend=transition(time,gripFrames.ready,gripFrames.touch);
  const close=transition(time,gripFrames.touch,gripFrames.closed);
  const pull=transition(time,gripFrames.release,gripFrames.clear);
  const rest=transition(time,gripFrames.clear,gripFrames.away);
  const prepared=interpolate(emptyHand.origin,ready,approach);
  const reaching=interpolate(interpolate(prepared,firstContact,extend),closedOnSupport.origin,close);
  return {
    origin:interpolate(interpolate(reaching,ready,pull),emptyHand.origin,rest),
    angle:mix(mix(emptyHand.angle,closedOnSupport.angle,approach),emptyHand.angle,rest),
    scale:1,
  };
}

const gripTrack=createGripTrack({
  pickup:atFrame(gripFrames.pickup),release:atFrame(gripFrames.landed),
  initial:support,final:support,objectInHand,handAt,
});

export function gripPose(time: number) {
  const approach=transition(time,11,gripFrames.ready);
  const retreat=transition(time,gripFrames.clear,gripFrames.away);
  const grip=transition(time,gripFrames.touch,gripFrames.closed)*(1-transition(time,gripFrames.release,gripFrames.open));
  const hand=handAt(time);
  const {frame:atlas,owner}=gripTrack.sample(time);
  const aperture=transition(time,14,gripFrames.ready)*(1-transition(time,131,139));
  const pads=gripPads(aperture,grip);
  const asBookPoint=(point:Point2,z:number):Vec3=>{
    const ui=rotatePoint(inverseTransformPoint(localPoint(point,hand),atlas),-atlas.angle);
    const [dx,dy]=atlasGripGeometry.depthProjection;
    return [ui[0]-dx*z,ui[1]-dy*z,z];
  };
  const [nearZ,farZ]=[atlasGripGeometry.coverDepths.near,atlasGripGeometry.coverDepths.far];
  const geometry={
    thumb:asBookPoint(pads.thumb,farZ),
    fingers:pads.fingers.map(point=>asBookPoint(point,nearZ)),
    nearStart:asBookPoint(pads.indexRoot,nearZ),
    nearContour:pads.fingerCurves.map(([control,end])=>[asBookPoint(control,nearZ),asBookPoint(end,nearZ)]),
    farStart:asBookPoint(pads.rearThumb.start,farZ),
    farContour:pads.rearThumb.curves.map(([control,end])=>[asBookPoint(control,farZ),asBookPoint(end,farZ)]),
    bridge:pads.bridge.map(({point,depth})=>asBookPoint(point,depth)),
    bridgeControls:pads.bridgeControls.map(({point,depth})=>asBookPoint(point,depth)),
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
    nearContacts:atlasGripGeometry.fingers.map(point=>localPoint(projectAtlas(point),atlas)),
    farContact:localPoint(projectAtlas(atlasGripGeometry.thumb),atlas),
    thumbPoint:localPoint(pads.thumb,hand),fingerPoints:pads.fingers.map(point=>localPoint(point,hand))};
}

export function setGripView(view:Container, scale:number, centre:Point2) {
  view.scale.set(scale);
  view.position.set(480-scale*centre[0],270-scale*centre[1]);
}

export function createGripDrawing(root:Container, detailed = false, includeWorkshop = true) {
  const view=new Container();
  root.addChild(view);
  setGripView(view,1.75,[445,251]);
  if (includeWorkshop) workshop(view);
  const cover=includeWorkshop?makeBench(view,detailed):makeAtlasCover(view,detailed);
  const actor=new Graphics(), sleeve=new Graphics();
  for (const layer of [actor,sleeve]) {
    layer.position.set(...artistPosition);
    layer.scale.set(artistScale);
  }
  const rearThumb=new Graphics(),forearm=new Graphics(),atlas=new Container();
  addAtlasVolume(atlas,detailed);
  cover.book.position.set(0,0);
  cover.ribbon.x=7;
  atlas.addChild(cover.book);
  view.addChild(actor,rearThumb,atlas,forearm,sleeve);
  return {view,actor,rearThumb,forearm,atlas,sleeve};
}

type GripLayers = Omit<ReturnType<typeof createGripDrawing>,'view'>;

export function drawGripDrawing(drawing:GripLayers,pose:ReturnType<typeof gripPose>,detailed = false) {
  drawing.actor.clear();
  drawing.sleeve.clear();
  drawArtist(drawing.actor,pose.actor,drawing.sleeve,detailed);
  drawing.atlas.position.set(...pose.atlas.origin);
  drawing.atlas.rotation=pose.atlas.angle;
  drawing.atlas.scale.set(pose.atlas.scale);
  drawing.rearThumb.clear();
  drawRearThumb(drawing.rearThumb,pose.hand,pose.pads.rearThumb);
  drawing.forearm.clear();
  const world=(p:Point2):Point2=>[artistPosition[0]+p[0]*artistScale,artistPosition[1]+p[1]*artistScale];
  drawForearm(drawing.forearm,world(pose.shoulder),world(pose.elbow),pose.hand,pose.pads,detailed);
}

export const bookbinderGripScene: SceneDefinition<ReturnType<typeof gripPose>,GripLayers> = {
  settings:bookbinderGripSettings,
  pose:gripPose,
  createDrawing:createGripDrawing,
  draw:(drawing,pose)=>drawGripDrawing(drawing,pose),
};
