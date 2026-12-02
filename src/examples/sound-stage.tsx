import bank from './sound-stage-catalog.json';
import mixBank from './sound-mix-catalog.json';
import {clipAtContact, defineAudioProgram, resolveContacts, type AudioCue, type CueChoices, type Recording, type SoundBank, type SoundContact} from '../audio/timeline';
import {compileSceneSound, type SceneSoundEvent} from '../audio/scene-sound';
import {ambienceCue, AudioTrack} from '../audio/track';
import {createRemotionScene} from '../remotion/create-scene';
import {robotMotionBeats} from './amber-robot/motion';
import {amberRobot25dScene} from './amber-robot-25d/scene';
import {eightDistrictsChartScene,regionalChartScene} from './delivery-infographic/chart-scene';
import {eightDistrictsChartAudio, regionalChartAudio} from './delivery-infographic/foley';
import {infographicTiming} from './delivery-infographic/motion';
import {deliveryInfographicScene} from './delivery-infographic/scene';
import {createCarrierModel, defaultDesign, handling} from './ivory-carrier/motion';
import {carrierSole,createCarrierScene} from './ivory-carrier/scene';
import {carrierTiming, ivoryCarrierSettings} from './ivory-carrier/settings';
import {morningDeliveryScene} from './morning-delivery/scene';
import {morningSegments} from './morning-delivery/motion';
import {morningSoundCues} from './morning-delivery/sound';
import {courierSoundAssets} from './raccoon-courier/sound';
import {canLiftWindow, canReturnTime, pours, waterRelease} from './robot-drop-study/motion';
import {workshopDoorScene, workshopDoorTiming} from './workshop-door/scene';

export const carrierMaterialFloor = {tileFrom: 487, concreteFrom: 666} as const;
export type CarrierMaterial = 'wood' | 'tile' | 'concrete';
export const carrierMaterialNames: Record<CarrierMaterial,string> = {wood:'Дерево',tile:'Плитка',concrete:'Бетон'};
export function carrierSurfaceAt(x: number): CarrierMaterial {
  const {tileFrom,concreteFrom}=carrierMaterialFloor;
  return x < tileFrom ? 'wood' : x < concreteFrom ? 'tile' : 'concrete';
}
const sneakerBanks: SoundBank[] = ['wood', 'tile', 'concrete'].map(material => ({
  action: 'step', material, source: 'startas-low-sneaker',
  recordings: Object.values(bank.recordings).filter(recording => recording.source === material),
}));
const desk = courierSoundAssets.wood;
const woodTap = {id: desk.id, file: 'audio/sfx/courier/' + desk.id + '.wav',
  attack: desk.activityAnchorSeconds, seconds: desk.durationSeconds};

export const carrierMaterialScene = createCarrierScene(defaultDesign, carrierMaterialFloor.tileFrom, carrierMaterialFloor.concreteFrom);

function carrierFrame(actionSeconds: number) {
  return Math.ceil(actionSeconds * ivoryCarrierSettings.fps / carrierTiming.tempo - 1e-8);
}

const carrier = createCarrierModel();
export const carrierFootfalls = carrier.tracks.flatMap((track, side) => track.map((step, index) => {
  const sole = carrierSole(step.to,defaultDesign.heightScale);
  const material = carrierSurfaceAt(sole.centre[0]);
  return {id: 'step-' + side + '-' + index, frame: carrierFrame(step.end), material,
    action: 'step', source: 'startas-low-sneaker', gain: index < 2 ? .72 : .85, side, sole};
})).sort((a,b)=>a.frame-b.frame);
const carrierPlacement: SoundContact = {id: 'box-on-bench', frame: carrierFrame(handling.place[1]),
  action: 'box-placement', material: 'wood', gain: .90};
export const carrierContacts = resolveContacts([...carrierFootfalls, carrierPlacement],
  [...sneakerBanks, {action: 'box-placement', material: 'wood', recordings: [woodTap]}],
  ivoryCarrierSettings.fps, 'carrier-3-surfaces');

function active(contacts: ReturnType<typeof resolveContacts>) {
  return contacts.flatMap(result => result.cue ? [result.cue] : []);
}

function bed(id: string, file: string, from: number, to: number, gain: number, fadeIn: number, fadeOut: number): AudioCue {
  return {id, file, from, durationInFrames: to - from, gain, fadeIn, fadeOut};
}

const R = bank.recordings;
const M = mixBank.designed;
function impact(id: string, frame: number, gain: number, asset: Recording, fps: number) {
  return {frame, attack: asset.attack, cue: clipAtContact({id, frame, gain}, asset, fps)};
}

