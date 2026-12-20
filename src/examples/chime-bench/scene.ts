import {Graphics, Text} from 'pixi.js';
import type {Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {chimeBenchSettings as settings} from './settings';
import {chimePose, strikes} from './score';

function createDrawing(root:Container) {
  const g=root.addChild(new Graphics());
  const label=(text:string,x:number,y:number,size:number,color:number,serif=false)=>{
    const t=root.addChild(new Text({text,style:{fontFamily:serif?'Georgia, serif':'monospace',
      fontSize:size,fill:color,letterSpacing:serif?0:1.5,fontWeight:serif?'bold':'normal'}}));
    t.position.set(x,y);
    return t;
  };
  label('The Chime Bench',65,36,36,0xffecc8,true);
  label('SOUND STUDY     /     24 FPS',625,51,16,0xb1cabe);
  label('CONTACT',89,444,17,0xb1cabe);
  return {g,readout:label('',788,444,18,0xffdf98)};
}
export const chimeBenchScene: SceneDefinition<ReturnType<typeof chimePose>,ReturnType<typeof createDrawing>> = {
  settings, createDrawing,
  pose: time=>chimePose(time*settings.fps),
  poseAtFrame: ({frame})=>chimePose(frame),
  draw({g,readout},{frame,key,age,hit,x,y,lift}) {
    readout.text='F '+String(frame).padStart(2,'0')+' / 71';
    g.clear();
    g.moveTo(64,96).lineTo(896,96).stroke({color:0x446561,width:1});
    g.roundRect(76,306,816,108,24).fill(0x071a1e);
    g.roundRect(72,287,816,117,24).fill(0x5b3129);
    g.roundRect(72,284,816,108,23).fill(0x995237);
    g.roundRect(83,290,794,92,17).fill(0x301f20);
    for(let i=0;i<7;i++) {
      const cx=150+110*i, h=106-6*i;
      const flash=i===key ? Math.max(0,1-age/6) : 0;
      g.roundRect(cx-45,275,90,h,8).fill(0x84401a);
      g.roundRect(cx-45,268,90,h,8).fill(0xe29c43);
      g.roundRect(cx-45,268,90,h,8).fill({color:0xffed9a,alpha:.17+.8*flash});
      g.roundRect(cx-41,270,82,5,2).fill(0xffdf8f);
      g.rect(cx-43,279,4,h-20).fill({color:0xffedb6,alpha:.35});
      for(const dx of [-24,24]) {
        g.circle(cx+dx,253+h,5).fill(0x894923).circle(cx+dx,252+h,3).fill(0x572f22);
      }
      if(flash>0) {
        for(const dir of [-1,1]) {
          const d=1-flash;
          g.moveTo(cx+dir*(27+24*d),239-23*d).lineTo(cx+dir*(43+24*d),222-23*d)
            .stroke({color:0xffd675,alpha:flash,width:4,cap:'round'});
        }
      }
    }
    g.ellipse(x,273,24-lift*.08,5).fill({color:0x582d20,alpha:.42-lift*.002});
    g.circle(x,y,26).fill(0xab3531).circle(x-2,y-3,23).fill(0xef5040)
      .circle(x-6,y-7,17).fill(0xff6d4c).ellipse(x-10,y-12,7,5).fill(0xffdaa4);
    g.rect(55,446,18,18).fill(hit?0xffffff:0x304b48);
    for(let i=0;i<settings.durationInFrames;i++) {
      const mark=strikes.some(n=>i===n);
      g.rect(219+i*7.4,mark?443:451,mark?4:2,mark?22:7).fill(i<=frame?0xffcc82:0x4e6e66);
    }
  },
};
