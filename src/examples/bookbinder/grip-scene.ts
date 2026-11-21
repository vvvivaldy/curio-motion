import { Container, Graphics } from 'pixi.js';
import { createGripTrack, handFrameForGrip } from '../../core/grip';
import { solvePlanarLimb } from '../../core/kinematics';
import { attachAnchor, inverseTransformPoint, localPoint, rotatePoint, type LocalFrame2D, type Point2 } from '../../core/spatial';
import type { SceneDefinition } from '../../core/stage';
import { mix, tween } from '../../core/time';
import { artistRightShoulder, drawArtist, type ArtistPose } from './artist';
import { bookbinderGripSettings } from './grip-settings';
import { makeBench, workshop } from './workshop';

const start = (frame: number) => frame / 24;
export const gripFrames = {
  approach: 24, touch: 35, closed: 44, pickup: 48, raised: 70, tilted: 84,
  lower: 96, landed: 114, release: 120, open: 129, away: 141,
} as const;

const artistPosition: Point2 = [381,447];
const artistScale = 1.34;
const support: LocalFrame2D = {origin:[480,310],angle:0,scale:1};
const spine: Point2 = [-29,-34];
const palmContact: Point2 = [13,0];
const emptyHand: Point2 = [381,325];
const objectInHand = attachAnchor({origin:[0,0],angle:.43,scale:1},spine,palmContact);
const reachHand = handFrameForGrip(support,objectInHand);

function mixPigment(a:number,b:number,t:number) {
  const channel=(shift:number)=>Math.round(mix(a>>shift&255,b>>shift&255,t));
  return channel(16)<<16|channel(8)<<8|channel(0);
}

function drawHand(g: Graphics, frame: LocalFrame2D, grip: number, aperture: number, rear: boolean) {
  const point = (x:number,y:number) => localPoint([x,y],frame);
  const m = (x:number,y:number) => g.moveTo(...point(x,y));
  const l = (x:number,y:number) => g.lineTo(...point(x,y));
  const q = (x:number,y:number,a:number,b:number) => g.quadraticCurveTo(...point(x,y),...point(a,b));
  const ink=0x302728, skin=0xc88260, shadow=0xa45f49;
  if (rear) {
    // Three visible lobes belong to the curled fingers behind the spine.
    const tip=mix(16+2*aperture,18,grip), bottom=mix(8.8+2*aperture,15.3,grip);
    m(0,-4.8);q(8,-6.6,tip,-3.3);q(tip+5,-1.4,tip+1,2);
    q(tip+3,4.3,tip-3.0,6.4);q(tip-.8,8.9,tip-7,10.0);
    q(tip-7.2,bottom-.45,tip-10.1,bottom-1.4);
    q(tip-11.5,bottom+1.1,tip-14.2,bottom-.6);q(2.2,bottom-.8,1.1,8.1);l(-1,4.9);
    g.closePath().fill(mixPigment(skin,0xb47857,grip)).stroke({color:ink,width:1.45,join:'round'});
    m(tip-13.0,bottom-4.6);q(tip-11.6,bottom-3.9,tip-9.3,bottom-4.05);
    m(tip-14.5,bottom-2.35);q(tip-12.9,bottom-1.6,tip-10.6,bottom-1.9);
    g.stroke({color:0x734532,width:.83,cap:'round',alpha:.8*grip});
    return;
  }
  const tx=mix(11+1.6*aperture,18.2,grip), ty=mix(-6.6-4.1*aperture,-5.8,grip);
  m(-5.5,-6.1);q(-.8,-7.1,5.7,-6.1);q(tx-4.7,ty-2.2,tx-1.1,ty-.7);
  q(tx+4.0,ty+.2,tx+2.6,ty+4.6);q(tx+1.8,ty+7.4,tx-2.9,ty+6.8);
  q(11.1,2.4,11.3,5.1);q(9.5,7.4,5.8,7.6);
  q(.4,8.7,-5.3,6.1);g.closePath().fill(skin).stroke({color:ink,width:1.55,join:'round'});
  m(3.1,3.9);q(4.3,.2,8.6,-.2);g.stroke({color:shadow,width:1.05,cap:'round'});
  m(tx-2.6,ty+.3);q(tx-.6,ty+.5,tx-.5,ty+1.9);g.stroke({color:0xe5a27f,width:1.35,cap:'round'});
  m(-2.8,-5.5);q(-.8,-5.6,.6,-5.2);g.stroke({color:0xe5cfaa,width:1.7,cap:'round'});
}