function firstVisibleLift() {
  const start = carrierFrame(handling.lift[0]);
  const end = carrierFrame(handling.lift[1]);
  const height = (frame: number) => carrier.boxGeometry(
    carrierTiming.actionTime(frame / ivoryCarrierSettings.fps),
  ).frame.origin[1];
  const rest = height(start);
  for (let frame = start + 1; frame <= end; frame++) {
    if (rest - height(frame) >= 1) return frame;
  }
  throw new Error('Box lift has no visible height change');
}
export const carrierFoley = [
  impact('cardboard-grip', carrierFrame(handling.grip[1]), .93, M['carrier-grip-early'], ivoryCarrierSettings.fps),
  impact('cardboard-off-floor', firstVisibleLift(), .76, M['carrier-off-floor-short'], ivoryCarrierSettings.fps),
];
const cleaned = new Map(Object.entries(mixBank.recorded));
function mixCues(cues: readonly AudioCue[]) {
  return cues.map(cue => {
    const recording = cleaned.get(cue.file);
    return recording ? {...cue,file:recording.file} : cue;
  });
}
function sceneAir(settings: {fps:number;durationInFrames:number}, gain: number) {
  return ambienceCue(M.air.file, settings.durationInFrames, settings.fps, gain);
}
const robotFps = amberRobot25dScene.settings.fps;
const robotFrame = (t: number) => Math.ceil(t * robotFps - 1e-8);
export const robotWaterWindows = pours.map(pour => ({
  firstRelease: robotFrame(pour.start), lastRelease: robotFrame(pour.end),
  firstSoil: robotFrame(waterRelease(pour, pour.start).contact),
  lastSoil: robotFrame(waterRelease(pour, pour.end).contact),
}));
export const robotSeat = resolveContacts([{id:'can-on-bench', frame: robotFrame(canReturnTime),
  action:'can-placement', material:'wood', gain:.42}],
  [{action:'can-placement', material:'wood', recordings:[woodTap]}], robotFps, 'garden');
const {grip, letGo} = robotMotionBeats;
const robotContactEvents = [
  {id:'jaw-closes-on-handle', label:'Хват ручки лейки', frame:robotFrame(grip[1]), recording:M['robot-grip-contact']},
  {id:'can-takes-load', label:'Лейка принимает вес', frame:robotFrame(canLiftWindow[0]) + 4, recording:M['robot-load-contact']},
  {id:'jaw-releases-handle', label:'Пальцы отпускают ручку', frame:robotFrame(letGo[1]), recording:M['robot-release-contact']},
];
const air = sceneAir(amberRobot25dScene.settings, .62);
const robotWaterEvents = robotWaterWindows.flatMap(({firstRelease,lastRelease,firstSoil,lastSoil}, i): SceneSoundEvent[] => [
  {kind:'span', id:'flow-' + i, label:'Струя ' + (i + 1), role:'motion', from:firstRelease, to:lastRelease,
    recording:cleaned.get(R['steady-flow'].file), gain:.56, fadeIn:4, fadeOut:5},
  {kind:'span', id:'soil-' + i, label:'Вода падает на грунт ' + (i + 1), role:'motion', from:firstSoil, to:lastSoil + 6,
    recording:cleaned.get((i === 0 ? R['soil-pour-a'] : R['soil-pour-b']).file),
    gain:.96, fadeIn:3, fadeOut:10},
]);
const {event: robotSeatEvent} = robotSeat[0];
export const robotAudio = compileSceneSound(amberRobot25dScene.settings, [
  {...air, kind:'span', to:air.durationInFrames, label:'Фон теплицы', role:'ambience', recording:M.air},
  ...robotContactEvents.map(event => ({...event, kind:'contact', role:'contact', gain:1} as const)),
  ...robotWaterEvents,
  {...robotSeatEvent, kind:'contact', label:'Лейка на скамье', role:'contact',
    recording:cleaned.get(woodTap.file)},
]);
export const robotSoundCues = robotAudio.cues;
export const robotFoley = robotContactEvents.map(event => ({
  frame:event.frame, attack:event.recording.attack, cue:robotSoundCues.find(cue => cue.id === event.id)!,
}));

const {open, close} = workshopDoorTiming;
const doorFps = workshopDoorScene.settings.fps;
export const doorSeat = resolveContacts([{id:'door-stop', frame:close[1], action:'door-stop', material:'wood', gain:.71}],
  [{action:'door-stop', material:'wood', recordings:[R['door-latch-home']]}], doorFps, 'workshop');
export const doorUnlatch = impact('door-unlatches', open[0] + 1, .53, R['door-unlatch'], doorFps);
export const doorSoundCues: AudioCue[] = mixCues([
  sceneAir(workshopDoorScene.settings, .73),
  doorUnlatch.cue,
  bed('opening-swing', R['door-swing-open'].file, open[0] + 7, open[0] + 17, .54, 2, 4),
  bed('closing-swing', R['door-swing-close'].file, close[1] - 15, close[1] - 9, .51, 2, 3),
  ...active(doorSeat),
]);

