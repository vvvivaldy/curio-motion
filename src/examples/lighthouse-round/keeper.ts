import type {Graphics} from 'pixi.js';
import type {Point2} from '../../core/spatial';
import {limbShape} from '../../core/limb';
import {clamp,mix} from '../../core/time';
import {line,polygon} from './harbor';
import {localPoint,project,projectionScale,viewHeading,type LighthousePose} from './motion';

type Projection = ReturnType<typeof getProjection>;
const getProjection = (cameraX:number) => (point:Parameters<typeof project>[0]) => project(point,cameraX);
const ink = 0x37494b;
const coatPen = {color:0x644b3c,width:2.35};
const bootPen = {color:0x2b3c40,width:1.45};

function limb(g:Graphics,points:readonly [Point2,Point2,Point2],widths:readonly [number,number,number],
  fill:number,pen:{color:number,width:number}) {
  const shape = limbShape(points[0],points[1],points[2],widths,{jointSmoothing:.55});
  const {start,curves} = shape.contour;
  g.moveTo(...start);
  for (const {c1,c2,to} of curves) g.bezierCurveTo(...c1,...c2,...to);
  g.closePath().fill(fill).stroke({join:'round',...pen});
}

function leg(g:Graphics,part:LighthousePose['legs'][number],p:Projection,near:boolean) {
  const {hip,knee,boot,foot} = part;
  const scale = projectionScale(hip[2]);
  const [a,b,c] = [p(hip),p(knee),p(boot.ankle)];
  limb(g,[a,b,c],[23*scale,18*scale,13*scale],near ? 0x58646a : 0x444e53,{color:ink,width:1.95});
  const seam:Point2[] = [[a[0]+4*scale,a[1]],[b[0]+4*scale,b[1]+3*scale],[c[0]+3*scale,c[1]-8*scale]];
  line(g,seam,{color:near?0x778084:0x5c666a,width:1.25,alpha:.68});
  const [left,right] = boot.profile;
  const [front,back] = left[0][2] > right[0][2] ? [right,left] : [left,right];
  const face = (indices:number[],color:number) =>
    polygon(g,[...indices.map(i=>p(front[i])),...indices.slice().reverse().map(i=>p(back[i]))],color,bootPen);
  polygon(g,back.map(p),0x2d3b40,bootPen);
  face([5,6,7],near?0x526061:0x444f51);
  face([1,2,3,4,5],near?0x435154:0x354248);
  face([-1,0,1,2].map(i=>(i+front.length)%front.length),0x28373b);
  polygon(g,front.map(p),near?0x39494d:0x314147,bootPen);
  const lateral = front === left ? -8 : 8;
  const detail = (forward:number,height:number) => p(boot.transform(lateral,forward,height));
  line(g,[detail(-12,4),detail(25,4)],{color:0x6b7472,width:1.05,alpha:.85});
  line(g,[detail(-11,20),detail(5,20)],{color:0x77817a,width:1.3,alpha:near?.78:.53});
  const welt = p(boot.transform(0,27,7));
  if (Math.cos(foot.heading) ** 2 < .65) {
    line(g,[detail(28,7),welt],{color:0x727a75,width:1,alpha:.67});
  }
}

function arm(g:Graphics,part:LighthousePose['arms'][number],p:Projection,near:boolean) {
  const {shoulder,elbow,wrist,knuckles} = part;
  const scale = projectionScale(shoulder[2]);
  const [a,b,c,d] = [p(shoulder),p(elbow),p(wrist),p(knuckles)];
  const [dx,dy] = [d[0]-c[0],d[1]-c[1]], length = Math.hypot(dx,dy);
  const tangent:Point2 = [dx/length,dy/length], perpendicular:Point2 = [-tangent[1],tangent[0]];
  const h = (along:number,side:number):Point2 => [
    c[0]+scale*(along*tangent[0]+side*perpendicular[0]),
    c[1]+scale*(along*tangent[1]+side*perpendicular[1]),
  ];
  g.moveTo(...h(-4,-5)).quadraticCurveTo(...h(1,-7),...h(5,-6))
    .quadraticCurveTo(...h(4,-10),...h(8,-8)).lineTo(...h(13,-4))
    .quadraticCurveTo(...h(18,-1),...h(15,4)).quadraticCurveTo(...h(13,7),...h(8,6))
    .lineTo(...h(-4,4)).closePath().fill(near ? 0xbe8b6d : 0xa67c62)
    .stroke({color:0x5d4a40,width:1.55,join:'round'});
  line(g,[h(9,-3),h(12,-2),h(14,1)],{color:0x885d4a,width:.95,alpha:.76});
  limb(g,[a,b,c],[21*scale,16*scale,13*scale],near?0xc7894d:0xa77144,
    {color:0x6c5141,width:near?2.05:1.75});
  line(g,[h(-6,-6),h(-5,6)],{color:near?0xe6ae70:0xc79059,width:1.7});
  line(g,[[mix(b[0],c[0],.12)-3*scale,mix(b[1],c[1],.12)],
    [mix(b[0],c[0],.73)-3*scale,mix(b[1],c[1],.73)]],{color:0xe0a368,width:1.4,alpha:near?.80:.48});
}

