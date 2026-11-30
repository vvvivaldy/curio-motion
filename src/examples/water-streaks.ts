import type {Graphics} from 'pixi.js';
import type {Vec3} from '../core/spatial';
import {face, path3, type Project3} from './rigid-study-art';
import {crestAt, type CrestTrack} from './weather-motion';

export function paintWaterStreaks(
  g: Graphics, project: Project3, tracks: readonly CrestTrack[], time: number,
  colors: {shadow: number; glint: number}, width: number,
) {
  for (const track of tracks) {
    const {points, strength, glint} = crestAt(track, time);
    if (strength === 0) continue;
    const trailing = points.map(([x, y, z], index): Vec3 => {
      const spread = 1 + 9.5 * Math.sin(index * Math.PI / (points.length - 1));
      return [x - track.direction[0] * spread, y - .75, z - track.direction[1] * spread];
    });
    face(g, project, [...points, ...trailing.reverse()], {color: colors.shadow, alpha: .54 * strength});
    path3(g, project, points.slice(1, 6), {color: colors.glint, width, alpha: .27 * strength + .64 * glint});
    path3(g, project, points.slice(2, 5), {color: colors.glint, width: width * 1.4, alpha: .36 * glint});
  }
}
