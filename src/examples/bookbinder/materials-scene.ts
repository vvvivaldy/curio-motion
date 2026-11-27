import type {Point2} from '../../core/spatial';
import type {SceneDefinition} from '../../core/stage';
import {createGripDrawing, drawGripDrawing, gripPose, setGripView} from './grip-scene';
import {bookbinderGripSettings} from './grip-settings';
import {bookbinderMaterialsSettings} from './materials-settings';

const shots: readonly {scale:number; centre:Point2}[] = [
  {scale:1.05,centre:[460,281]},
  {scale:2.48,centre:[458,254]},
];
const {fps, durationInFrames:shotFrames} = bookbinderGripSettings;

export function materialsPose(time:number) {
  // Both shots evaluate the very same integer source frames, including the
  // exact contact boundaries. At the cut the action starts again at rest.
  const frame = Math.round(time*fps);
  const shot = frame < shotFrames ? 0 : 1;
  return {shot, grip:gripPose((frame - shot*shotFrames)/fps)};
}

export const bookbinderMaterialsScene: SceneDefinition<ReturnType<typeof materialsPose>, ReturnType<typeof createGripDrawing>> = {
  settings:bookbinderMaterialsSettings,
  pose:materialsPose,
  createDrawing:root=>createGripDrawing(root,true),
  draw(drawing,{shot,grip}) {
    const {scale,centre}=shots[shot];
    setGripView(drawing.view,scale,centre);
    drawGripDrawing(drawing,grip,true);
  },
};
