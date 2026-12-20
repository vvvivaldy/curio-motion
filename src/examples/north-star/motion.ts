import {createTrajectory} from '../../core/trajectory';
import {tween} from '../../core/time';

// Frame, bearing in degrees, angular speed and acceleration in seconds.
// Zero velocity at each turning point, nonzero acceleration through the return.
const bearing=createTrajectory([
  [12,-114,0,0], [25,-37,185,-95], [39,23,0,-195],
  [62,-4.8,0,54], [81,.78,0,-13], [94,0,0,0],
].map(([frame,angle,v,a])=>({
  time:frame/24,position:[angle,0],velocity:[v,0],acceleration:[a,0],
})));

export function northPose(time:number){
  const degrees=bearing.sample(time).position[0];
  const frame=time*24;
  const flash=tween(frame,84,97)*(1-tween(frame,97,109));
  return {angle:degrees*Math.PI/180,flash,lit:tween(frame,81,98)};
}
