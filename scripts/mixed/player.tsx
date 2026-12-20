import {Player,type PlayerRef} from '@remotion/player';
import {createRoot} from 'react-dom/client';
import {edit,type ShotProps} from './film';
import {project} from './timeline.mjs';
import type {ComponentType} from 'react';
import type {CameraMove} from './camera';

declare global {
  interface Window { harbor:PlayerRef|null }
}
export function mount(Top:ComponentType<ShotProps>,move:CameraMove) {
  const {durationInFrames,fps,width,height}=project;
  const Film=edit(Top);
  createRoot(document.getElementById('study')!).render(
    <Player component={Film} inputProps={{move}} durationInFrames={durationInFrames} fps={fps}
      compositionWidth={width} compositionHeight={height} initiallyMuted
      style={{width,height}} ref={player=>{window.harbor=player;}}/>
  );
}
