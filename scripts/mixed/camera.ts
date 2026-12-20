export type CameraMove='A'|'B';
export type Position=readonly [number,number,number];

export function cameraAt(frame:number,move:CameraMove) {
  if(!Number.isInteger(frame)||frame<0||frame>=96||!['A','B'].includes(move)) throw Error('Invalid top frame or camera');
  const f=frame/95,u=f*f*(3-2*f);
  const angle=move==='A'?-.24+.56*u:.8-.98*u;
  const elevation=move==='A'?.24-.09*u:.48-.19*u;
  const radius=move==='A'?9.6-1.18*u:8.7+.86*u;
  const aim=1.81,fov=33;
  const eye:Position=[radius*Math.cos(elevation)*Math.sin(angle),
    aim+radius*Math.sin(elevation),radius*Math.cos(elevation)*Math.cos(angle)];
  return {eye,angle,elevation,radius,aim,fov};
}
export type Lens=ReturnType<typeof cameraAt>;

// Right-handed, Y up, screen Y down. Points follow the same vertical field
// of view as the 3D camera without requiring Three on the PNG compositor.
export function screenPoint(camera:Lens,[x,y,z]:Position) {
  const {angle,elevation,fov,radius,aim}=camera;
  const side=x*Math.cos(angle)-z*Math.sin(angle);
  const along=x*Math.sin(angle)+z*Math.cos(angle);
  const up=(y-aim)*Math.cos(elevation)-along*Math.sin(elevation);
  const depth=radius-(y-aim)*Math.sin(elevation)-along*Math.cos(elevation);
  if(depth<=0) throw Error('Point behind the camera');
  const px=360/Math.tan(fov*Math.PI/360)/depth;
  return [640+side*px,360-up*px] as const;
}
