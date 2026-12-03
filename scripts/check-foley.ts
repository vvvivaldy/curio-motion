import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {selectedCue} from '../src/audio/choice';
import {buildFoleyManifest, findFoleyRecordings, foleyCatalog, type FoleyAsset} from '../src/audio/foley';
import {compileSceneSound} from '../src/audio/scene-sound';
import {clipAtContact, type AudioCue} from '../src/audio/timeline';

const strict = (action: string, material: string) => findFoleyRecordings({action, material, strict: true});
assert.deepEqual(strict('tap', 'wood').map(entry => entry.id), ['bead']);
assert.equal(findFoleyRecordings({action: 'tap', material: 'wood'}).length, 3);
assert.deepEqual(strict('turn', 'paper'), []); // Describes a page, with no stated capture method.
assert.deepEqual(strict('tap', 'cloth'), []);
const cloth = strict('rustle', 'cloth');
assert.equal(cloth.length, 2);
const flights = strict('fly', 'wings');
assert.deepEqual(flights.map(item => item.id), ['bee', 'crepine']);

const explicit = cloth[0];
const layer = explicit.layers![0];
const legacy: FoleyAsset = {id: 'legacy', file: 'old.wav', seconds: 1, attack: 0, action: 'rustle', material: 'cloth'};
const mixedOrigins: FoleyAsset[] = ['CC-BY-4.0', 'CC0-1.0'].map((license, index) => ({
  ...explicit,
  layers: [layer, {...layer, source: {...layer.source, license, method: index ? 'synthesized' : 'recorded'}}],
}));
assert.deepEqual(findFoleyRecordings({action: 'rustle', material: 'cloth', strict: true}, [legacy, ...mixedOrigins]), []);
assert.deepEqual(findFoleyRecordings({action: 'rustle', material: 'cloth'}, [legacy]), [legacy]);
const event = {id: 'fabric', label: 'Ткань', role: 'contact', gain: .7, kind: 'contact', frame: 12} as const;
const scene = compileSceneSound({fps: 24, durationInFrames: 100}, [
  {...event, recording: cloth[0]}, {...event, id: 'chain', frame: 32, recording: strict('pull', 'lamp-chain')[0]},
]);
assert.deepEqual(scene.missingSounds?.map(item => [item.id, item.frame]), [['chain', 32]]);
const choices = {label: event.label, original: scene.cues[0],
  options: cloth.map(recording => ({label: recording.id, detail: recording.material, cue: clipAtContact(event, recording, 24)}))};
const saved = {version: 1 as const, composition: 'Study', event: event.id, file: cloth[1].file};
const selected = selectedCue(choices, JSON.parse(JSON.stringify(saved)), 'Study');
assert.throws(() => selectedCue(choices, {...saved, file: 'old.wav'}, 'Study'));
assert.throws(() => selectedCue(choices, saved, 'OtherStudy'));
const rows = buildFoleyManifest([selected], 24, 100).rows;
assert.equal(rows.length, 1);
assert.equal(rows[0].file, cloth[1].file);
assert.equal(rows[0].source?.author, 'pushkin');
assert.equal(rows[0].source?.timebase, 'official-preview');
assert.equal(rows[0].source?.license, 'CC0-1.0');
assert.equal(rows[0].source?.page, 'https://freesound.org/people/pushkin/sounds/100413/');

const composite: AudioCue = {id: 'cards', file: 'audio/sfx/chart-foley/cards.wav', from: 6, durationInFrames: 6, gain: 1};
const full = buildFoleyManifest([composite], 24, 30).rows;
assert.deepEqual(full.map(row => row.source?.author), ['MTJohnson', 'IENBA']);
assert.deepEqual(full.map(row => row.localSeconds), [[0, .218], [.012, .132]]);
const excerpt = buildFoleyManifest([composite], 24, 30, {range: [10, 10]}).rows;
assert.equal(excerpt.length, 1);
assert.deepEqual(excerpt[0].renderFrames, [10, 11]);
function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, String(actual) + ' differs from ' + expected);
}
near(excerpt[0].sourceSeconds![0], full[0].sourceSeconds![0] + 4 / 24);
assert.equal(buildFoleyManifest([composite], 24, 30, {range: [0, 5]}).rows.length, 0);
const trim = {...composite, file: flights[1].file, trimBefore: 12, trimAfter: 14, loop: true};
const repeated = buildFoleyManifest([trim], 24, 30, {range: [7, 9]}).rows;
assert.equal(repeated.length, 2);
const sourceStart = flights[1].layers![0].sourceStart;
near(repeated[0].sourceSeconds![0], sourceStart + 13 / 24);
near(repeated[1].sourceSeconds![0], sourceStart + .5);
near(repeated[1].sourceSeconds![1], sourceStart + 14 / 24);
const unknown = {...composite, file: 'unmapped.wav', trimBefore: 1};
const unknownRow = buildFoleyManifest([unknown], 24, 30).rows[0];
assert.equal(unknownRow.source, null);
assert.equal(unknownRow.sourceSeconds, null);
near(unknownRow.localSeconds![0], 1 / 24);
assert.equal(buildFoleyManifest([{...unknown, loop: true}], 24, 30).rows[0].localSeconds, null);
assert.throws(() => buildFoleyManifest([], 24, 30, {range: [0, 30]}));

for (const asset of foleyCatalog) {
  const sha256 = createHash('sha256').update(readFileSync(new URL('../public/' + asset.file, import.meta.url))).digest('hex');
  assert.equal(sha256, asset.sha256, asset.file);
  for (const {source} of asset.layers ?? []) {
    if (!source.file.startsWith('assets/')) continue;
    const input = readFileSync(new URL('../' + source.file, import.meta.url));
    assert.equal(createHash('sha256').update(input).digest('hex'), source.sha256, source.file);
  }
}
console.log('Foley: verified source bytes, strict selection, missing events, saved take, layered and partial render ranges.');
