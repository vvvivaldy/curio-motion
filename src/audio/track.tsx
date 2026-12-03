import {SpatialClip} from './spatial-clip';
import {effectiveCue} from './choice';
import {createContext, useContext} from 'react';
import {Html5Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {gainAtFrame, type AudioCue, type AudioProgram, type AudioRole} from './timeline';

interface AudioReviewMode {
  readonly reference: boolean;
  readonly solo: AudioRole | null;
}

export const CueChoiceContext = createContext<{
  cue: AudioCue;
  audition: 'scene' | 'solo' | null;
} | null>(null);

export const AudioReviewContext = createContext<AudioReviewMode>({reference:false, solo:null});

function fade(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x*x*(3-2*x);
}

/** A loop-ready recording keeps scene air independent of individual sound effects. */
export function ambienceCue(file: string, durationInFrames: number, fps: number, gain: number): AudioCue {
  const limit = Math.floor((durationInFrames-1)/2);
  return {id:'ambience',file,from:0,durationInFrames,gain,loop:true,role:'ambience',
    fadeIn:Math.min(limit,Math.round(.25*fps)),fadeOut:Math.min(limit,Math.round(.5*fps))};
}

export function cueGain(cue: AudioCue, frame: number) {
  const tail = cue.fadeOut ?? Math.min(3, Math.floor((cue.durationInFrames-1)/2));
  const attack = cue.fadeIn ? fade(frame/cue.fadeIn) : 1;
  const release = tail ? fade((cue.durationInFrames-1-frame)/tail) : 1;
  return cue.gain * attack * release * (cue.perspectiveGain ?? 1) * gainAtFrame(cue.gainEnvelope, frame);
}

export function AudioTrack({cues, reference, premountFor = 0}: AudioProgram & {premountFor?:number}) {
  const {fps} = useVideoConfig();
  const review = useContext(AudioReviewContext);
  const choice = useContext(CueChoiceContext);
  const referenceTrack = review.reference && !choice?.audition ? reference?.cues : undefined;
  const track = referenceTrack ?? cues;
  const muted = (cue: AudioCue) => choice?.audition
    ? choice.audition === 'solo' && cue.id !== choice.cue.id
    : review.solo !== null && cue.role !== review.solo;
  // Remotion premounts only sequences with a layout. Its wrapper is invisible and click-through.
  const layout = premountFor ? {premountFor, style:{pointerEvents:'none' as const}} : {layout:'none' as const};
  return <>{track.map(base => {
    const cue = effectiveCue(base, referenceTrack ? null : choice?.cue);
    const clip = (src:string, prepared:boolean) => <Sequence key={cue.id} name={cue.label ?? cue.id} from={cue.from}
      durationInFrames={cue.durationInFrames} {...layout}>
      <Html5Audio src={src} trimBefore={prepared ? undefined : cue.trimBefore} trimAfter={prepared ? undefined : cue.trimAfter} loop={prepared ? undefined : cue.loop}
        acceptableTimeShiftInSeconds={prepared ? 1/fps : undefined}
        pauseWhenBuffering={premountFor ? true : undefined}
        muted={muted(cue)}
        loopVolumeCurveBehavior="extend" volume={frame => cueGain(cue, frame)}/>
    </Sequence>;
    return cue.spatial ? <SpatialClip key={cue.id} cue={cue}>{src => clip(src,true)}</SpatialClip> : clip(staticFile(cue.file),false);
  })}</>;
}
