import {Container,Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {grain,wash,glint} from '../paint';
import {portTicketSettings as settings} from './settings';
import {lettering} from './type';
import {ticketPose} from './motion';

const red=0xaf3920,ink=0x173442,ochre=0xbf7e40;
function stock(g:Graphics) {
  return g.moveTo(-370,-165).lineTo(370,-165).lineTo(370,-20)
    .arc(370,0,20,-Math.PI/2,-Math.PI*1.5,true)
    .lineTo(370,165).lineTo(-370,165).lineTo(-370,20)
    .arc(-370,0,20,Math.PI/2,-Math.PI/2,true).closePath();
}

function back(root:Container) {
  const g=root.addChild(new Graphics());
  g.roundRect(-343,-140,686,280,6).stroke({color:ink,width:3});
  g.roundRect(-335,-132,670,264,4).stroke({color:ink,width:1.4});
  for (const r of [90,97,121]) g.circle(0,0,r).stroke({width:2,color:ink});
  for (let i=0;i<64;i++) {
    const a=i*Math.PI/32,c=Math.cos(a),s=Math.sin(a);
    const tip=i%16===0?111:78;
    g.moveTo(102*c,102*s).lineTo(115*c,115*s).stroke({color:ink,width:i%4?1:4});
    if(i%8) continue;
    for(const side of [-1,1])g.poly([0,0,20*c+side*14*s,20*s-side*14*c,tip*c,tip*s])
      .fill({color:side<0?ink:red});
  }
  g.circle(0,0,11).fill(red).circle(0,0,5).fill(0xffdf96);
  for (const sign of [-1,1]) {
    for(let i=-5;i<=5;i++) g.moveTo(sign*143,i*19).lineTo(sign*(302-Math.abs(i)*11),i*19)
      .stroke({color:ochre,width:3});
    glint(g,sign*246,0,42,red);
  }
}

function face(root:Container) {
  const g=root.addChild(new Graphics());
  g.roundRect(-344,-142,496,284,7).stroke({width:4,color:red});
  g.roundRect(-337,-135,482,270,4).stroke({width:1.5,color:red});
  for(let y=-165;y<165;y+=20) g.moveTo(180,y).lineTo(180,y+10).stroke({color:ink,width:2.5});
  for(const x of [-316,124]) for (const y of [-112,112]) glint(g,x,y,15,red);
  for(const s of [-1,1]){
    g.moveTo(s*99-96,-91).lineTo(s*179-96,-91).stroke({width:2,color:red});
    g.circle(s*182-96,-91,4).fill(red);
  }
  g.moveTo(-276,61).lineTo(84,61).stroke({width:1.8,color:red});
  // Linocut lighthouse on the detachable numbered stub.
  const cream=0xffe1a1;
  g.circle(266,-57,69).stroke({color:red,width:2.6}).circle(266,-57,62).fill(red);
  g.poly([248,-76,284,-76,266,-94]).fill(cream);
  g.rect(255,-73,22,13).fill(cream);
  g.poly([244,-27,253,-57,279,-57,288,-27]).fill(cream);
  g.poly([248,-40,250,-48,282,-48,284,-40]).fill(red);
  g.poly([251,-69,220,-77,220,-57,251,-65,251,-69]).fill(cream);
  g.poly([281,-69,312,-77,312,-57,281,-65,281,-69]).fill(cream);
  for (const y of [-23,-17]) g.moveTo(239,y).lineTo(293,y).stroke({color:cream,width:2.8});
  lettering(root,'ПОРТ',-96,-93,30,red,24);
  lettering(root,'МАЯК',-96,-5,99,ink,6);
  lettering(root,'ТУДА • 19:40',-96,94,26,ink,11);
  lettering(root,'09',266,66,87,red);
}

function createDrawing(root:Container) {
  const shade=root.addChild(new Container());
  // The shadow follows the actual die cut, including the notches.
  for (const blur of [20,12,6,0]) {
    const g=shade.addChild(new Graphics());
    stock(g).fill({color:0x090f20,alpha:.12});
    g.scale.set(1+blur/740,1+blur/330);
  }
  const paper=root.addChild(new Container());
  const g=paper.addChild(new Graphics());
  stock(g).fill(wash(0xffedc3,0xffdc93,0xf7c97d)).stroke({width:2,color:0xffeabb});
  for(let i=0;i<700;i++){
    const x=grain(i+50)*680-340,y=grain(i+832)*320-160;
    g.rect(x,y,1+grain(i+135)*5,1).fill({color:i%3?ochre:0xfff6ce,alpha:.28});
  }
  const front=paper.addChild(new Container()),reverse=paper.addChild(new Container());
  face(front);back(reverse);
  return {paper,shade,front,reverse};
}

export const portTicketScene:SceneDefinition<ReturnType<typeof ticketPose>,ReturnType<typeof createDrawing>>={
  settings,pose:ticketPose,createDrawing,
  draw({paper,shade,front,reverse},p) {
    front.visible=!p.back;reverse.visible=p.back;
    for (const part of [paper,shade]) {
      const shift=part===shade?p.shadow:0;
      part.position.set(p.x+12*shift,p.y+17*shift);
      part.rotation=p.roll;part.skew.set(p.skew,0);part.scale.set(p.width,p.height);
    }
    shade.alpha=.87/p.shadow;
  },
};
