import {createHash} from 'node:crypto';
import {lstat, readFile} from 'node:fs/promises';
import {readFileSync, readdirSync, lstatSync, existsSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import assert from 'node:assert/strict';

export const projectLicenses = {
  'CC0-1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC-BY-3.0':'https://creativecommons.org/licenses/by/3.0/',
  'CC-BY-4.0':'https://creativecommons.org/licenses/by/4.0/',
  'MIT':'LICENSE',
  'project-original':'ASSETS.md',
};
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const folder = id => 'audio/projects/'+id;
const manifestName = id => 'src/examples/'+id+'/audio.json';
const noticeName = id => 'public/'+folder(id)+'/CREDITS.txt';
const text = s => typeof s === 'string' && s.trim() && !/[\x00-\x1f|]/.test(s);

function validate(track, frames) {
  const {id, author, page, license, method, attack, cues, distribution} = track;
  assert(typeof id==='string' && slug.test(id) && id.length<=64, 'Invalid audio id');
  assert(text(author), 'Missing audio author');
  assert(text(page) && (/^https:\/\/[^/@\s]+(?:\/[^\s]*)?$/.test(page) ||
    /^[\w.-]+(?:\/[\w .-]+)*$/.test(page) && !page.split('/').includes('..')), 'Invalid audio source page');
  assert(Object.hasOwn(projectLicenses, license), 'Unrecognized audio license');
  assert(method==='recorded' || method==='synthesized', 'Missing audio method');
  assert(distribution==='public', 'Audio requires explicit distribution "public" before copying into public/');
  assert(Number.isFinite(attack) && attack>=0, 'Invalid audio attack');
  assert(Array.isArray(cues) && cues.length, 'Missing contact cues');
  const seen = new Set();
  for (const {frame,gain} of cues) {
    assert(Number.isSafeInteger(frame) && frame>=0 && frame<frames && !seen.has(frame) &&
      Number.isFinite(gain) && gain>=0 && gain<=1, 'Invalid or duplicate audio cue');
    seen.add(frame);
  }
}

// Read chunk boundaries rather than assuming a 44-byte header. This importer
// intentionally takes only uncompressed 16-bit mono or stereo PCM.
function inspectWav(bytes) {
  const tag = i => bytes.toString('latin1',i,i+4);
  const u32 = i => bytes.readUInt32LE(i);
  const u16 = i => bytes.readUInt16LE(i);
  assert(bytes.length >= 44 && tag(0)==='RIFF' && tag(8)==='WAVE' && u32(4)+8===bytes.length, 'Invalid WAV header');
  let rate, stride, size;
  for (let i=12; i<bytes.length;) {
    assert(i+8<=bytes.length, 'Truncated WAV header');
    const length=u32(i+4), start=i+8;
    assert(start+length+(length%2)<=bytes.length, 'Truncated WAV chunk');
    if (tag(i)==='fmt ') {
      assert(!rate && length>=16 && u16(start)===1 && u16(start+14)===16, 'Expected PCM16 WAV');
      stride=u16(start+2)*2;
      rate=u32(start+4);
      assert((stride===2 || stride===4) && rate>0 && u16(start+12)===stride && u32(start+8)===rate*stride, 'Invalid WAV format');
    }
    if (tag(i)==='data') {
      assert(size===undefined && length, 'Missing or duplicate WAV data');
      size=length;
    }
    i=start+length+(length%2);
  }
  assert(rate && size && !(size % stride), 'Invalid WAV sample count');
  return size/stride/rate;
}
function checkFile(id, track, bytes) {
  assert.equal(track.file,folder(id)+'/'+track.id+'.wav','Unexpected WAV destination');
  assert.equal(track.sha256,hash(bytes),'WAV bytes differ from the declaration');
  assert.equal(track.seconds,inspectWav(bytes),'WAV duration differs from the declaration');
  assert(track.attack < track.seconds,'Audio attack must be inside the WAV');
}
const notice = tracks => tracks.map(t => [
  t.file, 'Author — '+t.author, 'Source — '+t.page, 'Method — '+t.method,
  'License — '+t.license+' ('+projectLicenses[t.license]+')', 'Unmodified WAV · SHA-256 '+t.sha256,
].join('\n')).join('\n\n')+'\n';

export async function importProjectAudio(root, input, id, stem, frames, files) {
  const path=resolve(root,input);
  const spec=JSON.parse(await readFile(path,'utf8'));
  assert(spec.version===1 && Array.isArray(spec.tracks) && spec.tracks.length,'Expected version 1 with audio tracks');
  const tracks=[];
  for (const t of spec.tracks) {
    validate(t,frames);
    assert(!tracks.some(a=>a.id===t.id),'Duplicate audio id');
    assert(text(t.input) && /\.wav$/i.test(t.input), 'Expected WAV input');
    const source=resolve(dirname(path),t.input);
    assert((await lstat(source)).isFile(),'Expected a regular WAV file');
    const bytes=await readFile(source);
    // Deliberately omit the machine-local path and any undeclared metadata.
    const {author,page,license,method,distribution,attack}=t;
    const track={id:t.id,file:folder(id)+'/'+t.id+'.wav',author,page,license,method,distribution,
      seconds:inspectWav(bytes),attack,cues:t.cues.map(({frame,gain})=>({frame,gain})),sha256:hash(bytes)};
    checkFile(id,track,bytes);
    files.set('public/'+track.file,bytes);
    tracks.push(track);
  }
  files.set(noticeName(id),notice(tracks));
  files.set(manifestName(id),JSON.stringify({version:1,tracks},null,2)+'\n');
  files.set('src/examples/'+id+'/sound.tsx',`import {compileSceneSound} from '../../audio/scene-sound';
import {AudioTrack} from '../../audio/track';
import {createRemotionScene} from '../../remotion/create-scene';
import {${stem}Scene} from './scene';
import score from './audio.json';

const Picture = createRemotionScene(${stem}Scene);
const audioReview = compileSceneSound(${stem}Scene.settings, score.tracks.flatMap(recording =>
  recording.cues.map(({frame, gain}) => ({
    id: recording.id + '-' + frame, label: recording.id, kind: 'contact' as const,
    role: 'contact' as const, recording, frame, gain,
  }))
));
export const ${stem}Sound = {audioReview, Component: () => <><Picture/><AudioTrack {...audioReview}/></>};
`);
}

// Discovery is deterministic. Each public project file must be independently
// credited here and must match the byte-level stock inventory.
export function registerProjectAudio({put, source}) {
  for (const id of readdirSync('src/examples').sort()) {
    if (!slug.test(id) || !lstatSync('src/examples/'+id).isDirectory() || !existsSync(manifestName(id))) continue;
    const {version,tracks}=JSON.parse(readFileSync(manifestName(id),'utf8'));
    assert(version===1 && Array.isArray(tracks) && tracks.length,'Malformed '+manifestName(id));
    for (const track of tracks) {
      validate(track,Number.MAX_SAFE_INTEGER);
      assert.equal(track.file,folder(id)+'/'+track.id+'.wav','Invalid audio path');
      const path='public/'+track.file;
      assert(lstatSync(path).isFile(),'Expected a regular WAV file');
      checkFile(id,track,readFileSync(path));
      put(track.file,source(track.author,track.page,track.license,track.method),noticeName(id),track.sha256);
    }
    assert.equal(readFileSync(noticeName(id),'utf8'),notice(tracks),'Update credits after reviewing the source declaration');
  }
}
