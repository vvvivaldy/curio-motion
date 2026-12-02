import {Container} from 'pixi.js';
import {defineAudioProgram, type AudioCue} from '../../audio/timeline';
import {AudioTrack} from '../../audio/track';
import type {SceneDefinition} from '../../core/stage';
import {createRemotionScene} from '../../remotion/create-scene';
import {windowGustScene} from '../window-gust/scene';
import {windowGustAudio} from '../window-gust/sound';
import {yardCraneScene} from '../yard-crane/scene';
import {craneAudio} from '../yard-crane/sound';

import {outdoorFrames, spaceCutSettings} from './settings';

const cut = windowGustScene.settings.durationInFrames;
const halfOverlap = 6;

type Shot =
  | {kind: 'interior'; pose: ReturnType<typeof windowGustScene.pose>}
  | {kind: 'yard'; pose: ReturnType<typeof yardCraneScene.pose>};
type Drawing = {
  interior: Container;
  yard: Container;
  interiorDrawing: ReturnType<typeof windowGustScene.createDrawing>;
  yardDrawing: ReturnType<typeof yardCraneScene.createDrawing>;
};

export const spaceCutScene: SceneDefinition<Shot, Drawing> = {
  settings: spaceCutSettings,
  pose(time) {
    const frame = Math.round(time * spaceCutSettings.fps);
    return frame < cut
      ? {kind: 'interior', pose: windowGustScene.pose(time)}
      : {kind: 'yard', pose: yardCraneScene.pose((frame - cut) / spaceCutSettings.fps)};
  },
  createDrawing(root) {
    const interior = new Container();
    const yard = new Container();
    root.addChild(interior, yard);
    return {interior, yard, interiorDrawing: windowGustScene.createDrawing(interior),
      yardDrawing: yardCraneScene.createDrawing(yard)};
  },
  draw(drawing, shot, context) {
    drawing.interior.visible = shot.kind === 'interior';
    drawing.yard.visible = shot.kind === 'yard';
    if (shot.kind === 'interior') {
      windowGustScene.draw(drawing.interiorDrawing, shot.pose, context);
    } else {
      const frame = context.frame - cut;
      yardCraneScene.draw(drawing.yardDrawing, shot.pose, {frame, time: frame / spaceCutSettings.fps});
    }
  },
};

const room = windowGustAudio.cues.find(cue => cue.id === 'window-room')!;
const yard = craneAudio.cues.find(cue => cue.id === 'crane-yard')!;
const yardEntry = cut - halfOverlap;

function bedPair(overlap: boolean): AudioCue[] {
  const edgeFrames = Array.from({length: 2 * halfOverlap + 1}, (_, frame) => frame);
  const position = (frame: number) => frame / (2 * halfOverlap) * (Math.PI / 2);
  return [
    {...room, durationInFrames: cut + halfOverlap + 1,
      gainEnvelope: edgeFrames.map(frame => ({frame: yardEntry + frame,
        gain: overlap && frame !== edgeFrames.length - 1 ? Math.cos(position(frame)) : Number(frame < halfOverlap)}))},
    {...yard, from: yardEntry, durationInFrames: outdoorFrames + halfOverlap, fadeIn: 0,
      gainEnvelope: edgeFrames.map(frame => ({frame,
        gain: overlap ? Math.sin(position(frame)) : Number(frame >= halfOverlap)}))},
  ];
}

const actionCues = [
  ...windowGustAudio.cues.filter(cue => cue.role !== 'ambience')
    .map(cue => ({...cue, fadeOut: halfOverlap})),
  ...craneAudio.cues.filter(cue => cue.role !== 'ambience' && cue.from + cue.durationInFrames <= outdoorFrames)
    .map(cue => ({...cue, from: cue.from + cut})),
];

export const spaceCutAudio = defineAudioProgram([...bedPair(true), ...actionCues],
  {label: 'A · резкая смена фона', cues: [...bedPair(false), ...actionCues]});
const Picture = createRemotionScene(spaceCutScene);

export function SpaceCutSound() {
  return <><Picture/><AudioTrack {...spaceCutAudio}/></>;
}

export function SpaceCutSoundFlat() {
  return <><Picture/><AudioTrack cues={spaceCutAudio.reference!.cues}/></>;
}
