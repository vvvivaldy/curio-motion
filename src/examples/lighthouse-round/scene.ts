import {Graphics,type Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {paintCrate,paintForeground,paintHarbor,paintShadows} from './harbor';
import {paintKeeper} from './keeper';
import {lighthousePose,project,type LighthousePose} from './motion';
import {lighthouseRoundSettings} from './settings';

function createDrawing(root:Container) {
  const harbor = new Graphics(), shadows = new Graphics(), box = new Graphics();
  const keeper = new Graphics(), foreground = new Graphics();
  root.addChild(harbor,shadows,box,keeper,foreground);
  return {root,harbor,shadows,box,keeper,foreground};
}

export const lighthouseRoundScene:SceneDefinition<LighthousePose,ReturnType<typeof createDrawing>> = {
  settings:lighthouseRoundSettings,
  pose:lighthousePose,
  createDrawing,
  draw({root,harbor,shadows,box,keeper,foreground},pose,{time}) {
    const p = (world:Parameters<typeof project>[0]) => project(world,pose.cameraX);
    for (const layer of [harbor,shadows,box,keeper,foreground]) layer.clear();
    paintHarbor(harbor,p,time);
    paintShadows(shadows,p,pose);
    paintCrate(box,p);
    paintKeeper(keeper,pose);
    paintForeground(foreground,p);
    // The route crosses the crate's rear depth beyond its right edge, in open space.
    root.setChildIndex(keeper,pose.far ? 2 : 3);
  },
};
