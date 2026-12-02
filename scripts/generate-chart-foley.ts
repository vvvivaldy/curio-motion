// Shape the CC0 courier recordings into chart cues. See public/audio/sfx/chart-foley/CREDITS.md.
// From the repo root: node --import tsx scripts/generate-chart-foley.ts
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chartFoleyClips, chartFoleyFps, ratchetToothTimes} from '../src/examples/delivery-infographic/foley';

import {cardTakes} from '../src/examples/delivery-infographic/card-takes';

const sampleRate = 48_000;
const output = new URL('../public/audio/sfx/chart-foley/', import.meta.url);

function take(name: string, start: number, lowCut: number, highCut: number, folder = 'courier') {
  const file = new URL('../public/audio/sfx/' + folder + '/' + name + '.wav', import.meta.url);
  const bytes = execFileSync(process.env.FFMPEG_PATH ?? 'ffmpeg', [
    '-v', 'error', '-i', fileURLToPath(file), '-af',
    'highpass=f=' + lowCut + ',lowpass=f=' + highCut + ',lowpass=f=' + highCut,
    '-ss', String(start), '-ar', String(sampleRate), '-ac', '1', '-f', 'f32le', '-',
  ]);
  const samples = Float32Array.from({length:bytes.length / 4}, (_, i) => bytes.readFloatLE(i * 4));
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  if (!peak) throw new Error('Empty recording: ' + name);
  return samples.map(value => value / peak);
}

const wood = take('wood-desk-touch', .027, 170, 2600);
const table = take('wood-table-touch', .036, 145, 1900);
const paper = take('paper-soft-brush', .010, 220, 2200);
const envelope = take('envelope-desk-slide', .098, 195, 1600);
const fingertip = take('paper-finger-pass', .014, 230, 1600);

interface Layer {
  samples: Float32Array;
  length: number;
  attack: number;
  release: number;
  time?: number;
  rate?: number;
  level?: number;
  pan?: number;
}

function ratchet(teeth: number, speed: number): Layer[] {
  return ratchetToothTimes(teeth).map((time, index) => {
    const travel = index / (teeth - 1);
    // One light contact per tooth. The softer outer strokes lead into and out of the roll.
    return {samples:wood, time, length:.068, attack:.005, release:.024,
      rate:speed * (1 + .055 * Math.sin(index * 2.4)),
      level:(.75 + .25 * Math.sin(Math.PI * travel)) * (1 + .045 * Math.cos(index * 1.7)),
      pan:.06 * (2 * travel - 1)};
  });
}

const layers: Record<keyof typeof chartFoleyClips, Layer[]> = {
  title: [{samples:paper, length:.153, attack:.020, release:.072, pan:-.1}],
  axes: [{samples:fingertip, length:.108, attack:.013, release:.054}],
  'ratchet-four': ratchet(19, 1.14),
  'ratchet-eight': ratchet(18, 1.03),
  stop: [{samples:table, length:.139, attack:.010, release:.072}],
  cards: [
    {samples:envelope, length:.218, attack:.024, release:.089, pan:.12},
    {samples:fingertip, time:.012, length:.12, attack:.013, release:.051, level:.25, pan:-.1},
  ],
  leader: [{samples:wood, length:.099, attack:.012, release:.045, rate:.89, pan:.18}],
};

function mixLayer(stereo: Float64Array, layer: Layer) {
  const {samples, length, attack, release, time = 0, rate = 1, level = 1, pan = 0} = layer;
  const first = Math.round(time * sampleRate);
  const frames = Math.min(Math.round(length * sampleRate), Math.floor((samples.length - 1) / rate),
    stereo.length / 2 - first);
  const angle = (pan + 1) * Math.PI / 4;
  const left = Math.cos(angle) * level;
  const right = Math.sin(angle) * level;
  for (let frame = 0; frame < frames; frame++) {
    const position = frame * rate;
    const i = Math.floor(position);
    const value = samples[i] + (position - i) * (samples[i + 1] - samples[i]);
    const ramp = Math.min(1, frame / (attack * sampleRate), (frames - 1 - frame) / (release * sampleRate));
    const gain = .5 - .5 * Math.cos(Math.PI * ramp);
    stereo[(first + frame) * 2] += value * gain * left;
    stereo[(first + frame) * 2 + 1] += value * gain * right;
  }
}

function wav(stereo: Float64Array, peakDb: number) {
  const dataLength = stereo.length * 2;
  const file = Buffer.alloc(44 + dataLength);
  file.write('RIFF', 0);
  file.writeUInt32LE(36 + dataLength, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(2, 22);
  file.writeUInt32LE(sampleRate, 24);
  file.writeUInt32LE(sampleRate * 4, 28);
  file.writeUInt16LE(4, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(dataLength, 40);
  const peak = stereo.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  const gain = 32767 * 10 ** (peakDb / 20) / peak;
  stereo.forEach((sample, index) => file.writeInt16LE(Math.round(gain * sample), 44 + 2 * index));
  return file;
}

await mkdir(output, {recursive:true});
for (const id of Object.keys(layers) as (keyof typeof layers)[]) {
  const {length, peakDb} = chartFoleyClips[id];
  const stereo = new Float64Array(Math.round(length / chartFoleyFps * sampleRate) * 2);
  for (const layer of layers[id]) mixLayer(stereo, layer);
  await writeFile(new URL(id + '.wav', output), wav(stereo, peakDb));
}

// Match the strongest 20 ms of each excerpt to the original cue while keeping transient headroom.
function strongestWindow(bytes: Buffer) {
  const block = Math.round(.02 * sampleRate) * 2;
  let max = 0;
  let sum = 0;
  for (let i = 0; i < (bytes.length - 44) / 2; i++) {
    sum += bytes.readInt16LE(44 + 2 * i) ** 2;
    if (i >= block) sum -= bytes.readInt16LE(44 + 2 * (i - block)) ** 2;
    max = Math.max(max, sum);
  }
  return Math.sqrt(max / block);
}

const target = strongestWindow(await readFile(new URL('cards.wav', output)));
await mkdir(new URL('choices/', output), {recursive:true});
for (const option of cardTakes) {
  const [folder, name] = option.source.split('/');
  const samples = take(name, option.start, 150, 4400, folder);
  const stereo = new Float64Array(Math.round(sampleRate * option.seconds) * 2);
  mixLayer(stereo, {samples, length:option.seconds, attack:.004, release:.024});
  const referencePeakDb = -18;
  const measured = strongestWindow(wav(stereo, referencePeakDb));
  const peakDb = Math.min(-8, referencePeakDb + 20 * Math.log10(target / measured));
  await writeFile(new URL('choices/' + option.id + '.wav', output), wav(stereo, peakDb));
}
