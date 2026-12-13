import stock from '../../assets/sfx/foley/stock.json';
import courier from '../../assets/sfx/courier/catalog-entries.json';
import flight from '../../assets/sfx/foley/flight.json';
import type {AudioCue, Recording} from './timeline';

export interface FoleySource {
  readonly author: string;
  readonly page: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly method: 'recorded' | 'synthesized' | 'unknown';
  readonly evidence?: string;
  readonly notice?:string;
  readonly file: string;
  readonly sha256: string;
  readonly timebase: 'official-preview' | 'master' | 'local-file';
}

export interface FoleyLayer {
  readonly source: FoleySource;
  readonly at: number; // start in the delivered file, seconds
  readonly seconds: number; // layer length in the delivered file
  readonly sourceStart: number;
  readonly rate?: number;
}

export interface FoleyAsset extends Recording {
  readonly action: string;
  readonly material: string;
  readonly sha256?: string;
  readonly layers?: readonly FoleyLayer[];
}

// Physical actions named on a card and affirmative evidence of recording are distinct.
const courierTags: Record<string, readonly [string, string, string?]> = {
  'wood-sneakers': ['step', 'wood', 'ZOOM H2'],
  'wood-vans': ['step', 'wood', 'Foley recording of walking footsteps'],
  'wood-leather-shoes': ['step', 'wood'],
  'wood-desk-tap': ['tap', 'wood'],
  'wood-table-tap': ['tap', 'wood'],
  'envelope-slide': ['slide', 'paper'],
  'paper-pickup': ['pickup', 'paper'],
  'page-turn': ['turn', 'paper'],
  'paper-brush': ['brush', 'paper'],
  'paper-handling': ['brush', 'paper', 'Foley recording created for an animated short'],
  'leather-rustle': ['rustle', 'leather'],
  'cotton-rustle': ['rustle', 'cloth', 'Audio-Technica boom mic on Tascam DR60dM2'],
  'cloth-movement': ['rustle', 'cloth', 'AKG 460 with CK-1 capsule'],
};

const courierAssets: FoleyAsset[] = courier.entries.map(entry => {
  const [action, material, evidence] = courierTags[entry.sourceId] ?? [entry.role, entry.material];
  const source: FoleySource = {
    author: entry.authors.join(', '), page: entry.sourcePage, license: entry.license, licenseUrl: entry.licenseUrl,
    method: evidence ? 'recorded' : 'unknown', evidence,
    file: entry.derivation.sourceFile, sha256: entry.derivation.sourceSha256, timebase: 'official-preview',
  };
  return {
    id: entry.id, file: entry.file, seconds: entry.durationSeconds, attack: entry.technicalActivityAnchorSeconds,
    bakedFades: true, action, material, sha256: entry.sha256,
    layers: [{source, at: 0, seconds: entry.durationSeconds, sourceStart: entry.derivation.sourceCutSamples48k[0] / 48_000}],
  };
});

const pallet: FoleyAsset = {
  id: 'pallet', file: 'audio/sfx/yard-crane/pallet.wav', seconds: .2, attack: .041, bakedFades: true,
  sha256: 'efb660931f34939422803594c04a576d022ca5a01179130c0f5373b1ff862835', action: 'impact', material: 'wood',
  layers: [{at: 0, seconds: .2, sourceStart: 6.312, source: {
    author: '1urker', page: 'https://freesound.org/people/1urker/sounds/456977/',
    license: 'CC0-1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    method: 'recorded', evidence: 'raw recordings of a wooden crate falling and hitting asphalt',
    file: 'assets/sfx/yard-crane/crate.mp3', sha256: '16778c61c15f338b03bf818d1674878c62dc39689841488e868d3409e1fa3451',
    timebase: 'official-preview',
  }}],
};

// Timings of the two rate-1 inputs in scripts/generate-chart-foley.ts.
function chartLayer(id: string, at: number, start: number, seconds: number): FoleyLayer {
  const asset = courierAssets.find(entry => entry.id === id);
  const layer = asset?.layers?.[0];
  if (!layer) throw new Error('Missing chart source: ' + id);
  return {...layer, at, seconds, sourceStart: layer.sourceStart + start};
}

const cards: FoleyAsset = {
  id: 'cards', file: 'audio/sfx/chart-foley/cards.wav', seconds: .25, attack: 0, bakedFades: true,
  action: 'slide', material: 'paper', sha256: 'ded66f446fc1fa2afb61615595bb33ac351cf73280170244c4142602e12c017f',
  layers: [chartLayer('envelope-desk-slide', 0, .098, .218), chartLayer('paper-finger-pass', .012, .014, .12)],
};

const lanternAssets: FoleyAsset[] = flight.map(entry => ({
  id: entry.id, file: 'audio/sfx/lantern-flight/' + entry.id + '.wav', seconds: entry.seconds, attack: entry.attack,
  action: entry.action, material: entry.material, sha256: entry.sha256,
  layers: [{at: 0, seconds: entry.seconds, sourceStart: entry.start, source: {
    author: entry.author, page: entry.page, license: 'CC0-1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    method: 'recorded', evidence: entry.evidence, timebase: 'official-preview',
    file: entry.preview, sha256: entry.sourceSha256,
  }}],
}));

