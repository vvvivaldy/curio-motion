import {CanvasTextMetrics,Container,Graphics,Text} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {fitLabelSize} from '../../core/objects';
import {tween} from '../../core/time';
import {barPlot,makeBarChart} from './chart-data';
import {eightDistrictsChart,regionalChart} from './chart-samples';
import {infographicTiming} from './motion';
import {barChartSettings,denseBarChartSettings} from './settings';

const ink = 0x18383e;
const muted = 0x4f686a;
const positive = 0x287f85;
const negative = 0xb8503b;
const background = 0xf6f3e9;
const card = 0xe9ebe1;

type Slot = {x:number;y:number;width:number;height:number};
type ChartText = {text:Text;slot:Slot;role:string};
type Drawing = {
  graphics:Graphics; header:Container; axes:Container; details:Container;
  textSlots:readonly ChartText[];
};
type ChartPose = {title:number;axis:number;growth:number;details:number;accent:number};

const layout = {
  left:32, right:928, cardsTop:448, cardHeight:133, gap:12, markersTop:398,
} as const;

function placedText(parent:Container, slots:ChartText[], role:string, words:string,
  slot:Slot, size:number, color:number, options:{bold?:boolean; align?:'left'|'center'|'right'; wrap?:boolean}={}) {
  const {bold=false,align='left',wrap=false} = options;
  const text = new Text({text:words,style:{
    fontFamily:'Arial, sans-serif',fontSize:size,fontWeight:bold?'700':'400',
    fill:color,wordWrap:wrap,wordWrapWidth:slot.width-2,breakWords:wrap,align,
  }});
  const measure = (fontSize: number) => {
    text.style.fontSize=fontSize;
    text.style.lineHeight=Math.ceil(fontSize*1.1);
    return CanvasTextMetrics.measureText(words,text.style);
  };
  measure(Math.floor(fitLabelSize({...slot,width:slot.width-1,height:slot.height-1},size,12,measure)));
  const anchor=align==='left'?0:align==='center'?.5:1;
  text.anchor.set(anchor,0);
  text.position.set(slot.x+anchor*slot.width,slot.y);
  parent.addChild(text);
  slots.push({text,slot,role});
}

export function createDataBarChartScene(input: unknown): SceneDefinition<ChartPose,Drawing> {
  const model=makeBarChart(input);
  const {data,bars,baseline,ticks,maximumId}=model;
  const settings=bars.length>4?denseBarChartSettings:barChartSettings;
  const columns=Math.min(4,bars.length);
  const cardWidth=(layout.right-layout.left-(columns-1)*layout.gap)/columns;
  const cardOrigin=(index:number)=>({
    x:layout.left+(index%columns)*(cardWidth+layout.gap),
    y:layout.cardsTop+Math.floor(index/columns)*(layout.cardHeight+layout.gap),
  });
  const marker=(index:number)=>String(index+1);
  const color=(value:number)=>value>0?positive:value<0?negative:muted;
  const labels=data.locale==='ru-RU'?
    {unit:'Единица', source:'Источник'}:{unit:'Unit', source:'Source'};

  return {
    settings,
    pose(time) {
      return {
        title:tween(time,...infographicTiming.title),
        axis:tween(time,...infographicTiming.axes),
        growth:tween(time,...infographicTiming.growth),
        details:tween(time,...infographicTiming.total),
        accent:tween(time,...infographicTiming.accent)*(1-tween(time,7.65,8.1)),
      };
    },
    createDrawing(root) {
      const graphics=new Graphics(),header=new Container(),axes=new Container(),details=new Container();
      const textSlots:ChartText[]=[];
      root.addChild(graphics,header,axes,details);
      placedText(header,textSlots,'title',data.title,{x:32,y:24,width:896,height:79},46,ink,{bold:true,wrap:true});
      placedText(header,textSlots,'unit',`${labels.unit} · ${data.unit}`,{x:33,y:112,width:895,height:35},26,muted);
      placedText(details,textSlots,'source',`${labels.source} · ${data.source}`,
        {x:33,y:settings.height-54,width:894,height:48},24,muted,{wrap:true});
      for (const tick of ticks) {
        placedText(axes,textSlots,'tick',tick.label,{x:24,y:tick.y-16,width:103,height:34},25,
          tick.value===0?ink:muted,{align:'right',bold:tick.value===0});
      }
      bars.forEach((bar,index)=>{
        const id=marker(index);
        placedText(axes,textSlots,'bar-marker',id,
          {x:bar.center-22,y:layout.markersTop,width:44,height:36},26,ink,{bold:true,align:'center'});
        const {x,y}=cardOrigin(index);
        placedText(details,textSlots,'card-marker',id,
          {x:x+12,y:y+10,width:26,height:39},27,ink,{bold:true});
        placedText(details,textSlots,'value',bar.labelValue,
          {x:x+43,y:y+10,width:cardWidth-55,height:39},33,color(bar.value),{bold:true,align:'right'});
        placedText(details,textSlots,'category',bar.label,
          {x:x+12,y:y+51,width:cardWidth-24,height:75},28,ink,{wrap:true});
      });
      return {graphics,header,axes,details,textSlots};
    },
    draw(drawing,pose) {
      const {graphics,header,axes,details}=drawing;
      graphics.clear().rect(0,0,settings.width,settings.height).fill(background);
      header.alpha=pose.title;
      axes.alpha=pose.axis;
      details.alpha=pose.details;
      for (const tick of ticks) {
        if (tick.value===0) continue;
        graphics.moveTo(barPlot.left,tick.y).lineTo(barPlot.right,tick.y)
          .stroke({color:0xcdd7d3,width:1.5,alpha:pose.axis});
      }
      bars.forEach((bar,index)=>{
        const {x,y}=cardOrigin(index);
        graphics.roundRect(x,y,cardWidth,layout.cardHeight,12).fill({color:card,alpha:pose.details});
        const height=Math.abs(bar.end-baseline)*pose.growth;
        if (height===0) return;
        const left=bar.center-bar.width/2;
        const top=bar.value>0?baseline-height:baseline;
        graphics.rect(left,top,bar.width,height).fill(color(bar.value));
        if (bar.id===maximumId && pose.accent>0) {
          graphics.rect(left-5,top-5,bar.width+10,height+10)
            .stroke({color:color(bar.value),width:2,alpha:pose.accent});
        }
      });
      graphics.moveTo(barPlot.left,baseline).lineTo(barPlot.right,baseline)
        .stroke({color:ink,width:2.5,alpha:pose.axis});
    },
  };
}

export const regionalChartScene=createDataBarChartScene(regionalChart);
export const eightDistrictsChartScene=createDataBarChartScene(eightDistrictsChart);
