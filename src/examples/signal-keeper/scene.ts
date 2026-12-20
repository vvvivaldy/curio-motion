import {Graphics,type Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {signalKeeperSettings as settings} from './settings';
import {keeperReaction,type KeeperPose} from './reaction';
import {sky,harbor,boards,pennants,beacon,paint} from './harbor';
import {portrait} from './portrait';
import {boots,coat,ribbon,collar,trunk,glove} from './costume';

function createDrawing(root:Container){
  const layer=()=>root.addChild(new Graphics());
  const v=paint(),far=layer(),town=layer(),flags=layer(),deck=layer(),signal=layer(),tail=layer(),feet=layer();
  const jacket=layer(),head=layer(),scarf=layer(),bag=layer(),arm=layer();
  sky(far,v);harbor(town,v);boards(deck,v);trunk(bag,v);
  return {v,far,town,flags,deck,signal,tail,feet,jacket,head,scarf,bag,arm};
}
export const signalKeeperScene:SceneDefinition<KeeperPose,ReturnType<typeof createDrawing>>={
 settings,createDrawing,pose:keeperReaction,
 draw(d,p){
  const {v}=d;
  pennants(d.flags,p);
  beacon(d.signal,p,v);
  ribbon(d.tail,p,v);
  boots(d.feet,p);
  coat(d.jacket,p,v);
  portrait(d.head,p,v);
  collar(d.scarf,p,v);
  d.bag.position.set(...p.movement.grip);
  d.bag.rotation=p.movement.angle;
  glove(d.arm,p,p.movement.grip,v);
 },
};
