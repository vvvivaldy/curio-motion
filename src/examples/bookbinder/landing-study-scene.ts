import {Container,Graphics,Text} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {forwardJumpPose,heavyForwardJumpPose} from './jump-motion';
import {bookbinderForwardJumpScene} from './jump-scene';
import {bookbinderLandingStudySettings} from './jump-settings';

const panels=[
  {x:32,title:'Мягкая посадка',sample:forwardJumpPose},
  {x:574,title:'Тяжёлая посадка',sample:heavyForwardJumpPose},
] as const;
const viewport={y:76,width:514,height:444,sourceX:399,sourceY:44};
const pose=(time:number)=>panels.map(panel=>panel.sample(time));

function createDrawing(root:Container) {
  return panels.map(({x,title})=>{
    const label=new Text({text:title,style:{fontFamily:'Georgia, serif',fontSize:30,fill:0x2d3832}});
    label.position.set(x,28);
    const shot=new Container();
    shot.position.set(x-viewport.sourceX,viewport.y-viewport.sourceY);
    const mask=new Graphics().rect(x,viewport.y,viewport.width,viewport.height).fill(0xffffff);
    const border=new Graphics().rect(x,viewport.y,viewport.width,viewport.height)
      .stroke({width:1.2,color:0xbfb49e});
    root.addChild(shot,mask,border,label);
    shot.mask=mask;
    return bookbinderForwardJumpScene.createDrawing(shot);
  });
}

export const bookbinderLandingStudyScene:SceneDefinition<ReturnType<typeof pose>,ReturnType<typeof createDrawing>>={
  settings:bookbinderLandingStudySettings,
  pose,
  createDrawing,
  draw(drawings,poses,frame){
    drawings.forEach((drawing,i)=>bookbinderForwardJumpScene.draw(drawing,poses[i],frame));
  },
};
