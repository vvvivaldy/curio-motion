import assert from 'node:assert/strict';
import { bookbinderSettings } from '../src/examples/bookbinder/settings';
import { studioPose } from '../src/examples/bookbinder/scene';
import { benchDepth, floorPoint, studioCamera } from '../src/examples/bookbinder/floor';
import { artistHip } from '../src/examples/bookbinder/artist';

// Independent contour evaluation. The two shoe curves meet the flat sole.
function lowestPoint(angle:number) {
  let bottom=-Infinity;
  for(const [a,b,c] of [[[-10,0],[-15,0],[-14,-5]],[[25,-4],[27,-1],[23,0]]]){
    for(let i=0;i<=100;i++){
      const t=i/100,u=1-t;
      const x=u*u*a[0]+2*u*t*b[0]+t*t*c[0];
      const y=u*u*a[1]+2*u*t*b[1]+t*t*c[1];
      bottom=Math.max(bottom,x*Math.sin(angle)+(y+10)*Math.cos(angle));
    }
  }
  return bottom;
}
let supportCount=0, maxContactError=0;
const gaps={front:Infinity,back:Infinity};
const rear=floorPoint(0,benchDepth.back)[1],front=floorPoint(0,benchDepth.front)[1];
for(let tick=0;tick<=4*(bookbinderSettings.durationInFrames-1);tick++) {
  const pose=studioPose(tick/(4*bookbinderSettings.fps));
  if(pose.sample.mode!=='outbound'&&pose.sample.mode!=='return') continue;
  for(const layer of ['near','far'] as const) {
    const leg=pose.artist[layer==='near'?'nearLeg':'farLeg']!;
    const side=pose.artist.facing===1 ? (layer==='near'?'right':'left') : (layer==='near'?'left':'right');
    if(!pose.sample.feet[side].planted)continue;
    const soleY=pose.y+(leg.ankle[1]+lowestPoint(leg.angle))*studioCamera.scale;
    const groundY=layer==='near'?pose.nearGroundY:pose.farGroundY;
    maxContactError=Math.max(maxContactError,Math.abs(soleY-groundY));
    gaps[pose.behind?'back':'front']=Math.min(gaps[pose.behind?'back':'front'],pose.behind?rear-soleY:soleY-front);
    supportCount++;
  }
}
assert.ok(supportCount>600);
assert.ok(maxContactError<.02,`sole/floor error ${maxContactError}`);
assert.ok(gaps.front>14&&gaps.back>14,`table clearance ${JSON.stringify(gaps)}`);
const start=studioPose(0),leg=start.artist.nearLeg!,hip=artistHip(start.artist,'near');
const a=[leg.knee[0]-hip[0],leg.knee[1]-hip[1]],b=[leg.ankle[0]-leg.knee[0],leg.ankle[1]-leg.knee[1]];
const restFlex=Math.acos(Math.min(1,(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b))))*180/Math.PI;
assert.ok(restFlex<20,`rest flexion ${restFlex}`);
console.log('Bookbinder grounded poses',JSON.stringify({supportCount,maxContactError,gaps,restFlex}));
