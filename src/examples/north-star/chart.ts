import {Container,FillGradient,Graphics} from 'pixi.js';

export function metal(...colors:number[]){
  return new FillGradient({type:'linear',start:{x:0,y:0},end:{x:.85,y:1},textureSpace:'local',
    colorStops:colors.map((color,i)=>({offset:i/(colors.length-1),color}))});
}
const ink=0x2c4141, rust=0x922f21;
const rand=(i:number)=>{const n=Math.sin(i*18.327+91)*14821;return n-Math.floor(n);};

function coast(g:Graphics,x:number,phase:number,direction:number){
  const edge=(y:number)=>x+direction*(42*Math.sin(y*.016+phase)+29*Math.cos(y*.026)+
    15*Math.sin(y*.044)+8*Math.cos(y*.105+1)+5*Math.sin(y*.204)+3*Math.cos(y*.39));
  const far=direction*580;
  const points=[far,-244];
  for(let y=-244;y<=244;y+=3)points.push(edge(y),y);
  points.push(far,244);
  g.poly(points).fill(metal(0xf0d899,0xe3b871,0xc98c52));
  for(const d of [0,5,13,23]){
    g.moveTo(edge(-244)-direction*d,-244);
    for(let y=-241;y<=244;y+=3)g.lineTo(edge(y)-direction*(d+Math.sin(y*.12)*d*.12),y);
    g.stroke({width:d?1:2,color:ink,alpha:d?.34:.85});
  }
  for(let i=0;i<38;i++){
    const y=i*13-240,b=edge(y);
    g.moveTo(b,y).lineTo(b+direction*(6+rand(i)*14),y-5).stroke({color:ink,width:.8,alpha:.56});
  }
  return edge;
}

function route(g:Graphics){
  // Broken ink trail, with a ring around each anchorage.
  for(const [x,y,v,u,b] of [[-489,139,-357,74,-98],[-357,74,-247,-108,46],[-247,-108,211,-87,20],[211,-87,367,-112,-26],[367,-112,460,85,39]]){
    const dot=(t:number)=>[x+(v-x)*t,y+(u-y)*t+b*t*(1-t)] as const;
    const n=Math.round(Math.hypot(v-x,u-y)/12);
    for(let i=1;i<n-1;i++)g.moveTo(...dot(i/n)).lineTo(...dot((i+.52)/n)).stroke({color:rust,width:2.8,cap:'round'});
    for(const [cx,cy] of [[x,y],[v,u]]){
      g.circle(cx,cy,7).fill(0xf5d487).stroke({color:rust,width:2}).circle(cx,cy,3).fill(rust);
    }
  }
}

export function chart(root:Container){
  const desk=root.addChild(new Graphics());
  desk.rect(-480,-270,960,540).fill(metal(0x31505a,0x1b323c,0x10202c));
  for(let i=0;i<104;i++){
    const y=i*5.3-270,x=rand(i)*520-520;
    desk.moveTo(x,y).bezierCurveTo(x+170,y-6,x+270,y+5,x+590,y)
      .stroke({width:.5+1.6*rand(i+208),color:0x06121e,alpha:.42});
  }
  const paper=root.addChild(new Container());
  paper.rotation=-.208;
  const g=paper.addChild(new Graphics());
  g.rect(-553,-220,1108,478).fill({color:0x090e18,alpha:.48});
  g.rect(-550,-230,1100,476).fill(0x8b5536).rect(-550,-238,1100,478).fill(0xedd39d);
  const art=paper.addChild(new Container()),mask=paper.addChild(new Graphics());
  mask.rect(-538,-223,1076,446).fill(0xffffff);
  art.mask=mask;
  const map=art.addChild(new Graphics());
  map.rect(-540,-225,1080,450).fill(metal(0x91bcb1,0x6eaaa4,0x4c8885));
  coast(map,-397,1.3,-1);
  const hillEdge=coast(map,324,-.3,1);
  for(let i=-7;i<=7;i++)map.moveTo(i*77,-230).quadraticCurveTo(i*72,0,i*77,230);
  for(let i=-3;i<=3;i++)map.moveTo(-540,i*67).quadraticCurveTo(0,i*61,540,i*67);
  map.stroke({width:1,color:ink,alpha:.42});
  for(let i=0;i<48;i++){
    const x=336+rand(i+318)*212, y=15+rand(i+121)*170;
    const r=3+rand(i+602)*12;
    if(x-r<hillEdge(y)+9)continue;
    map.moveTo(x-r,y+6).lineTo(x,y-r).lineTo(x+r,y+6).stroke({color:ink,alpha:.7,width:1.3});
    map.moveTo(x,y-r).lineTo(x+1,y+3).lineTo(x+r,y+6).fill({color:ink,alpha:.38});
  }
  for(let i=0;i<34;i++){
    const x=-370+rand(i+4)*137,y=rand(i+173)*187-50;
    map.moveTo(x-6,y).quadraticCurveTo(x-3,y+4,x,y).quadraticCurveTo(x+3,y+4,x+6,y)
      .stroke({width:1.3,color:ink,alpha:.55});
  }
  for(let i=0;i<900;i++){
    const x=rand(i+824)*1060-530,y=rand(i+1770)*444-222;
    if(Math.abs(x)>205)map.rect(x,y,1+rand(i)*4,1).fill({color:ink,alpha:rand(i+235)*.29});
  }
  route(map);
  g.rect(-538,-223,1076,446).stroke({width:4,color:ink});
  g.rect(-544,-229,1088,458).stroke({width:1,color:ink});
  for(let i=-26;i<=26;i++)for(const s of [-1,1])g.rect(i*20,224*s-1,10,4*s).fill({color:ink,alpha:.72});
  const fold=paper.addChild(new Graphics());
  for(const x of [-306,278]){
    fold.rect(x-26,-238,26,478).fill({fill:metal(0xe1c590,0x603624),alpha:.24});
    fold.rect(x,-238,2,478).fill({color:0xffefbe,alpha:.7});
    fold.rect(x+2,-238,12,478).fill({color:0xffffd1,alpha:.13});
  }
  fold.rect(-550,25,1100,3).fill({color:0x563624,alpha:.22});
  fold.rect(-550,28,1100,2).fill({color:0xffefd8,alpha:.33});
}
