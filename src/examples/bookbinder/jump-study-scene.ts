import {Container,Graphics,Text} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {forwardJump,powerJump,shortJump} from './jump-motion';
import {bookbinderJumpScene} from './jump-scene';
import {bookbinderJumpStudySettings,standingStudyFrames} from './jump-settings';
import {bookbinderLongJumpScene} from './long-jump-scene';

const standingPanels=[
  {x:24,title:'Короткий на месте',jump:shortJump},
  {x:472,title:'Обычный вперёд',jump:forwardJump},
  {x:920,title:'Мощный с места',jump:powerJump},
] as const;
const runUpAt=standingStudyFrames/bookbinderJumpStudySettings.fps;

function shot(parent:Container,x:number,width:number,title:string,sourceX:number,sourceY:number,scale:number){
  const y=74,height=422;
  const frame=new Graphics().rect(x,y,width,height).stroke({width:1.1,color:0xc3b8a6});
  const caption=new Text({text:title,style:{fontFamily:'Georgia, serif',fontSize:28,fill:0x2d3832}});
  caption.position.set(x,25);
  const content=new Container();
  content.position.set(x-sourceX*scale,y-sourceY*scale);
  content.scale.set(scale);
  const mask=new Graphics().rect(x,y,width,height).fill(0xffffff);
  parent.addChild(content,mask,frame,caption);
  content.mask=mask;
  return content;
}

function createDrawing(root:Container){
  const standing=new Container(),running=new Container();
  root.addChild(standing,running);
  return {standing,running,
    panels:standingPanels.map(({x,title})=>bookbinderJumpScene.createDrawing(shot(standing,x,424,title,394,12,.8))),
    runUp:bookbinderLongJumpScene.createDrawing(shot(running,24,1320,'В длину с разбега',0,158,1320/1120)),
  };
}

function pose(time:number){
  if(time<runUpAt)return {phase:'standing' as const,panels:standingPanels.map(({jump})=>jump.sample(time))};
  const runTime=time-runUpAt;
  return {phase:'running' as const,runTime,runUp:bookbinderLongJumpScene.pose(runTime)};
}

export const bookbinderJumpStudyScene:SceneDefinition<ReturnType<typeof pose>,ReturnType<typeof createDrawing>>={
  settings:bookbinderJumpStudySettings,pose,createDrawing,
  draw(drawing,pose,frame){
    drawing.standing.visible=pose.phase==='standing';
    drawing.running.visible=pose.phase==='running';
    if(pose.phase==='standing'){
      drawing.panels.forEach((panel,i)=>bookbinderJumpScene.draw(panel,pose.panels[i],frame));
    } else {
      bookbinderLongJumpScene.draw(drawing.runUp,pose.runUp,{frame:frame.frame-standingStudyFrames,time:pose.runTime});
    }
  },
};
