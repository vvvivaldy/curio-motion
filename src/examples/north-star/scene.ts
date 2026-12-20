import {Container,Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {northStarSettings as settings} from './settings';
import {chart,metal} from './chart';
import {dial,spindle} from './dial';
import {northPose} from './motion';

function createDrawing(root:Container){
  const face=root.addChild(new Container());
  face.position.set(480,270);
  chart(face);
  const {lit,glint}=dial(face);
  const outline=[0,-132,19,-18,19,18,0,130,-19,18,-19,-18];
  const shadow=face.addChild(new Graphics());
  shadow.poly(outline).fill({color:0x060f21,alpha:.56});
  shadow.position.set(4,8);
  const hand=face.addChild(new Graphics());
  hand.poly(outline).fill(0x432134).stroke({color:0x251525,width:4,join:'round'});
  hand.poly([0,-132,19,-18,0,0,-19,-18]).fill(0xff592b);
  hand.poly([0,-132,19,-18,0,0]).fill(metal(0xffaf50,0xc4231b,0x65142b));
  hand.poly([-19,18,0,0,19,18,0,130]).fill(0xffefbc);
  hand.poly([19,18,0,0,0,130]).fill(metal(0xbd966b,0x927455,0xffd688));
  hand.poly(outline).stroke({color:0xffcf86,width:1.4,join:'round'});
  hand.moveTo(-4,-99).lineTo(-14,-26).stroke({color:0xffb688,width:2,cap:'round'});
  hand.moveTo(0,-126).lineTo(0,-25).stroke({color:0xfeca85,width:1.2,alpha:.7});
  spindle(face);
  return {shadow,hand,lit,glint};
}

export const northStarScene:SceneDefinition<ReturnType<typeof northPose>,ReturnType<typeof createDrawing>>={
  settings,pose:northPose,createDrawing,
  draw({shadow,hand,glint,lit},{angle,lit:light,flash}){
    hand.rotation=shadow.rotation=angle;
    lit.alpha=light;
    glint.position.set(0,-163);
    glint.scale.set(.2+.8*flash,.2+.36*flash);
    glint.alpha=flash;
  },
};