function body(g:Graphics,pose:LighthousePose,p:Projection) {
  const {torsoRoot:root,heading} = pose;
  const local = (lat:number,y:number,fwd:number) => p(localPoint(root,heading,lat,y,fwd));
  const band = (height:number,width:number,depth:number,forward:number) => {
    const ring = Array.from({length:48},(_,i) => {
      const a = i/48*Math.PI*2;
      return local(Math.cos(a)*width,height,forward+Math.sin(a)*depth);
    });
    // Use the visible half-width from the same world section in every view.
    const first = ring.reduce((a,b)=>a[0]<b[0]?a:b);
    const last = ring.reduce((a,b)=>a[0]>b[0]?a:b);
    return [first,last] as const;
  };
  const [l0,r0] = band(239,14,12,3);
  const [l1,r1] = band(228,31,22,3);
  const [l2,r2] = band(185,27,19,1);
  const [l3,r3] = band(127,34,26,-4);
  const [l4,r4] = band(112,39,29,-7);
  const scale = projectionScale(root[2]);
  const center = local(0,112,-7);
  g.moveTo(...l0).quadraticCurveTo(l1[0]+2*scale,l0[1],...l1)
    .quadraticCurveTo(l1[0]-2*scale,l2[1]-18*scale,...l2)
    .quadraticCurveTo(l3[0]+2*scale,l3[1]-12*scale,...l3).lineTo(...l4)
    .quadraticCurveTo(center[0],center[1]+12*scale,...r4).lineTo(...r3)
    .quadraticCurveTo(r2[0]+.5*scale,r2[1]+15*scale,...r2)
    .quadraticCurveTo(r1[0]+2*scale,l2[1]-22*scale,...r1)
    .quadraticCurveTo(r1[0]-2*scale,r0[1]+1,...r0)
    .quadraticCurveTo((l0[0]+r0[0])/2,l0[1]-4*scale,...l0).closePath().fill(0xc18b50);
  const midX = center[0]+3*scale;
  const yHem = center[1]+5*scale;
  g.moveTo(...l1).quadraticCurveTo(l1[0]+8*scale,l1[1]+6*scale,l1[0]+13*scale,l1[1]+27*scale)
    .quadraticCurveTo(l2[0]+15*scale,l2[1]+20*scale,midX,yHem)
    .quadraticCurveTo(l4[0]+10*scale,l4[1]+3*scale,...l4)
    .lineTo(...l3).quadraticCurveTo(l2[0]+1*scale,l2[1]+13*scale,...l2)
    .quadraticCurveTo(l1[0]-2*scale,l2[1]-17*scale,...l1).closePath().fill(0xad7647);
  g.moveTo(...l0).quadraticCurveTo(l1[0]+2*scale,l0[1],...l1)
    .quadraticCurveTo(l1[0]-2*scale,l2[1]-18*scale,...l2)
    .quadraticCurveTo(l3[0]+2*scale,l3[1]-12*scale,...l3).lineTo(...l4)
    .quadraticCurveTo(center[0],center[1]+12*scale,...r4).lineTo(...r3)
    .quadraticCurveTo(r2[0]+.5*scale,r2[1]+15*scale,...r2)
    .quadraticCurveTo(r1[0]+2*scale,l2[1]-22*scale,...r1)
    .quadraticCurveTo(r1[0]-2*scale,r0[1]+1,...r0).stroke({join:'round',cap:'round',...coatPen});
  const hem:Point2 = [center[0],center[1]+6*scale];
  g.moveTo(l4[0]+4*scale,l4[1]-6*scale).quadraticCurveTo(...hem,r4[0]-4*scale,r4[1]-6*scale)
    .stroke({color:0xe6af73,width:1.3,alpha:.84,cap:'round'});
  const bearing = viewHeading(heading,root,pose.cameraX);
  const front = -Math.sin(bearing);
  const faceward = Math.cos(bearing);
  for (const s of [-1,1]) {
    if (s * faceward < -.12) continue;
    const at = (left:Point2,right:Point2,t:number):Point2 => [mix(left[0],right[0],t),mix(left[1],right[1],t)];
    const bias = .50 + s*(.12+ .22*Math.abs(faceward));
    const [sx,sy] = at(l2,r2,bias);
    line(g,[[sx-7*scale,sy+21*scale],[sx+8*scale,sy+16*scale]],
      {color:0x7d5a43,width:1.7});
    line(g,[[sx-6*scale,sy+24*scale],[sx+7*scale,sy+20*scale]],
      {color:0xe8b579,width:1.15});
  }
  if (front > -.32) {
    const seamX = (l2[0]+r2[0])/2+faceward*(r2[0]-l2[0])*.39;
    g.moveTo((l0[0]+r0[0])/2+faceward*9*scale,l0[1]+10*scale)
      .quadraticCurveTo(seamX,l2[1]+8*scale,center[0]+faceward*(r4[0]-l4[0])*.36,center[1]+4*scale)
      .stroke({color:0x80583d,width:1.65,alpha:clamp((front+.32)*2.5)});
    for (const delta of [11,26,41]) {
      g.circle(seamX-faceward*5*scale,l2[1]-delta*scale,1.65*scale).fill({color:0x664c3b,alpha:clamp((front+.32)*2.5)});
    }
  } else {
    g.moveTo((l1[0]+r1[0])/2,l1[1]+8*scale).quadraticCurveTo((l2[0]+r2[0])/2-3*scale,l2[1]+13*scale,
      center[0]-1.5*scale,center[1]+4*scale).stroke({color:0x946442,width:1.25,alpha:clamp((-front-.32)*2)});
  }
}

