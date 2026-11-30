import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Player, type PlayerRef } from '@remotion/player';
import {scenes} from './examples/scenes';
import {renderExampleNavigation} from './example-navigation';
renderExampleNavigation('player.html');
import { exampleChoice } from './example-choice';
import {FrameReview} from './player/frame-review';
const example=exampleChoice(location.search);
const {settings,Component:Scene}=scenes[example];
function Preview() {
  const player = useRef<PlayerRef>(null);
  useEffect(() => { Object.assign(window, { curioPlayer: player.current }); }, []);
  return <FrameReview scene={example} settings={settings} player={player}><Player ref={player} component={Scene} durationInFrames={settings.durationInFrames} fps={settings.fps}
    // A seek can briefly keep the old and new audio groups mounted together.
    // The current pilot peaks at three cues: 3 + 3 plus two spare shared tags.
    numberOfSharedAudioTags={8}
    compositionWidth={settings.width} compositionHeight={settings.height} controls loop
    style={{ width: '100%', aspectRatio: `${settings.width} / ${settings.height}` }} /></FrameReview>;
}
createRoot(document.querySelector('#player')!).render(<Preview />);

for (const id of ['viewer-link','direct-link']) document.querySelector<HTMLAnchorElement>(`#${id}`)!.search = location.search;
