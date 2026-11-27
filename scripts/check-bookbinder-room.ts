import assert from 'node:assert/strict';
import type {Point2} from '../src/core/spatial';
import {gripPose} from '../src/examples/bookbinder/grip-scene';
import {roomPose} from '../src/examples/bookbinder/room-scene';
import {ground, roomDepths, roomEye, roomFocal, roomOffset, roomPlanCounts, roomProject, roomUnproject, worktop} from '../src/examples/bookbinder/room-perspective';
import {bookbinderRoomSettings} from '../src/examples/bookbinder/room-settings';

const {fps,durationInFrames}=bookbinderRoomSettings;
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8);
const screenContact=(point:Point2,x:number)=>roomProject(roomUnproject(point,0),x);
const distance=([ax,ay]:Point2,[bx,by]:Point2)=>Math.hypot(ax-bx,ay-by);

for (const [i,count] of roomPlanCounts.entries()) {
  const depths=roomDepths[count];
  assert.equal(new Set(depths).size,count);
  assert.equal(depths[7],0);
  assert.ok(depths.every((z,j)=>z>-roomFocal && (j===0 || z<=depths[j-1])));
  for (let frame=0;frame<durationInFrames;frame++) {
    const time=frame/fps;
    const shot=roomPose(time,false);
    const matrix=roomPose((i*durationInFrames+frame)/fps,true);
    assert.equal(matrix.index,i);
    assert.deepEqual(shot.grip,gripPose(time));
    assert.deepEqual(matrix.grip,shot.grip);
    close(shot.camera.x,matrix.camera.x);
    const {grip,camera}=matrix;
    const x=camera.x;
    const supported=grip.supported;

    const projectedFoot=roomProject([0,ground,0],x);
    close(projectedFoot[1],447);
    close(projectedFoot[0],roomEye[0]+roomOffset(0,x));
    if (supported) {
      const [baseX,baseY]=screenContact(grip.atlas.origin,x);
      const [left,frontY]=roomProject([-75,worktop,0],x);
      const [right]=roomProject([130,worktop,0],x);
      close(baseY,frontY);
      assert.ok(baseX>left && baseX<right);
    }
    for (const [a,b] of [
      [grip.thumbPoint,grip.farContact],
      ...grip.fingerPoints.map((p,j)=>[p,grip.nearContacts[j]] as const),
    ] as const) close(distance(screenContact(a,x),screenContact(b,x)),distance(a,b));
  }
  const parallax=depths.map(z=>Math.abs(roomOffset(z,87)-roomOffset(z,-87)));
  assert.ok(parallax.every((travel,j)=>j===0 || travel>=parallax[j-1]));
  assert.ok(parallax.at(-1)!-parallax[0]>60);
  console.log('PASS bookbinder-room',count,'plans, 144 frames,',parallax[0].toFixed(1),'to',parallax.at(-1)!.toFixed(1),'px travel');
}
