import assert from 'node:assert/strict';
import {pageMotion} from '../src/examples/last-page/motion';
import {pageFollow} from '../src/examples/page-follow/motion';
import {rotatePoint,type Point2} from '../src/core/spatial';
import {inspectFraming} from '../src/core/framing';
import {pageFollowSettings} from '../src/examples/page-follow/settings';

const original=pageMotion();
const samples=Array.from({length:432},(_,i)=>pageFollow(i/24));
for(let i=431;i>=0;i--){
  const t=i/24,{page:p,background}=samples[i],old=original(t);
  assert.deepEqual(pageFollow(t).page,p);
  assert.deepEqual(pageFollow(t).background,background);
  for(const field of ['front','frontWrist','frontElbow','back','backWrist','backElbow','lid','fly','perched','shot','f'] as const)
    assert.deepEqual(p[field],old[field],field+' f'+i);
  assert(p.eyeOpen>=0&&p.eyeOpen<=1);
  assert(Math.abs(p.eyeX)<=9&&Math.abs(p.eyeY)<=8);
  assert(Number.isFinite(background.ratio)&&background.ratio>0);
}
const {fps,durationInFrames}=pageFollowSettings;
for(const [from,through] of [[0,93],[166,291],[337,431]]){
  const margin=inspectFraming({width:1280,height:720,fps,durationInFrames},
    {from,through,margin:16,subject:'wide shot · bun, pencil, hands and light'},({frame})=>{
      const {page:p,view}=samples[frame];
      const u=-117-7*p.speed+5*p.surprise,h=-70-9*p.shock;
      const points:Point2[]=[];
      for(const [x,y,r] of [[u,h,79],[u-76,h-69,7],[u-31,h-35,41],
        [u+6,h-43,37],[-12,-163,1],[110,-158,3],[-100,-126,0],[28,-151,12]]){
        const [a,b]=rotatePoint([x,y],p.headTilt);
        points.push([p.face[0]+a,p.face[1]+b-r]);
      }
      points.push(p.front,p.back,[p.front[0],p.front[1]+23],p.fly);
      return {view,points:points.map(([x,y])=>[x,-y,0])};
    });
  assert(margin.pass,JSON.stringify(margin.first));
}
assert(samples[244].page.eyeOpen>original(244/24).eyeOpen);
assert(samples[244].page.eyeY< -2.5);
assert(samples[324].page.eyeY>0);
console.log('PASS 432 reverse page poses with matching hands, lid, flight, cuts, wide-shot boundary and eye transfer');
