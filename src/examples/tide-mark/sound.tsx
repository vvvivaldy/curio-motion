import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {tideMarkScene} from './scene';
import score from './audio.json';

const Picture = createRemotionScene(tideMarkScene);
const audioReview = compileSceneSound(tideMarkScene.settings, score.tracks.flatMap(recording =>
  recording.cues.map(({frame, gain}) => ({
    id: recording.id + '-' + frame, label: recording.id, kind: 'contact' as const,
    role: 'contact' as const, recording, frame, gain,
  }))
));
export const tideMarkSound = {audioReview, Component: () => <><Picture/><AudioTrack {...audioReview}/></>};