function head(g:Graphics,pose:LighthousePose,p:Projection) {
  const {torsoRoot:root,heading,headHeading,cameraX} = pose;
  const center = localPoint(root,heading,0,266,6);
  const [cx,cy] = p(center);
  const scale = projectionScale(center[2]);
  const bearing = viewHeading(headHeading,center,cameraX);
  const profile = Math.cos(bearing);
  const front = -Math.sin(bearing);
  const width = mix(20,22,Math.abs(profile));
  const at = (x:number,y:number):Point2 => [cx+x*scale,cy+y*scale];
  const scarfP = (x:number,y:number) => at(x+profile*2,y);
  const scarfInk = {color:0x4c5a4c,width:1.75};
  const tail = localPoint(root,heading,10,202,-30);
  const [tx,ty] = p(tail);
  g.moveTo(...scarfP(-11,21)).quadraticCurveTo(tx-4*scale,ty-22*scale,tx-13*scale,ty-3*scale)
    .lineTo(tx+4*scale,ty+1*scale).quadraticCurveTo(tx+11*scale,ty-14*scale,...scarfP(9,22))
    .closePath().fill(0x7e8a72).stroke({join:'round',...scarfInk});
  line(g,[[tx-8*scale,ty-5*scale],[tx+5*scale,ty-2*scale]],{color:0xa9a583,width:1.4});
  g.moveTo(...at(-width,-10)).quadraticCurveTo(...at(-width-3,13),...at(-10,21)).lineTo(...at(-9,31))
    .quadraticCurveTo(...at(0,37),...at(12,29)).lineTo(...at(13,20))
    .quadraticCurveTo(...at(width+3,14),...at(width,-11)).quadraticCurveTo(...at(0,-25),...at(-width,-10))
    .closePath().fill(0x584d43).stroke({color:0x453f3a,width:1.9,join:'round'});
  const visibility = clamp((front+.62)*1.65);
  if (visibility > 0) {
    const sign = profile < 0 ? -1 : 1;
    const face = (x:number,y:number) => at(x*sign,y);
    const nose = mix(19,28,Math.abs(profile));
    const cheek = mix(-16,-3,Math.abs(profile));
    const faceShift = (1-visibility)*17;
    const lip = (x:number,y:number) => face(x+faceShift,y);
    g.moveTo(...face(cheek+faceShift,-11)).quadraticCurveTo(...face(9,-16),...face(18,-10))
      .lineTo(...face(nose-5,-2)).quadraticCurveTo(...face(nose+1,3),...face(nose,5))
      .lineTo(...face(nose-6,7)).quadraticCurveTo(...face(nose-6,20),...face(11,22))
      .quadraticCurveTo(...face(3,22),...face(1,28)).lineTo(...face(cheek*.45+faceShift,24))
      .lineTo(...face(cheek+faceShift,13)).quadraticCurveTo(...face(cheek-3+faceShift,1),...face(cheek+faceShift,-11))
      .closePath().fill({color:0xc68d70,alpha:visibility})
      .stroke({color:0x664d42,width:1.55,alpha:visibility,join:'round'});
    g.ellipse(...face(8+faceShift*.5,9.2),6.8*scale,4.4*scale)
      .fill({color:0xad684f,alpha:.32*visibility});
    if (front > .70) {
      g.circle(...face(-6,1),1.65*scale).fill({color:ink,alpha:visibility});
    }
    const eye = 13+Math.abs(profile)*4;
    g.circle(...face(eye,1),1.68*scale).fill({color:0x3e423d,alpha:visibility});
    g.moveTo(...face(eye-3,-3)).quadraticCurveTo(...face(eye,-4.5),...face(eye+3,-3))
      .stroke({color:0x795241,width:1.05,cap:'round',alpha:.88*visibility});
    g.moveTo(...lip(13-faceShift*.65,13)).quadraticCurveTo(...lip(16-faceShift*.65,14),...lip(19-faceShift*.65,12))
      .stroke({color:0x815449,width:1,cap:'round',alpha:visibility});
  }
  const tilt = -profile*3.6;
  g.moveTo(...at(-width-3,-6-tilt)).quadraticCurveTo(...at(-width-7,-22),...at(-width+1,-31))
    .quadraticCurveTo(...at(-8,-42),...at(7,-39)).quadraticCurveTo(...at(width+4,-36),...at(width+4,-11+tilt))
    .quadraticCurveTo(...at(0,-13),...at(-width-3,-6-tilt)).closePath().fill(0x384e58)
    .stroke({color:0x304149,width:2,join:'round'});
  g.moveTo(...at(-width-4,-12-tilt)).quadraticCurveTo(...at(0,-14),...at(width+4,-17+tilt))
    .lineTo(...at(width+6,-9+tilt)).quadraticCurveTo(...at(0,-4),...at(-width-3,-5-tilt))
    .closePath().fill(0x526974).stroke({color:0x33484f,width:1.45,join:'round'});
  for (const x of [-17,-11,-5,1,7,13,19]) {
    const crown = -36 + Math.abs(x)*.47 + 2*Math.abs(profile);
    g.moveTo(...at(x,crown)).quadraticCurveTo(...at(x-3,-27),...at(x+profile*2,-15+tilt*x/23))
      .stroke({color:0x748587,width:1.1,alpha:.55,cap:'round'});
    line(g,[at(x,-12+tilt*x/23),at(x+1,-7+tilt*x/23)],{color:0x849293,width:1.05,alpha:.65});
  }
  g.moveTo(...scarfP(-15,24)).quadraticCurveTo(...scarfP(-1,26),...scarfP(16,21))
    .lineTo(...scarfP(20,32)).quadraticCurveTo(...scarfP(0,40),...scarfP(-17,34))
    .closePath().fill(0x75836d).stroke({join:'round',...scarfInk});
  g.moveTo(...scarfP(-12,28)).quadraticCurveTo(...scarfP(0,31),...scarfP(16,26))
    .stroke({color:0xa7aa88,width:1.5,cap:'round'});
}

export function paintKeeper(g:Graphics,pose:LighthousePose) {
  const p = getProjection(pose.cameraX);
  const legs = pose.legs.slice().sort((a,b)=>(b.hip[2]+b.knee[2]+b.foot.position[2])-(a.hip[2]+a.knee[2]+a.foot.position[2]));
  const arms = pose.arms.slice().sort((a,b)=>b.elbow[2]-a.elbow[2]);
  leg(g,legs[0],p,false);
  leg(g,legs[1],p,true);
  arm(g,arms[0],p,false);
  body(g,pose,p);
  arm(g,arms[1],p,true);
  head(g,pose,p);
}
