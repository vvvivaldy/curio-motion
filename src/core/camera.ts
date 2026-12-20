import {add3,sub3,unit3,cross3,scale3,dot3,vectorFromFrame3,validateFrame3,yawFrame3,vectorInFrame3,type Frame3} from './frame3';
import {projectPerspective,perspectiveScale} from './perspective';
import {createTrajectory} from './trajectory';
import {mix,tween} from './time';
import type {Point2,Vec3} from './spatial';

/** World +Y up. Focal length is in pixels at the drawing resolution. Angles in radians. */
export interface CameraPose {
  readonly position:Vec3;
  readonly target:Vec3;
  readonly focal:number;
  readonly roll?:number;
}
export interface CameraKey extends CameraPose {readonly time:number}
const finite=(values:number[])=>values.every(Number.isFinite);
function check({position,target,focal,roll=0}:CameraPose){
  const length=Math.hypot(...sub3(target,position));
  if(position.length!==3||target.length!==3||!finite([...position,...target,length,focal,roll])||length<1e-9||focal<=0)
    throw new RangeError('Expected finite camera data, positive focal length and distinct eye and target');
  return length;
}

/** Build once per sample. A vertical shot needs an explicit nonparallel up vector.
 * Reject a singular view rather than silently rotating a whole shot by half a turn. */
export function cameraView(pose:CameraPose,centre:Readonly<Point2>,up:Vec3=[0,1,0]){
  const focusDistance=check(pose);
  if(!finite([...centre]))throw new RangeError('Expected a finite optical centre');
  const z=unit3(sub3(pose.target,pose.position));
  const right=cross3(unit3(up),z);
  if(Math.hypot(...right)<1e-6)throw new RangeError('View parallel to up. Choose a different up vector for this shot.');
  const x=unit3(right),y=cross3(z,x);
  const roll=pose.roll??0,c=Math.cos(roll),s=Math.sin(roll);
  const frame:Frame3={origin:[...pose.position],x:add3(scale3(x,c),scale3(y,s)),y:add3(scale3(y,c),scale3(x,-s)),z};
  validateFrame3(frame);
  const camera={x:0,y:0,z:0,focal:pose.focal};
  const optical:Point2=[...centre];
  const depth=(point:Vec3)=>{
    const d=dot3(sub3(point,frame.origin),z);
    if(!Number.isFinite(d))throw new RangeError('Expected a finite point and depth');
    return d;
  };
  const project=(point:Vec3)=>projectPerspective(vectorFromFrame3(frame,sub3(point,frame.origin)),camera,optical);
  const scaleAt=(point:Vec3)=>perspectiveScale(depth(point),camera);
  return {frame,focusDistance,depth,project,scaleAt};
}
export type CameraView=ReturnType<typeof cameraView>;

/** Quintic moves between setups, with a complete hold on each key.
 * For cuts, select tracks at an integer frame. Angles can be unwrapped. */
export function createCameraTrack(keys:readonly CameraKey[]){
  keys.forEach(check);
  const curve=(pick:(key:CameraKey)=>Point2)=>createTrajectory(
    keys.map(key=>({time:key.time,position:pick(key)})));
  const xy=curve(k=>[k.position[0],k.position[1]]);
  const zf=curve(k=>[k.position[2],k.focal]);
  const aim=curve(k=>[k.target[0],k.target[1]]);
  const zr=curve(k=>[k.target[2],k.roll??0]);
  return (t:number):CameraPose=>{
    const [x,y]=xy.sample(t).position,[z,focal]=zf.sample(t).position;
    const [a,b]=aim.sample(t).position,[d,roll]=zr.sample(t).position;
    const p:CameraPose={position:[x,y,z],target:[a,b,d],focal,roll};
    check(p);
    return p;
  };
}

/** Positive distance moves the camera towards its fixed subject. */
export function dolly(p:CameraPose,distance:number):CameraPose{
  const length=check(p);
  if(!Number.isFinite(distance)||length-distance<1e-9)throw new RangeError('Dolly must stay on the near side of the target');
  const moved={...p,position:add3(p.position,scale3(sub3(p.target,p.position),distance/length))};
  check(moved);
  return moved;
}
export function zoom(p:CameraPose,focal:number):CameraPose{
  const moved={...p,focal};
  check(moved);
  return moved;
}
/** Rotate the eye around the world Y axis through the target, retaining radius. */
export function orbit(p:CameraPose,angle:number):CameraPose{
  check(p);
  const moved={...p,position:add3(p.target,vectorInFrame3(yawFrame3([0,0,0],angle),sub3(p.position,p.target)))};
  check(moved);
  return moved;
}
/** Read a subject's earlier position directly. A lag of zero tracks the current frame. */
export function followTarget(p:CameraPose,t:number,subject:(seconds:number)=>Vec3,lag:number):CameraPose{
  if(!finite([lag,t,t-lag])||lag<0)throw new RangeError('Expected nonnegative lag in seconds');
  const moved={...p,target:subject(t-lag)};
  check(moved);
  return moved;
}

export interface Shake {
  readonly seed:number;
  readonly start:number;
  readonly duration:number;
  readonly frequencyHz:number;
  /** Maximum translation in world units in each of the camera's two image axes. */
  readonly amplitude:Readonly<Point2>;
}
function noise(seed:number,i:number){
  let k=Math.imul(i+1,0x9e3779b1)^seed;
  k=Math.imul(k^(k>>>16),0x7feb352d);
  k=Math.imul(k^(k>>>15),0x846ca68b);
  return ((k^(k>>>16))>>>0)/2147483648-1;
}
/** Smooth, bounded, seeded translation with a finite envelope. Does not change aim direction. */
export function shakeCamera(p:CameraPose,t:number,{seed,start,duration,frequencyHz,amplitude}:Shake):CameraPose{
  const end=start+duration;
  check(p);
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!finite([t,start,duration,end,frequencyHz,...amplitude])
    ||!(start<end)||frequencyHz<=0||duration*frequencyHz>0x7ffffffe||amplitude.some(a=>a<0))
    throw new RangeError('Invalid shake interval, frequency, seed or amplitude');
  if(t<=start||t>=end)return p;
  const u=(t-start)/duration,phase=(t-start)*frequencyHz,k=Math.floor(phase);
  const gate=tween(u,0,.18)*(1-tween(u,.61,1));
  const n=(channel:number)=>mix(noise(channel,k),noise(channel,k+1),tween(phase,k,k+1))*gate;
  const {frame}=cameraView(p,[0,0]);
  const delta=add3(scale3(frame.x,n(seed)*amplitude[0]),scale3(frame.y,n(seed^0x6a09e667)*amplitude[1]));
  const moved={...p,position:add3(p.position,delta),target:add3(p.target,delta)};
  check(moved);
  return moved;
}