export const foleyCatalog: readonly FoleyAsset[] = [...courierAssets, pallet, cards, ...lanternAssets];

// The stock ledger covers the remaining distributed mixes. A prepared WAV
// may have several credits without an edit decision list for each layer.
// Keep their timebase local. Never infer upstream sample offsets or promote
// a file to strict search just because there is a rights notice.
const preparedFiles=new Map(stock.files.map(file=>[file.file,file]));
function preparedAsset(file:string):FoleyAsset|undefined{
  const a=preparedFiles.get(file);
  if(!a)return;
  return {file,id:file,attack:0,sha256:a.sha256,seconds:a.seconds,action:'',material:'',
    layers:a.sources.map(index=>{
      const source=stock.sources[index];
      const method=source.method==='recorded'||source.method==='synthesized'?source.method:'unknown';
      return {at:0,seconds:a.seconds,sourceStart:0,source:{...source,method,file,sha256:a.sha256,
        notice:a.notice,timebase:'local-file'}};
    })};
}

export function findFoleyRecordings(query: {action: string; material: string; strict?: boolean},
  catalog: readonly FoleyAsset[] = foleyCatalog): readonly FoleyAsset[] {
  return catalog.filter(asset => asset.action === query.action && asset.material === query.material &&
    (!query.strict || Boolean(asset.layers?.length && asset.layers.every(({source}) =>
      source.method === 'recorded' && source.license === 'CC0-1.0' && source.evidence?.trim() &&
      source.author.trim() && source.page.trim() && source.licenseUrl.trim()))));
}

type Range = readonly [number, number];

interface ManifestRow {
  cue: string;
  label: string;
  file: string;
  sha256: string | null;
  layer: number | null;
  renderFrames: Range; // composition coordinates, exclusive end
  localSeconds: Range | null;
  source: FoleySource | null;
  sourceSeconds: Range | null;
  playbackRate: number;
  loop: boolean;
}

// Both the scene and the optional official render interval constrain the portions used.
export function buildFoleyManifest(cues: readonly AudioCue[], fps: number, durationInFrames: number,
  options: {range?: Range; catalog?: readonly FoleyAsset[]} = {}) {
  const [first, last] = options.range ?? [0, durationInFrames - 1];
  if (!(Number.isFinite(fps) && fps > 0 && Number.isSafeInteger(durationInFrames) &&
    Number.isSafeInteger(first) && Number.isSafeInteger(last) && first >= 0 && first <= last && last < durationInFrames)) {
    throw new RangeError('Invalid foley manifest render interval');
  }
  const catalog = options.catalog ?? foleyCatalog;
  const rows: ManifestRow[] = [];
  for (const cue of cues) {
    const start = Math.max(first, cue.from);
    const end = Math.min(last + 1, cue.from + cue.durationInFrames);
    if (end <= start || cue.gain === 0 || cue.perspectiveGain === 0) continue;
    const asset = catalog.find(entry => entry.file === cue.file) ?? (options.catalog ? undefined : preparedAsset(cue.file));
    const trim = (cue.trimBefore ?? 0) / fps;
    const trimEnd = cue.trimAfter === undefined ? Infinity : cue.trimAfter / fps;
    const mediaEnd = Math.min(asset?.seconds ?? Infinity, trimEnd);
    const period = trimEnd === Infinity ? mediaEnd - trim : trimEnd - trim;
    if (mediaEnd <= trim) continue;
    const base = {cue: cue.id, label: cue.label ?? cue.id, file: cue.file, sha256: asset?.sha256 ?? null,
      loop: cue.loop ?? false};
    if (cue.loop && !Number.isFinite(period)) {
      rows.push({...base, layer: null, renderFrames: [start, end], localSeconds: null,
        source: null, sourceSeconds: null, playbackRate: 1});
      continue;
    }
    const offset = (start - cue.from) / fps;
    const stop = (end - cue.from) / fps;
    const firstCycle = cue.loop ? Math.floor(offset / period) : 0;
    const lastCycle = cue.loop ? Math.ceil(stop / period) - 1 : 0;
    for (let cycle = firstCycle; cycle <= lastCycle; cycle++) {
      const cycleStart = cycle === 0 ? 0 : cycle * period;
      const a = trim + Math.max(0, offset - cycleStart);
      const b = Math.min(mediaEnd, trim + stop - cycleStart);
      if (b <= a) continue;
      const layers = asset?.layers?.length ? asset.layers : [null];
      for (const [index, layer] of layers.entries()) {
        const lo = layer ? Math.max(a, layer.at) : a;
        const hi = layer ? Math.min(b, layer.at + layer.seconds) : b;
        if (hi - lo < 1e-10) continue;
        const rate = layer?.rate ?? 1;
        const origin = cue.from + (cycleStart - trim) * fps;
        rows.push({...base, layer: layer ? index : null, localSeconds: [lo, hi],
          renderFrames: [origin + lo * fps, origin + hi * fps], playbackRate: rate,
          source: layer?.source ?? null, sourceSeconds: layer ? [
            layer.sourceStart + (lo - layer.at) * rate, layer.sourceStart + (hi - layer.at) * rate,
          ] : null});
      }
    }
  }
  return {version: 1 as const, fps, rangeInclusive: [first, last], rows};
}
