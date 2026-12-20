import {BlurFilter,Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {signalKeeperScene as still} from './scene';
import {harborView,card} from './camera';
import {keeperReaction} from './reaction';

const pose=(t:number)=>{
  const owl=keeperReaction(t);
  const view=harborView(owl);
  const blur=5550*Math.abs(1/view.focusDistance-1/view.depth([0,0,560]));
  return {owl,blur,sky:card(view,930),port:card(view,404),lamp:card(view,132),pier:card(view,0)};
};

/** Deliberate illustration effect. Depth is constant inside each camera-facing layer. */
export function harborLens(focus:boolean){
  function createDrawing(root:Container){
    const rear=root.addChild(new Container());
    const floor=root.addChild(new Container());
    const lamp=root.addChild(new Container());
    const scene=root.addChild(new Container());
    const drawing=still.createDrawing(scene);
    rear.addChild(drawing.far,drawing.town,drawing.flags);
    // The lamp is drawn after the boards but behind the traveler.
    floor.addChild(drawing.deck);
    lamp.addChild(drawing.signal);
    const lens=focus?new BlurFilter({quality:2,strength:2,kernelSize:5}):null;
    if(lens)rear.filters=[lens];
    return {drawing,scene,floor,lamp,lens};
  }
  return {settings:still.settings,pose,createDrawing,
    draw({drawing,floor,scene,lamp,lens},p,ctx){
      still.draw(drawing,p.owl,ctx);
      for(const [group,layer] of [
        [drawing.far,p.sky],[drawing.town,p.port],[drawing.flags,p.port],[lamp,p.lamp],
        [floor,p.pier],[scene,p.pier],
      ] as const){
        group.pivot.set(640,360);
        group.scale.set(layer.scale);
        group.position.set(...layer.position);
      }
      if(lens)lens.strength=p.blur;
    },
  } satisfies SceneDefinition<ReturnType<typeof pose>,ReturnType<typeof createDrawing>>;
}

export const sharpScene=harborLens(false);
export const focusScene=harborLens(true);
