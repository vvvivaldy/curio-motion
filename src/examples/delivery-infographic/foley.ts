import {defineAudioProgram, type AudioCue, type CueChoices} from '../../audio/timeline';
import {cardTakes} from './card-takes';
import {tween} from '../../core/time';
import {infographicTiming} from './motion';
import {barChartSettings} from './settings';

export const chartFoleyFps = barChartSettings.fps;

function firstFrame(window: readonly [number, number], progress: number) {
  for (let frame = Math.floor(window[0] * chartFoleyFps); ; frame++) {
    if (tween(frame / chartFoleyFps, ...window) >= progress) return frame;
  }
}

export const ratchetStartFrame = firstFrame(infographicTiming.growth, .0067);
export const ratchetStopFrame = firstFrame(infographicTiming.growth, 1);

/** Equal travel per tooth makes the gear accelerate and brake with the eased bars. */
export function ratchetToothTimes(teeth: number) {
  const growth = infographicTiming.growth;
  const start = ratchetStartFrame / chartFoleyFps;
  const travel = tween(start, ...growth);
  return [0, ...Array.from({length:teeth - 1}, (_, index) => {
    const target = travel + (.994 - travel) * (index + 1) / (teeth - 1);
    let low = start;
    let high: number = growth[1];
    while (high - low > .0001) {
      const middle = (low + high) / 2;
      if (tween(middle, ...growth) < target) low = middle;
      else high = middle;
    }
    return high - start;
  })];
}

export const chartFoleyClips = {
  title: {frame:firstFrame(infographicTiming.title, .22), length:4, peakDb:-22, label:'Заголовок и единица'},
  axes: {frame:firstFrame(infographicTiming.axes, .22), length:4, peakDb:-24, label:'Сетка, деления и номера'},
  'ratchet-four': {frame:ratchetStartFrame, length:ratchetStopFrame - ratchetStartFrame,
    peakDb:-16, label:'Движение столбцов · трещотка'},
  'ratchet-eight': {frame:ratchetStartFrame, length:ratchetStopFrame - ratchetStartFrame,
    peakDb:-16, label:'Движение столбцов · трещотка'},
  stop: {frame:ratchetStopFrame, length:4, peakDb:-18, label:'Столбцы фиксируются'},
  cards: {frame:firstFrame(infographicTiming.total, .22), length:6, peakDb:-18, label:'Карточки, точные значения и источник'},
  leader: {frame:firstFrame(infographicTiming.accent, .22), length:4, peakDb:-22, label:'Контур лидера'},
} as const;

type ClipId = keyof typeof chartFoleyClips;

function makeChartFoley(ids: readonly ClipId[]) {
  return defineAudioProgram(ids.map((id): AudioCue => {
    const {frame, length, label} = chartFoleyClips[id];
    return {id, label, file:'audio/sfx/chart-foley/' + id + '.wav', from:frame,
      durationInFrames:length, gain:1, fadeOut:0,
      role:id.startsWith('ratchet-') ? 'motion' : 'contact'};
  }));
}

export const regionalChartAudio = makeChartFoley(['title', 'axes', 'ratchet-four', 'stop', 'cards', 'leader']);
const cards = regionalChartAudio.cues.find(cue => cue.id === 'cards')!;
export const regionalCardChoices: CueChoices = {
  label: 'Появление карточек',
  original: cards,
  options: [
    {label:'Мягкий конверт', detail:'Скольжение и тихий шорох пальцев', cue:cards},
    ...cardTakes.map(take => ({
      label:take.label, detail:take.detail,
      cue:{...cards, file:'audio/sfx/chart-foley/choices/' + take.id + '.wav',
        durationInFrames:Math.ceil(take.seconds * chartFoleyFps)},
    })),
  ],
};
export const eightDistrictsChartAudio = makeChartFoley(['title', 'axes', 'ratchet-eight', 'stop', 'cards']);
