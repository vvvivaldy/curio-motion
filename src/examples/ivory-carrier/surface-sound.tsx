import {Html5Audio, Sequence, staticFile} from 'remotion';
import {createRemotionScene} from '../../remotion/create-scene';
import {soundAssets as tile} from '../human-chair-sound-v2/assets';
import {courierSoundAssets} from '../raccoon-courier/sound';
import {createCarrierModel, defaultDesign, handling} from './motion';
import {createCarrierScene} from './scene';
import {carrierTiming, ivoryCarrierSettings as settings} from './settings';

const floorSeam = 637;
export const carrierSurfaceSoundScene = createCarrierScene(defaultDesign, floorSeam);
const Picture = createRemotionScene(carrierSurfaceSoundScene);
const {fps} = settings;
const contactFrame = (actionTime: number) => Math.ceil(actionTime * fps / carrierTiming.tempo - 1e-8);

function courierRecording(asset: typeof courierSoundAssets[keyof typeof courierSoundAssets]) {
  return {file: 'audio/sfx/courier/' + asset.id + '.wav', duration: asset.durationSeconds, attack: asset.activityAnchorSeconds};
}
const wood = [courierRecording(courierSoundAssets.shoe0), courierRecording(courierSoundAssets.shoe1)];
const tiles = [tile.tile0, tile.tile1];

function cue(id: string, frame: number, surface: 'wood' | 'tile' | 'bench wood', asset: {file: string; duration: number; attack: number}, volume: number) {
  return {id, frame, surface, file: asset.file, volume, attack: asset.attack,
    from: Math.max(0, Math.round(frame - asset.attack * fps)), duration: Math.ceil(asset.duration * fps)};
}

const contacts = createCarrierModel().tracks.flatMap((track, side) => track.map((step, index) => {
  // Use the center of the sole between heel and toe at the authored landing.
  const surface = step.to[0] + 8.5 < floorSeam ? 'wood' : 'tile';
  return cue('step-' + side + '-' + index, contactFrame(step.end), surface,
    (surface === 'wood' ? wood : tiles)[side], surface === 'wood' ? .64 : .55);
}));

export const carrierSurfaceCues = [
  ...contacts,
  cue('placement', contactFrame(handling.place[1]), 'bench wood', courierRecording(courierSoundAssets.wood), .65),
].sort((a, b) => a.frame - b.frame);

export function CarrierSurfaceSound() {
  return <><Picture/>{carrierSurfaceCues.map(c =>
    <Sequence key={c.id} from={c.from} durationInFrames={c.duration} layout="none">
      <Html5Audio src={staticFile(c.file)} volume={c.volume}/>
    </Sequence>,
  )}</>;
}
