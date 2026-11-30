import type {Point2,Vec3} from './spatial';

/** World Y points up and depth increases away from the camera. */
export interface PerspectiveCamera {
  readonly x:number;
  readonly y?:number;
  readonly z:number;
  readonly focal:number;
}

export function perspectiveScale(depth:number,camera:Pick<PerspectiveCamera,'z'|'focal'>):number {
  const distance=depth-camera.z;
  const scale=camera.focal/distance;
  if(!Number.isFinite(distance)||distance<=0||!Number.isFinite(scale)||scale<=0)
    throw new RangeError('Perspective projection requires positive finite focal length and distance');
  return scale;
}

/** Projects an aligned world point to a Y-down drawing. The caller supplies the optical centre. */
export function projectPerspective([x,y,z]:Vec3,camera:PerspectiveCamera,centre:Readonly<Point2>):Point2 {
  const scale=perspectiveScale(z,camera);
  const screen:Point2=[centre[0]+(x-camera.x)*scale,centre[1]+((camera.y??0)-y)*scale];
  if(!screen.every(Number.isFinite)) throw new RangeError('Perspective point must project to finite coordinates');
  return screen;
}
