import {Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import type {Vec3} from '../../core/spatial';
import {mix, tween} from '../../core/time';
import {paintCrate, paintForeground, paintHarbor} from '../lighthouse-round/harbor';
import {project} from '../lighthouse-round/motion';
import {face, path3, type Project3} from '../rigid-study-art';
import {paintWaterStreaks} from '../water-streaks';
import type {CrestTrack} from '../weather-motion';
import {harborWeatherSettings} from './settings';

export const harborMoorings: readonly Vec3[] = [[-325, -58, 707], [193, -58, 815], [681, -58, 689]];
export const harborTracks: readonly CrestTrack[] = Array.from({length: 32}, (_, index) => {
  const i = index % 8, band = Math.floor(index / 8);
  return {start: [-882 + i * 276 + (band % 2) * 91, -58, 1137 + band * 274],
    across: [30 + ((index * 19) % 42), 13 + (index % 3) * 4], direction: [.29, -.96],
    length: 780 + band * 31, speed: 82 + (index % 4) * 13, phase: (i * 139 + band * 211) % 789};
});

export function harborWeatherPose(time: number) {
  return {time, lampTime: time + .52, cameraX: mix(-56, 79, tween(time, 2.12, 5.86))};
}

function water(g: Graphics, p: Project3, time: number) {
  paintWaterStreaks(g, p, harborTracks, time, {shadow: 0x648f91, glint: 0xe4dfb6}, 1.6);
  for (const [x, y, z] of harborMoorings) {
    const pen = {color: 0x55716b, width: 1.2};
    const top = y + 85;
    face(g, p, [[x - 13, y, z], [x + 10, y, z], [x + 10, top, z], [x - 13, top, z]], 0x8d8670, pen);
    face(g, p, [[x + 10, y, z], [x + 19, y, z + 13], [x + 19, top, z + 13], [x + 10, top, z]], 0x69776a, pen);
    face(g, p, [[x - 13, top, z], [x + 10, top, z], [x + 19, top, z + 13], [x - 4, top, z + 13]], 0xa4a38a, pen);
    path3(g, p, [[x - 37, y, z - 5], [x - 10, y, z - 9], [x + 22, y, z - 7], [x + 42, y, z + 2]],
      {color: 0xe5dcbc, width: 1.4, alpha: .54});
  }
}

export const harborWeatherScene: SceneDefinition<ReturnType<typeof harborWeatherPose>, Graphics> = {
  settings: harborWeatherSettings,
  pose: harborWeatherPose,
  createDrawing(root) {
    const g = root.addChild(new Graphics());
    g.scale.set(.75);
    return g;
  },
  draw(g, pose) {
    g.clear();
    const p: Project3 = point => project(point, pose.cameraX);
    paintHarbor(g, p, pose.lampTime, {water: () => water(g, p, pose.time), lightGain: 1.58});
    paintCrate(g, p);
    paintForeground(g, p);
  },
};
