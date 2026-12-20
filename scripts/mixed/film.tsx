import {useLayoutEffect,type ComponentType} from 'react';
import {AbsoluteFill,Composition,getRemotionEnvironment,Html5Audio,Html5Video,OffthreadVideo,Sequence,staticFile,useCurrentFrame} from 'remotion';
import {createRemotionScene,StageContext} from '../../src/remotion/create-scene';
import {portTicketScene} from '../../src/examples/port-ticket/scene';
import type {StageOptions} from '../../src/core/stage';
import {project,tracks} from './timeline.mjs';
import {Table} from './Table';
import type {CameraMove} from './camera';

const Ticket=createRemotionScene({...portTicketScene,renderer:'canvas' as const,
  settings:{...portTicketScene.settings,backgroundAlpha:0}});
const drawing:StageOptions={onReady:info=>console.log('CURIO_RENDERER '+JSON.stringify(info))};
export type ShotProps={move:CameraMove;frame:number};
const interval=({timelineIn,timelineOut}:typeof tracks.top|typeof tracks.plate|typeof tracks.ticket|typeof tracks.title)=>
  ({from:timelineIn,durationInFrames:timelineOut-timelineIn});

function Plate(){
  const frame=useCurrentFrame();
  const props={src:staticFile('coast.mp4'),muted:true,
    style:{width:'100%',height:'100%',objectFit:'contain' as const}};
  if(getRemotionEnvironment().isRendering) return <OffthreadVideo {...props}/>;
  // A paused HTMLVideoElement can truncate 73/24 to 3.041666, just
  // inside frame 72. Move the seek into the intended frame, once.
  return <Html5Video {...props} onSeeked={event=>{
    const video=event.currentTarget, start=frame/project.fps;
    if(video.paused && video.currentTime<start && start-video.currentTime<.000002)
      video.currentTime=start+.0001;
  }}/>;
}

function Farewell(){
  const frame=useCurrentFrame();
  const u=Math.max(0,(frame-10)/13);
  return <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,#214652,#081d2b 74%)',
    color:'#ffda95',opacity:1-u*u*(3-2*u),alignItems:'center',justifyContent:'center'}}>
    <svg width="620" height="122" viewBox="0 0 620 122">
      <path d="M30 64H215M405 64H590" stroke="#bd7950" strokeWidth="2"/>
      <circle cx="310" cy="61" r="49" fill="#b33925" stroke="#ffd895" strokeWidth="3"/>
      <path d="M289 47L310 28L331 47ZM297 51H323L332 86H288ZM272 49L293 54V59L272 65ZM327 54L348 49V65L327 59Z" fill="#ffe1a1"/>
      <path d="M291 69H329" stroke="#b33925" strokeWidth="7"/>
    </svg>
    <div style={{font:'bold 94px Georgia, serif',letterSpacing:5,marginTop:8}}>До маяка</div>
  </AbsoluteFill>;
}

// The live and cached paths share a single timeline, video decoder and mix.
export function edit(Top:ComponentType<ShotProps>) {
  function Detail({move}:{move:CameraMove}){
    const frame=useCurrentFrame();
    useLayoutEffect(()=>{console.log('CURIO_CAMERA '+move);},[move]);
    return <><Table frame={frame} move={move}/><Top frame={frame} move={move}/></>;
  }
  return function Harbor({move}:{move:CameraMove}) {
    return <AbsoluteFill style={{backgroundColor:'black'}}>
      <Sequence {...interval(tracks.plate)} name="Coast">
        <Plate/>
      </Sequence>
      <Sequence {...interval(tracks.ticket)} name="Pass">
        <StageContext.Provider value={drawing}><Ticket/></StageContext.Provider>
      </Sequence>
      <Sequence {...interval(tracks.top)} name="Spindle"><Detail move={move}/></Sequence>
      <Sequence {...interval(tracks.title)} name="Title"><Farewell/></Sequence>
      <Html5Audio src={staticFile('master.wav')}/>
    </AbsoluteFill>;
  };
}
export function movie(Top:ComponentType<ShotProps>){
  const Film=edit(Top);
  return ()=><Composition id="Harbor" {...project} component={Film} defaultProps={{move:'A' as CameraMove}}/>;
}
