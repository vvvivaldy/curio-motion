import {Graphics,Text,type Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {drawHandView} from './art';
import {handStudyPose,type HandStudyPose} from './pose';
import {handMotionStudySettings} from './settings';

const views=[
  {title:'Спереди',yaw:0,elevation:-.11},
  {title:'Три четверти',yaw:.65,elevation:-.19},
  {title:'Сбоку',yaw:1.40,elevation:-.13},
] as const;
const columns=[37,382,727] as const;
const titles={
  open:'Раскрытие и поворот',
  press:'Нажатие указательным',
  pinch:'Захват бирки',
};
const descriptions={
  open:'Пальцы расправляются с небольшим разнобоем, предплечье поворачивает ладонь.',
  press:'Кнопка опускается вслед за подушечкой указательного пальца.',
  pinch:'Большой и указательный пальцы смыкаются, затем поднимают и возвращают бирку.',
};

function label(root:Container,text:string,x:number,y:number,size:number,fill:number,serif=false) {
  const node=new Text({text,style:{fontFamily:serif?'Georgia, serif':'Arial, sans-serif',fontSize:size,fill}});
  node.position.set(x,y); root.addChild(node);
  return node;
}

export const handMotionStudyScene:SceneDefinition<HandStudyPose,{art:Graphics;phase:Text;hint:Text}>={
  settings:handMotionStudySettings,pose:handStudyPose,
  createDrawing(root){
    const base=new Graphics();
    base.rect(0,0,1080,600).fill(0xf5eddd);
    base.moveTo(38,102).lineTo(1042,102).stroke({width:1.2,color:0xb4a58b});
    for(const [i,x] of columns.entries()){
      base.roundRect(x,122,316,400,8).fill(i===1?0xecdcc3:0xeee2cb).stroke({width:1.15,color:0xcab89f});
      for(let y=188;y<500;y+=27){
        for(let dx=19;dx<305;dx+=27) base.circle(x+dx,y,.8).fill({color:0x7b6d55,alpha:.23});
      }
    }
    root.addChild(base);
    label(root,'Кисть в движении',38,31,44,0x292f2a,true);
    const phase=label(root,'',629,54,25,0x3e625a,true);
    for(const [i,view] of views.entries()) label(root,view.title,columns[i]+20,142,17,0x4d5950);
    const hint=label(root,'',38,549,21,0x4d5950);
    const art=new Graphics();root.addChild(art);
    return {art,phase,hint};
  },
  draw({art,phase,hint},pose){
    phase.text=titles[pose.action];
    hint.text=descriptions[pose.action];
    art.clear();
    const flip=pose.action==='press';
    for(const [i,view] of views.entries()){
      drawHandView(art,{
        yaw:view.yaw+pose.turn,elevation:view.elevation,
        origin:[columns[i]+160,flip?246:400],scale:1.55,flip,
      },pose);
    }
  },
};
