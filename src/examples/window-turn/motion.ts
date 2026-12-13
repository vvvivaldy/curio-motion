import type {Vec3,Point2} from '../../core/spatial';
import {projectPerspective,type PerspectiveCamera} from '../../core/perspective';
import {yawFrame3,pointInFrame3} from '../../core/frame3';
import {mix,tween} from '../../core/time';
import {windowTurnSettings} from './settings';
import {eventFrames} from '../event-frames';

export const hinge:Vec3=[365,0,-12];
export const panelWidth=428;
export const openAngle=52;
export const windowEvents=eventFrames(windowTurnSettings,{
 reach:6,touch:26,grip:34,turn:40,stop:79,release:90,clear:100,rest:114,
});
export const sashViews=['front','side'] as const;
export type View=typeof sashViews[number];
export function windowPose(seconds:number,view:View='front',degrees=openAngle){
 if(!Number.isFinite(degrees)||degrees<20||degrees>58)throw Error('Use an opening between 20° and 58°');
 const f=seconds*windowTurnSettings.fps,e=windowEvents,s=(a:number,b:number)=>tween(f,a,b);
 const turn=s(e.turn,e.stop);
 const angle=(5+(degrees-5)*turn)*Math.PI/180;
 const lens:PerspectiveCamera={x:view==='front'?162:-279,y:view==='front'?68:161,z:-1360,focal:view==='front'?1240:1140};
 const centre:Point2=[640+(lens.x-23)*lens.focal/1360,345-(lens.y??0)*lens.focal/1360];
 const frame=yawFrame3(hinge,-angle);
 const world=(u:number,y:number,d:number)=>pointInFrame3(frame,[u-panelWidth,y,d]);
 const approach=s(e.reach,e.touch),curl=s(e.touch,e.grip)-s(e.release,e.clear);
 const out=s(e.clear-1,e.rest);
 const gap=1-approach+out;
 const edge=world(0,0,0);
 // Pads turn with the contact plane, the carpus stays aligned with the arm.
 // Once clear the entire hand is free to rotate back into its relaxed shape.
 const reset=s(e.clear,e.rest);
 const lateral=187*gap,vertical=155*gap+220*reset;
 const at=(u:number,y:number,d:number):Vec3=>{
  const q=world(u,y,d);
  return [mix(q[0],edge[0]+u,reset)-lateral,y-vertical,mix(q[2],edge[2]+d,reset)-65*gap];
 };
 const wrist:Vec3=[edge[0]-126-lateral,-42-vertical,edge[2]-47-65*gap];
 const palm:Vec3=[edge[0]-47-lateral,-3-vertical,edge[2]-19-65*gap];
 const fingers=[0,1,2,3].map(i=>{
  const y=43-i*24;
  const base:Vec3=[edge[0]-34-lateral,y-17-vertical,edge[2]-3-65*gap];
  const mid=at(-19,y+1,13);
  const tip=at(mix(-14,28-Math.abs(1-i)*5,curl)+reset*29,y-6*curl+reset*(11-6*i),28);
  return {base,mid,tip};
 });
 const thumb=at(mix(-22,10,curl),-5+43*(1-curl),-22);
 const corner=world(0,-242,0);
 const projectShadow=([x,y,z]:Vec3):Vec3=>[x-.64*(y+265),-265,z-.48*(y+265)];
 function clip(points:Vec3[],limit:number,sign:number){
  const keep=(q:Vec3)=>sign*(q[2]-limit)>=0;
  const output:Vec3[]=[];
  points.forEach((start,i)=>{
   const end=points[(i+1)%points.length];
   if(keep(start))output.push(start);
   if(keep(start)!==keep(end)){
    const k=(limit-start[2])/(end[2]-start[2]);
    output.push([mix(start[0],end[0],k),-265,limit]);
   }
  });
  return output;
 }
 const shade=(l:number,r:number,b:number,t:number)=>{
  const points=[world(l,b,0),world(r,b,0),world(r,t,0),world(l,t,0)].map(projectShadow);
  return clip(clip(points,-147,1),44,-1);
 };
 const shadow=[shade(0,56,-242,244),shade(56,panelWidth,-242,-208),shade(205,221,-208,207),
    shade(56,panelWidth,64,81),shade(panelWidth-33,panelWidth,-208,244)].filter(q=>q.length>2);
 return {f,frame,turn,angle,lens,centre,wrist,palm,fingers,thumb,gap,curl,corner,shadow,
  hingeTop:world(panelWidth,244,0),hingeBase:world(panelWidth,-242,0)};
}
export type WindowPose=ReturnType<typeof windowPose>;
export const projectWindow=(p:WindowPose,point:Vec3)=>projectPerspective(point,p.lens,p.centre);
