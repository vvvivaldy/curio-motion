import {findFoleyRecordings} from '../../audio/foley';
import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import type {CueChoices} from '../../audio/timeline';
import type {SpatialSource} from '../../audio/spatial';
import {createRemotionScene} from '../../remotion/create-scene';
import {lanternEvents, lanternPose, lanternRelease} from './motion';
import {lanternFlightScene} from './scene';
import {lanternFlightSettings as settings} from './settings';

const recordings = (action:string, material:string) => findFoleyRecordings({action, material, strict:true});
const wings = recordings('fly','wings');
const wood = recordings('tap','wood')[0], cloth = recordings('rustle','cloth')[0];
const {contact, landing} = lanternEvents;
const Picture = createRemotionScene(lanternFlightScene);

function soundtrack(space: SpatialSource['space']) {
  const spatial: SpatialSource = {space, panAtFrame(frame) {
    const pose = lanternPose(frame / settings.fps);
    return space === 'screen' ? 2 * pose.screenX - 1 : pose.roomPan;
  }};
  const program = compileSceneSound(settings, [
    {kind:'span', id:'wings', label:'Полёт светляка', role:'motion', from:0, to:landing, gain:.72,
      fadeIn:2, fadeOut:3, recording:wings[0], spatial, gainEnvelope:[
        {frame:0,gain:.75},{frame:contact-2,gain:.9},{frame:contact+2,gain:.12},
        {frame:lanternRelease-1,gain:.12},{frame:lanternRelease+3,gain:.85}]},
    {kind:'contact', id:'bead', label:'Хват деревянной бусины', frame:contact, role:'contact', recording:wood, gain:.43},
    {kind:'contact', id:'shelf', label:'Полка принимает вес', frame:landing, role:'contact', recording:wood, gain:.18},
    {kind:'contact', id:'cloth', label:'Сукно под лапками', frame:landing, role:'contact', recording:cloth, gain:.58},
  ]);
  const original = program.cues.find(cue => cue.id === 'wings');
  const choices: CueChoices | undefined = original && {label:'Полёт светляка', original,
    options:wings.map(recording => ({
      label:recording.id === 'bee' ? 'Пчела крупным планом' : recording.id === 'crepine' ? 'Пчела Crepine' : recording.id,
      detail:recording.layers?.[0].source.author ?? recording.id,
      cue:recording.file === original.file ? original : {...original,file:recording.file},
    }))};
  const Component = () => <><Picture/><AudioTrack {...program} premountFor={8}/></>;
  return {Component, audioReview:program, soundChoices:choices};
}

export const lanternScreenSound = soundtrack('screen');
export const lanternRoomSound = soundtrack('room');
