import {lastPageScene} from '../last-page/scene';
import {pageFollow} from './motion';
import {pageFollowSettings as settings} from './settings';
import type {SceneDefinition} from '../../core/stage';

export const pageFollowScene:SceneDefinition<ReturnType<typeof pageFollow>,ReturnType<typeof lastPageScene.createDrawing>>={
  settings,pose:pageFollow,createDrawing:lastPageScene.createDrawing,
  draw(d,{page,background},ctx){
    lastPageScene.draw(d,page,ctx);
    // Convert the separate rear plane into the parent's coordinates.
    const {bg}=d,[x,y]=background.distance;
    bg.pivot.set(640,360);
    bg.scale.set(background.ratio/page.zoom);
    bg.position.set(page.centreX+(x-640)/page.zoom,page.centreY+(y-360)/page.zoom);
  },
};
