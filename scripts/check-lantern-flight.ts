import assert from 'node:assert/strict';
import {lanternEvents, lanternLayout, lanternPose, lanternRelease, type Point} from '../src/examples/lantern-flight/motion';
import {lanternFlightSettings} from '../src/examples/lantern-flight/settings';

const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
const {contact,landing} = lanternEvents;
for(const [name,layout] of Object.entries({
  original:lanternLayout,
  shifted:{pivot:{x:503,y:41}, cushion:{x:617,y:282}, brass:{x:592,y:308},coverDelay:10},
})) {
  const at=(f:number)=>lanternPose(f/24,layout);
  const holding=Array.from({length:lanternRelease-contact+1},(_,i)=>at(contact+i));
  const error=Math.max(...holding.map(p=>distance(p.touch,p.grip)));
  const jumps=[contact-1,contact,lanternRelease-1,lanternRelease].map(f=>distance(at(f).body,at(f+1).body));
  assert.ok(error<.01 && Math.max(...jumps)<5);
  assert.ok(distance(at(contact-1).grip,at(contact-1).touch)>1);
  assert.ok(distance(at(lanternRelease+1).grip,at(lanternRelease+1).touch)>1);
  const foot=(f:number)=>at(f).body.y+13;
  assert.ok(foot(landing-1)<layout.cushion.y-1 && foot(landing)===layout.cushion.y);
  const lights=at(landing);
  assert.ok(lights.clothLight.energy>.5 && lights.brassLight.energy>.5);
  assert.equal(lights.clothLight.x,layout.cushion.x-18);
  assert.equal(lights.brassLight.x,layout.brass.x);
  const dark=at(landing+layout.coverDelay+7);
  assert.equal(dark.clothLight.energy+dark.brassLight.energy,0);
  let minMargin=Infinity;
  for(let f=0;f<lanternFlightSettings.durationInFrames;f++) {
    const {body,camera,roomPan,screenX,source} = at(f);
    const sx=(x:number)=>360+(x-camera.x)*camera.zoom;
    const sy=(y:number)=>200+(y-camera.y)*camera.zoom;
    assert.ok(Math.abs(screenX-sx(source.x)/720)<1e-12 && Math.abs(roomPan)<=1);
    minMargin=Math.min(minMargin,sx(body.x-38),720-sx(body.x+24),sy(body.y-43),400-sy(body.y+16));
  }
  assert.ok(minMargin>10);
  console.log(name,{maxGripError:error,maxSwitchTravel:Math.max(...jumps),minMargin});
}