const chartFps = deliveryInfographicScene.settings.fps;
const chartPhrase = M['chart-rhythm-phrase'];
export const chartSoundCues: AudioCue[] = [{
  id: 'chart-rhythm-phrase',
  file: chartPhrase.file,
  from: Math.ceil(infographicTiming.growth[0] * chartFps),
  durationInFrames: Math.ceil(chartPhrase.seconds * chartFps),
  gain: 1,
  role: 'music', label: 'Ритмическая фраза диаграммы', attackOffset: 0,
  fadeOut: 0,
}];
export const deliverySoundCues: AudioCue[] = mixCues([
  {...sceneAir(morningDeliveryScene.settings, .60),label:'Фон доставки'},
  ...morningSoundCues.map(cue => ({
    id: cue.id, file: cue.asset, from: cue.from, durationInFrames: cue.durationInFrames, fadeOut: cue.fadeOut,
    role: cue.role, label: cue.action, attackOffset: cue.attackFrame - cue.from,
    gain: cue.id === 'courier-paper-turn' ? Math.min(1, cue.gain * 1.15) : cue.gain,
  })),
  ...chartSoundCues.map(cue=>({...cue,from:cue.from+morningSegments.infographic.from})),
]);

export const deliveryAudio = defineAudioProgram(deliverySoundCues);

const ChartPicture = createRemotionScene(deliveryInfographicScene);
const ChartRegionalPicture = createRemotionScene(regionalChartScene);
const ChartEightPicture = createRemotionScene(eightDistrictsChartScene);
const CarrierPicture = createRemotionScene(carrierMaterialScene);
const RobotPicture = createRemotionScene(amberRobot25dScene);
const DoorPicture = createRemotionScene(workshopDoorScene);
const DeliveryPicture = createRemotionScene(morningDeliveryScene);
const carrierStepsAndPlacement = active(carrierContacts).map(cue => cue.id==='step-0-1'
  ? {...cue, file: M['carrier-last-step-tail'].file, fadeOut: 0}
  : cue);
export const carrierMaterialCues = mixCues([...carrierStepsAndPlacement, ...carrierFoley.map(hit => hit.cue)]);
const carrierFoleyLabels: Record<string,string> = {
  'box-on-bench':'Коробка на столе',
  'cardboard-grip':'Хват коробки',
  'cardboard-off-floor':'Коробка отрывается от пола',
};
export const carrierAudio = defineAudioProgram(carrierMaterialCues.map(cue=>{
  const step = carrierFootfalls.find(event=>event.id===cue.id);
  return {...cue,label:step?'Шаг · '+carrierMaterialNames[step.material]:carrierFoleyLabels[cue.id],
    role:cue.id==='cardboard-off-floor'?'motion':'contact'};
}));
const firstTile = carrierFootfalls.find(step => step.material === 'tile')!;
const originalTile = carrierAudio.cues.find(cue => cue.id === firstTile.id)!;
const tileDescriptions: Record<string, string> = {
  'mix-tile-1':'Контакт с подводкой подошвы',
  'mix-tile-2':'Короткий вход в опору',
  'mix-tile-3':'Более длинная подводка к удару',
  'mix-tile-4':'Отдельный удар той же подошвы',
};
export const carrierTileChoices: CueChoices = {
  label:'Первый шаг на плитку', original:originalTile,
  options:Object.values(mixBank.recorded).filter(take => take.id in tileDescriptions).map(take => ({
    label:originalTile.file === take.file ? 'Шаг сцены' : 'Плитка · контакт ' + take.id.slice(-1),
    detail:tileDescriptions[take.id],
    cue:originalTile.file === take.file ? originalTile : {
      ...originalTile, ...clipAtContact(firstTile, {...take, bakedFades:true}, ivoryCarrierSettings.fps),
    },
  })),
};
const carrierRoom = compileSceneSound(carrierMaterialScene.settings, [
  {kind:'bed', id:'carrier-room', label:'Тихий фон помещения', recording:M.air, gain:.66, loop:true},
]);
export const carrierRoomAudio = {
  ...defineAudioProgram([...carrierAudio.cues, ...carrierRoom.cues], {
    label:'A · без фона', cues:carrierAudio.cues,
  }),
  missingSounds:carrierRoom.missingSounds,
};
export function DeliveryInfographicSound() { return <><ChartPicture/><AudioTrack cues={chartSoundCues}/></>; }
export function DeliveryInfographicDataSound() { return <><ChartRegionalPicture/><AudioTrack {...regionalChartAudio} premountFor={12}/></>; }
export function DeliveryInfographicEightSound() { return <><ChartEightPicture/><AudioTrack {...eightDistrictsChartAudio} premountFor={12}/></>; }
export function CarrierMaterialSound() { return <><CarrierPicture/><AudioTrack {...carrierAudio} premountFor={12}/></>; }
export function CarrierMaterialRoomSound() { return <><CarrierPicture/><AudioTrack {...carrierRoomAudio}/></>; }
export function AmberRobot25dSound() { return <><RobotPicture/><AudioTrack {...robotAudio}/></>; }
export function WorkshopDoorSound() { return <><DoorPicture/><AudioTrack cues={doorSoundCues}/></>; }
export function MorningDeliverySound() { return <><DeliveryPicture/><AudioTrack {...deliveryAudio}/></>; }