function handAt(time: number): LocalFrame2D {
  const travel=tween(time,start(12),start(gripFrames.touch));
  const raise=tween(time,start(gripFrames.pickup),start(gripFrames.raised));
  const rock=tween(time,start(61),start(gripFrames.tilted));
  const settle=tween(time,start(gripFrames.lower),start(gripFrames.landed));
  const leave=tween(time,start(gripFrames.open),start(gripFrames.away));
  const hold=raise*(1-settle);
  const angle=mix(mix(1.67,reachHand.angle,travel),1.67,leave)-.272*rock*(1-settle);
  const origin: Point2 = [
    mix(mix(emptyHand[0],reachHand.origin[0],travel)+8*hold,emptyHand[0],leave),
    mix(mix(emptyHand[1],reachHand.origin[1],travel)-30*hold,emptyHand[1],leave),
  ];
  return {origin,angle,scale:1};
}

const gripTrack = createGripTrack({
  pickup:start(gripFrames.pickup),release:start(gripFrames.landed),
  initial:support,final:support,objectInHand,handAt,
});

export function gripPose(time: number) {
  const travel=tween(time,start(12),start(gripFrames.touch));
  const close=tween(time,start(gripFrames.touch),start(gripFrames.closed));
  const open=tween(time,start(gripFrames.release),start(gripFrames.open));
  const leave=tween(time,start(gripFrames.open),start(gripFrames.away));
  const hand=handAt(time);
  const {frame:atlas,owner}=gripTrack.sample(time);
  const artist:ArtistPose = {facing:1,walking:false,phase:0,view:'profile',
    headYaw:.18,torsoPitch:.12*travel*(1-leave)};
  const shoulder=artistRightShoulder(artist);
  const wrist:Point2=[(hand.origin[0]-artistPosition[0])/artistScale,(hand.origin[1]-artistPosition[1])/artistScale];
  const {joint:elbow}=solvePlanarLimb(shoulder,wrist,35,26,{bendSide:1,endAngle:hand.angle,
    wristRange:[-Math.PI,Math.PI],minFlexion:.07,maxFlexion:2.62});
  const actor:ArtistPose={...artist,rightArm:{elbow,wrist,externalHand:true}};
  return {actor,hand,atlas,elbow,wrist,shoulder,grip:close*(1-open),
    contact:time>=start(gripFrames.touch)&&time<start(gripFrames.open),
    supported:owner!=='hand',owner,aperture:travel*(1-leave),
    spinePoint:localPoint(spine,atlas),palmPoint:localPoint(palmContact,hand)};
}

function createDrawing(root: Container) {
  const view=new Container();
  root.addChild(view);
  view.scale.set(1.75);
  view.position.set(480-1.75*445,270-1.75*251);
  workshop(view);
  const bench=makeBench(view);
  const actor=new Graphics();
  actor.position.set(...artistPosition);
  actor.scale.set(artistScale);
  const fingers=new Graphics(),thumb=new Graphics();
  // The existing atlas keeps its title, covers and ribbon. Its projected spine
  // gets a narrow return so the front thumb and the far fingers read clearly.
  const spineReturn=new Graphics().poly([-35,-63,-27,-67,-27,0,-35,-3])
    .fill(0x38564b).stroke({color:0x263e39,width:1.5,join:'round'});
  spineReturn.moveTo(-32,-59).lineTo(-32,-8).stroke({color:0x65806a,width:1,cap:'round'});
  const atlas = new Container();
  bench.book.position.set(0,0);
  bench.ribbon.x = 7;
  atlas.addChild(spineReturn,fingers,bench.book);
  view.addChild(actor,atlas,thumb);
  return {actor,fingers,thumb,atlas};
}

export const bookbinderGripScene: SceneDefinition<ReturnType<typeof gripPose>,ReturnType<typeof createDrawing>> = {
  settings:bookbinderGripSettings,
  pose:gripPose,
  createDrawing,
  draw(drawing,pose){
    drawing.actor.clear();
    drawArtist(drawing.actor,pose.actor);
    drawing.atlas.position.set(...pose.atlas.origin);
    drawing.atlas.rotation=pose.atlas.angle;
    drawing.atlas.scale.set(pose.atlas.scale);
    // Keep the far fingers between the spine wall and the front cover.
    // Their world frame is independent of the atlas while the hand is free.
    const fingersInAtlas: LocalFrame2D = {
      origin:rotatePoint(inverseTransformPoint(pose.hand.origin,pose.atlas),-pose.atlas.angle),
      angle:pose.hand.angle-pose.atlas.angle,
      scale:pose.hand.scale/pose.atlas.scale,
    };
    drawing.fingers.clear();
    drawHand(drawing.fingers,fingersInAtlas,pose.grip,pose.aperture,true);
    drawing.thumb.clear();
    drawHand(drawing.thumb,pose.hand,pose.grip,pose.aperture,false);
  },
};
