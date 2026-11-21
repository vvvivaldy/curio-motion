import { Container, Graphics } from 'pixi.js';
import type { SceneDefinition } from '../../core/stage';
import { createProfileWalk } from '../../core/profile-walk';
import { drawArtist, type ArtistPose } from './artist';
import { bookbinderSettings } from './settings';
import { makeBench, workshop } from './workshop';

export const route = createProfileWalk({ startX: 0, stepLength: 36, stepSeconds: .45,
  turnStepSeconds: .35, regularSteps: 7, hipHeight: 83, halfWidth: 9, swingLift: 16 });
const scale = 1.44;
const firstX = 285;
const floor = 425;
export function studioPose(time:number) {
  const sample = route.sample(time);
  const facing:1|-1 = Math.cos(sample.heading) >= 0 ? 1 : -1;
  const oblique = Math.abs(Math.sin(sample.heading));
  const view:ArtistPose['view'] = oblique > .9 ? 'front' : oblique > .35 ? 'threeQuarter' : 'profile';
  const x = sample.pelvis[0];
  const bob = 83 - sample.pelvis[1];
  // Orthographic shot. During the turnaround the two feet exchange near/far sides.
  const near = facing === 1 ? sample.feet.right : sample.feet.left;
  const far = facing === 1 ? sample.feet.left : sample.feet.right;
  const localFoot = (foot:typeof near):readonly [number,number] => [
    (foot.position[0]-x)*facing, -foot.position[1]-bob
  ];
  const step = sample.stepIndex===null ? undefined : route.steps[sample.stepIndex];
  const fraction = step ? (time-step.start)/(step.land-step.start) : 0;
  const phase = step ? ((step.side === (facing===1?'right':'left') ? .5 : 0)+.5*fraction)%1 : 0;
  const artist:ArtistPose = {facing,view,phase,walking:sample.mode!=='hold',
    headView:time>=4.28 && time<4.63 ? 'threeQuarter' : view,
    nearFoot:localFoot(near),farFoot:localFoot(far) };
  return {artist,x:firstX+x*scale,y:floor+bob*scale,behind:time>=route.passages[1].end,sample};
}

type Variant = 'normal'|'loose-ribbon'|'studio'|'empty'|'actor'|'force-front'|'force-behind';
function makeDrawing(root:Container, variant:Variant) {
  workshop(root);
  const actors = new Container();
  root.addChild(actors);
  const bench = makeBench(actors);
  const person = new Graphics();
  actors.addChild(person);
  if (variant === 'loose-ribbon') {
    root.addChild(bench.ribbon);
    bench.ribbon.position.set(480,310);
  }
  bench.table.visible = variant!=='actor' && variant!=='empty';
  person.visible = variant!=='studio' && variant!=='empty';
  return {actors,bench,person};
}
export function bookbinderTrial(variant:Variant='normal'):SceneDefinition<ReturnType<typeof studioPose>, ReturnType<typeof makeDrawing>> {
  return {settings:bookbinderSettings, pose:studioPose,
    createDrawing:root=>makeDrawing(root,variant),
    draw({actors,person},pose) {
      const behind = variant==='force-behind'||(variant!=='force-front'&&pose.behind);
      actors.setChildIndex(person,behind?0:1);
      person.clear();
      person.position.set(pose.x,pose.y);
      person.scale.set(scale);
      drawArtist(person,pose.artist);
    }};
}
export const bookbinderScene = bookbinderTrial();
