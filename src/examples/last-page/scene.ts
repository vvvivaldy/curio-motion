import {Graphics,Container} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {tween} from '../../core/time';
import {grain,glint,bloom} from '../paint';
import {paints,torso,portrait,arm,backGrip,type Paint} from './artist';
import {workshop,desk,tools} from './workshop';
import {cover,pages} from './atlas';
import {pageMotion,type PagePose} from './motion';
import {lastPageSettings} from './settings';

const master=pageMotion();

function visitor(g:Graphics,p:PagePose,v:Paint){
 const {level,wake,f,fly:[x,y]}=p;
 if(level===0)return;
 const escape=tween(f,p.e.raise,p.e.clear);
 const lit=level*(1+.08*escape);
 // The spot on the pages precedes the close-up of the eyes.
 if(f>=p.e.land-3){
  g.ellipse(x,y+8,15,3.8).fill({color:0x552130,alpha:.6*tween(f,308,311)});
 }
 g.circle(x,y,193+75*lit).fill({fill:v.aureole,alpha:.84*lit});
 g.circle(x,y,112).fill({fill:v.halo,alpha:.89*lit});
 if(escape<1){
  g.ellipse(x,y,163,24).fill({fill:v.fire,alpha:(1-escape)*lit});
  g.ellipse(x,y,76,6).fill({fill:v.fire,alpha:(1-escape)*lit});
 }
 if(wake>.01){
  // Each spark samples the flight at its birth time. Seeking has no trail state.
  for(let i=1;i<=27;i++){
   const age=i*.68;
   const born=f-age;
   if(born<p.e.launch)continue;
   const [u,h]=master(born/24).fly;
   const k=(1-i/29)*wake;
   const px=u+age*(grain(i+17)-.5)*1.6,py=h+age*grain(i+12)*1.3;
   g.circle(px,py,12*k).fill({fill:v.aureole,alpha:k});
   if(i%4===0)glint(g,px,py,6*k,0xfffcab,k);
   else g.circle(px,py,1.9*k).fill({color:0xffffb3,alpha:k});
  }
 }
 if(escape>.06){
  const k=escape;
  const wing=5+17*wake*Math.abs(Math.sin((f-p.e.launch)*.961))+7*tween(f,180,210)*(1-wake);
  // Tail is a lamp, head is a tiny ink silhouette with a pale rim.
  for(const a of [-1,1]){
   const u=x+8*a;
   g.moveTo(x-3,y-2).quadraticCurveTo(u,y-wing*1.41,u+10*a,y-wing)
    .quadraticCurveTo(u+14*a,y+2,x+1,y+1)
    .fill({color:0xfffcd3,alpha:.8*k}).stroke({width:1.55,color:0xffcd46,alpha:k});
   g.moveTo(x-1,y).lineTo(x+4*a,y+6).lineTo(x+6*a,y+7).stroke({color:0x532234,width:1.6,alpha:k});
  }
  g.ellipse(x,y,11.5,6.6).fill({color:0x56293c,alpha:k});
  g.circle(x-9,y-4,7.2).fill({color:0x24304a,alpha:k}).stroke({color:0xffd75b,width:1.7,alpha:k});
  g.circle(x-11,y-6,1.7).fill({color:0xffffaa,alpha:k});
  for(const a of [1,-1])g.moveTo(x-11,y-7).quadraticCurveTo(x-12+a*6,y-15,x-16+a*7,y-14)
   .stroke({color:0x592c31,width:1.4,alpha:k});
 }
 g.circle(x+6*escape,y,34).fill({fill:v.fire,alpha:lit});
 g.ellipse(x+8*escape,y,7.6,6.4).fill({color:0xffffce,alpha:lit});
 const flare=Math.sin(Math.PI*tween(f,101,132))+Math.sin(Math.PI*tween(f,213,231))+Math.sin(Math.PI*tween(f,308,329));
 if(flare>.01)glint(g,x+7,y-3,flare*24,0xffffef);
}

function createDrawing(root:Container){
 const view=root.addChild(new Container());view.scale.set(1.5);
 const frame=view.addChild(new Container());
 const layer=()=>frame.addChild(new Graphics());
 const bg=layer();workshop(bg);
 const rear=layer(),clothes=layer(),head=layer();
 const table=layer();desk(table);
 const book=layer(),fly=layer(),props=layer();tools(props);
 const air=layer();
 const shade=view.addChild(new Graphics());
 for(const x of [0,1280])for(const y of [0,720]){
  shade.circle(x,y,452).fill(bloom(0x0d0a24,.68));
 }
 return {frame,bg,head,rear,clothes,book,fly,air,v:paints()};
}
export const lastPageScene:SceneDefinition<PagePose,ReturnType<typeof createDrawing>>={
 settings:lastPageSettings,createDrawing,pose:master,
 draw({frame,bg,head,rear,clothes,book:g,fly,air,v},p){
  frame.pivot.set(p.centreX,p.centreY);frame.position.set(640,360);frame.scale.set(p.zoom);
  bg.position.set((p.centreX-640)*.14,(p.centreY-360)*.09);
  for(const layer of [head,rear,clothes,g,fly,air])layer.clear();
  head.position.set(...p.face);head.rotation=p.headTilt;
  arm(rear,p,v,false);
  torso(clothes,p,v);
  portrait(head,p,v);
  g.ellipse(p.frontElbow[0]+74,567,164,50).fill(v.shade);
  pages(g,p,v);
  cover(g,p);
  backGrip(g,p);
  g.ellipse(p.front[0]-37,592,146,34).fill({fill:v.shade,alpha:.26+.73*p.lowerHand});
  arm(g,p,v,true);
  visitor(fly,p,v);
  const a=tween(p.f,40,130),b=tween(p.f,215,357);
  air.circle(147,201,220).fill({fill:v.aureole,alpha:.23});
  for(let i=0;i<96;i++){
   const x=grain(i*12+63)*1310+21*a-(25+38*grain(i))*b;
   const y=grain(i*9+15)*540+16*a+14*b;
   if(x>262&&x<637&&y<350)continue;
   const size=1.1+grain(i+410)*1.7;
   air.circle(x,y,size).fill({color:x<560?0xffbe64:0x92e0d9,alpha:.13+.29*grain(i+37)});
  }
 },
};
