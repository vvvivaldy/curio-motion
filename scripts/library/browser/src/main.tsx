import {createRoot} from 'react-dom/client';
import {Player,type PlayerRef} from '@remotion/player';
import {films} from './films';

const query=new URLSearchParams(location.search);
const current=films.find(item=>item.id===query.get('film'))??films[0];
const {fps,durationInFrames,width,height}=current.settings;
const check=query.has('check');
let player:PlayerRef|null=null;
function Screen(){
  return <>
    <header><strong>Curio Motion</strong><nav>{films.map(({id,title})=>
      <a key={id} href={'?film='+id} aria-current={current.id===id?'page':undefined}>{title}</a>)}</nav></header>
    <h1>{current.title}</h1>
    <div id="player">
      <Player ref={instance=>{player=instance;}} component={current.Component}
        durationInFrames={durationInFrames} fps={fps} compositionWidth={width} compositionHeight={height}
        controls style={{width:'100%'}}/>
    </div>
    <footer><span>{width} × {height} · {fps} кадра/с · {durationInFrames/fps} с</span>
      <span>{current.audio?'Со звуком':'Без звука'}</span></footer>
    {check&&<div id="direct"/>}
  </>;
}
createRoot(document.querySelector('#app')!).render(<Screen/>);
if(check){
  const init=async()=>{
    const host=document.querySelector<HTMLElement>('#direct');
    if(!host||!player)return void requestAnimationFrame(init);
    const direct=await current.stage(host);
    direct.draw(0);
    Object.assign(window,{probe:{player,direct,frames:durationInFrames,id:current.id}});
  };
  requestAnimationFrame(init);
}
