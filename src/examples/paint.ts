import {FillGradient,Graphics} from 'pixi.js';

/** Vector paint factories. Construct once per stage, never inside pose(time). */
export function wash(...colors:(number|string)[]){
 return new FillGradient({type:'linear',start:{x:0,y:0},end:{x:0,y:1},textureSpace:'local',
   colorStops:colors.map((color,i)=>({offset:i/(colors.length-1),color}))});
}
export function bloom(color:number,alpha=.72){
 const rgb='#'+color.toString(16).padStart(6,'0');
 return new FillGradient({type:'radial',center:{x:.5,y:.5},innerRadius:0,outerRadius:.5,
   colorStops:[0,.12,.27,.54,.79,1].map(offset=>({offset,
    color:rgb+Math.round(255*alpha*(1-offset)**2.4).toString(16).padStart(2,'0')}))});
}
/** Stable indexed noise for fixed flecks of paper, glass and foliage. */
export function grain(i:number){
 const n=Math.sin(i*146.179+14.587)*17871.57;
 return n-Math.floor(n);
}
export function glint(g:Graphics,x:number,y:number,r:number,color=0xfffacf,alpha=1){
 g.moveTo(x,y-r).quadraticCurveTo(x,y,x+r*.68,y).quadraticCurveTo(x,y,x,y+r)
 .quadraticCurveTo(x,y,x-r*.68,y).quadraticCurveTo(x,y,x,y-r).fill({color,alpha});
}
