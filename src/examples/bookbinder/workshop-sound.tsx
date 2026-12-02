import {clipAtContact, defineAudioProgram, distanceGain, type AudioCue, type AudioRole, type Recording} from '../../audio/timeline';
import {ambienceCue, AudioTrack} from '../../audio/track';
import {localPoint} from '../../core/spatial';
import {createRemotionScene} from '../../remotion/create-scene';
import mix from '../sound-mix-catalog.json';
import {handoffFrames, handoffPose} from './handoff-motion';
import {bookbinderWorkshopFinishScene} from './handoff-scene';
import {cameraForWorkshop} from './room-camera';
import {roomUnproject} from './room-perspective';

const Picture = createRemotionScene(bookbinderWorkshopFinishScene);
const {fps, durationInFrames} = bookbinderWorkshopFinishScene.settings;

function atlasDistance(frame: number) {
  const time = frame / fps;
  const camera = cameraForWorkshop(time);
  const atlas = handoffPose(time).atlas;
  const [x, y, z] = roomUnproject(localPoint([0,-33.5], atlas), 0);
  return Math.hypot(x - camera.x, y, z - camera.z);
}

// Calibrate from the settled camera position on the atlas plane, in room units.
const nearDistance = atlasDistance(114);
function atlasGain(frame: number) {
  return distanceGain(Math.max(0, atlasDistance(frame) - nearDistance), 620);
}

function atlasCue(recording: Recording, frame: number, label: string, role: AudioRole): AudioCue {
  return {...clipAtContact({id:recording.id, frame, gain:1}, recording, fps), label, role};
}

const recordings = mix.designed;
const bookHandling = recordings['atlas-pickup'];
// Keep the closed grip quiet. Time the cue to the first legible lift motion.
const pickup = atlasCue(bookHandling, handoffFrames.pickup + 4, 'Атлас отрывается от стола', 'motion');
// Use the same closed-book texture on the visible contact of the left palm.
const handoff: AudioCue = {
  ...atlasCue(bookHandling, handoffFrames.leftContact, 'Левая ладонь подхватывает атлас', 'contact'),
  id:'atlas-left-support',
  gain:.78,
};
const land = atlasCue(recordings['atlas-to-table'], handoffFrames.land, 'Закрытый атлас ложится на дерево', 'contact');
const air: AudioCue = {
  ...ambienceCue(recordings.air.file, durationInFrames, fps, .52),
  label:'Тихий фон мастерской',
  gainEnvelope:[
    {frame:10,gain:1}, {frame:56,gain:1}, {frame:75,gain:.56}, {frame:101,gain:.56},
    {frame:124,gain:1}, {frame:174,gain:1}, {frame:192,gain:.7},
  ],
};

export const bookbinderAudio = defineAudioProgram([
  air,
  {...pickup,gainEnvelope:[
    {frame:0,gain:atlasGain(pickup.from)},
    {frame:pickup.durationInFrames - 1,gain:atlasGain(pickup.from + pickup.durationInFrames - 1)},
  ]},
  {...handoff,perspectiveGain:atlasGain(handoffFrames.leftContact)},
  {...land,perspectiveGain:atlasGain(handoffFrames.land)},
], {label:'A · ровная перспектива', cues:[air, pickup, handoff, land]});

export function BookbinderWorkshopSound() {
  return <><Picture/><AudioTrack {...bookbinderAudio}/></>;
}

export function BookbinderWorkshopSoundFlat() {
  return <><Picture/><AudioTrack cues={bookbinderAudio.reference!.cues}/></>;
}
