import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, writeFile, rm, symlink, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execute = promisify(execFile);
const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
import {createHash} from 'node:crypto';
import {createExample} from './create-example.mjs';
import {validatePlan} from './lib/authoring.mjs';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const options = {id: 'test-owl', composition: 'TestOwl', title: 'Test owl', reference: 'reference/whole.svg', actionFile: 'reference/ACTION.txt', provenance: 'Owner-supplied whole study'};
async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), 'curio-starter-'));
  try {
    await mkdir(join(root, 'src/examples'), {recursive: true});
    await mkdir(join(root, 'reference'));
    await writeFile(join(root, 'src/examples/scenes.ts'), "export const scenes = {'old-scene': entry('OldScene', scene)};");
    await writeFile(join(root, 'reference/whole.svg'), '<svg>whole input</svg>');
    await writeFile(join(root, 'reference/ACTION.txt'), Buffer.from('ACTION\r\nСядь и замри.\r\n'));
    await run(root);
  } finally { await rm(root, {recursive: true, force: true}); }
}
test('starter preserves ACTION bytes, pins input, and supplies a compatible typed scene and review plan', () => fixture(async root => {
  const result = await createExample({...options, width: 960, fps: 29.97, frames: 90}, root);
  const action = await readFile(join(root, options.actionFile));
  assert.deepEqual(await readFile(join(root, 'authoring/test-owl.action.txt')), action);
  const input = JSON.parse(await readFile(join(root, 'authoring/test-owl.inputs.json'), 'utf8'));
  assert.equal(input.reference.runtimeUsage, false);
  assert.equal(input.reference.distribution, 'local-only');
  assert.equal(input.reference.sha256, digest(await readFile(join(root, options.reference))));
  assert.equal(input.reference.provenance, options.provenance);
  assert.equal(input.action.sha256, digest(action));
  const plan = validatePlan(JSON.parse(await readFile(join(root, result.plan), 'utf8')));
  assert.equal(plan.settings.fps, 29.97);
  assert.equal(plan.stages.final.samples.at(-1).frame, 89);
  assert.match(await readFile(join(root, 'src/examples/test-owl/scene.ts'), 'utf8'), /SceneDefinition<Pose, Drawing>/);
  assert.match(await readFile(join(root, result.registration), 'utf8'), /entry\('TestOwl', testOwlScene\)/);
  await assert.rejects(createExample(options, root), /existing|overwrite/);
  assert.deepEqual(await readFile(join(root, 'authoring/test-owl.action.txt')), action);
}));
test('invalid settings, identity, duplicate registry and outside inputs fail before output creation', () => fixture(async root => {
  for (const extra of [{id: '../escape'}, {composition: 'bad-id'}, {width: 0}, {fps: Infinity}, {composition: 'OldScene'}, {provenance: ''}]) {
    await assert.rejects(createExample({...options, ...extra}, root));
    assert.deepEqual(await readdir(join(root, 'src/examples')), ['scenes.ts']);
  }
}));
test('existing authoring files survive conflicts and output symlinks cannot escape; external whole inputs are copied', () => fixture(async root => {
  const outside = await mkdtemp(join(tmpdir(), 'curio-outside-'));
  try {
    await symlink(outside, join(root, 'authoring'));
    await assert.rejects(createExample(options, root), /Symlink escapes/);
    assert.deepEqual(await readdir(outside), []);
    await rm(join(root, 'authoring'));
    await mkdir(join(root, 'authoring'));
    await writeFile(join(root, 'authoring/test-owl.json'), 'existing owner plan');
    await assert.rejects(createExample(options, root), /overwrite/);
    assert.equal(await readFile(join(root, 'authoring/test-owl.json'), 'utf8'), 'existing owner plan');
    assert.deepEqual(await readdir(join(root, 'src/examples')), ['scenes.ts']);
    await writeFile(join(outside, 'whole.svg'), '<svg/>');
    await symlink(join(outside, 'whole.svg'), join(root, 'reference/link.svg'));
    await rm(join(root, 'authoring/test-owl.json'));
    const result = await createExample({...options, reference: 'reference/link.svg'}, root);
    assert.equal(await readFile(join(root, 'reference/test-owl/whole.svg'), 'utf8'), '<svg/>');
    assert.equal(await readFile(join(root, 'reference/test-owl/.gitignore'), 'utf8'), '/whole.*\n');
    assert.equal(result.id, 'test-owl');
  } finally { await rm(outside, {recursive: true, force: true}); }
}));

test('generated scene typechecks against the real stage API and imports with Pixi objects', () => fixture(async root => {
  await createExample(options, root);
  await mkdir(join(root, 'src/core'));
  for (const name of ['stage.ts', 'time.ts']) await writeFile(join(root, 'src/core', name), await readFile(join(projectRoot, 'src/core', name)));
  await symlink(join(projectRoot, 'node_modules'), join(root, 'node_modules'));
  await writeFile(join(root, 'tsconfig.json'), JSON.stringify({compilerOptions: {target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true}, include: ['src/examples/test-owl', 'src/core']}));
  await execute(process.execPath, [join(projectRoot, 'node_modules/typescript/bin/tsc'), '--project', join(root, 'tsconfig.json')]);
  const probe = join(root, 'probe.ts');
  await writeFile(probe, `import assert from 'node:assert/strict';
import {Container, Graphics} from 'pixi.js';
import {testOwlScene} from './src/examples/test-owl/scene';
const root = new Container();
const drawing = testOwlScene.createDrawing(root);
assert.equal(root.children.length, 1);
assert(drawing.contours instanceof Graphics);
assert.deepEqual(testOwlScene.pose(2), {time:2});
testOwlScene.draw(drawing, testOwlScene.pose(0), {frame:0,time:0});
root.destroy({children:true});
`);
  await execute(process.execPath, ['--import', join(projectRoot, 'node_modules/tsx/dist/loader.mjs'), probe]);
}));

async function project(root, change = {}) {
  const scenes = join(root, 'src/examples/scenes.ts'), metadata = join(root, 'src/examples/metadata.ts');
  await writeFile(metadata, "export const examples = {\n 'other': {title: 'Owl'},\n} as const;\n");
  await mkdir(join(root, 'sound inputs'));
  const input = 'soft hit.wav', audio = 'sound inputs/audio.json';
  const wave = Buffer.alloc(44 + 1600);
  wave.write('RIFF'); wave.writeUInt32LE(wave.length-8,4); wave.write('WAVEfmt ',8);
  wave.writeUInt32LE(16,16); wave.writeUInt16LE(1,20); wave.writeUInt16LE(1,22);
  wave.writeUInt32LE(8000,24); wave.writeUInt32LE(16000,28); wave.writeUInt16LE(2,32); wave.writeUInt16LE(16,34);
  wave.write('data',36); wave.writeUInt32LE(1600,40); wave.writeInt16LE(1800,44+320);
  await writeFile(join(root, 'sound inputs', input), wave);
  const track = {id:'hit',input,author:'Test author',page:'docs/credits.md',license:'MIT',method:'synthesized',
    distribution:'public',attack:0.02,cues:[{frame:5,gain:0.75},{frame:22,gain:0.4}],...change};
  await writeFile(join(root, audio), JSON.stringify({version:1,tracks:[track]}));
  return {scenes, metadata, wave, spec:{...options,register:true,audio,title:'An "owl" & a \\ symbol'}};
}
test('reviewable registration, spaces, public WAV with two contacts, original local-only reference and re-run', () => fixture(async root => {
  const {spec, scenes, metadata, wave} = await project(root);
  const first = await createExample({...spec, dryRun:true},root);
  assert.match(first.diff, /^--- a\/src\/examples\/scenes\.ts/m);
  assert.match(first.diff, /^\+\+\+ b\/src\/examples\/metadata\.ts/m);
  assert.match(first.diff, /testOwlSound/);
  assert.match(first.diff, /reference: null/);
  await assert.rejects(readFile(join(root, first.plan)), {code:'ENOENT'});
  const patch = join(root,'registration.diff');
  await writeFile(patch,first.diff);
  await execute('git',['apply','--check',patch],{cwd:root});
  const actual = await createExample(spec,root);
  assert.equal(actual.diff,first.diff);
  await execute('git',['apply','--reverse','--check',patch],{cwd:root});
  assert.match(await readFile(scenes,'utf8'), /TestOwl/);
  assert.ok((await readFile(metadata,'utf8')).includes(JSON.stringify(spec.title)));
  const manifest = await readFile(join(root,'src/examples/test-owl/audio.json'),'utf8');
  const {tracks:[track]} = JSON.parse(manifest);
  assert.equal(track.seconds,0.1);
  assert.equal(track.sha256,digest(wave));
  assert.deepEqual(track.cues.map(c=>c.frame),[5,22]);
  assert.doesNotMatch(manifest,/soft hit|sound inputs/);
  assert.deepEqual(await readFile(join(root,'public',track.file)),wave);
  const {localOnlyInputs,distributionFilter} = await import('./lib/distribution.mjs');
  const filter = distributionFilter(await localOnlyInputs(root),root);
  assert.equal(filter(join(root,'reference/test-owl/whole.svg')),false);
  assert.equal(filter(join(root,'public',track.file)),true);
  const after = await readFile(scenes);
  await assert.rejects(createExample(spec,root),/registered|existing/);
  assert.deepEqual(await readFile(scenes),after);
}));
test('registration rejects composition, metadata and import collisions and unknown registry shapes without writes', () => fixture(async root => {
  const {spec,scenes,metadata} = await project(root);
  const original = await readFile(scenes,'utf8');
  for(const [file,contents] of [
    [metadata,'export const examples = {"test-owl": {}};'],
    [metadata,'export const examples = {...old};'],
    [scenes,original.replace('OldScene','TestOwl')],
    [scenes,"import {testOwlScene} from './another';\n"+original],
    [scenes,'export const scenes = getScenes();'],
    [scenes,'export const scenes = {'],
  ]) {
    const before = await readFile(file);
    await writeFile(file,contents);
    await assert.rejects(createExample(spec,root),/registered|collision|registry|parse/i);
    assert.equal(await readFile(file,'utf8'),contents);
    await assert.rejects(readFile(join(root,'authoring/test-owl.json')),{code:'ENOENT'});
    await writeFile(file,before);
  }
}));
test('missing WAV, malformed data, missing redistribution intent, invalid rights, timing and duplicate cues abort cleanly', async () => {
  for (const [change,error] of [
    [{input:'not here.wav'},/ENOENT/], [{input:'audio.json'},/WAV/],
    [{distribution:undefined},/distribution/], [{distribution:'local-only'},/distribution/],
    [{page:'/Users/example/secret'},/page/], [{author:''},/author/], [{license:'unknown'},/license/],
    [{id:'../bad'},/id/], [{attack:0.1},/attack/], [{cues:[{frame:288,gain:1}]},/cue/],
    [{cues:[{frame:0,gain:1.1}]},/cue/], [{cues:[{frame:2,gain:1},{frame:2,gain:1}]},/cue/],
  ]) await fixture(async root => {
    const {spec,scenes}=await project(root,change);
    const before=await readFile(scenes);
    await assert.rejects(createExample(spec,root),error);
    assert.deepEqual(await readFile(scenes),before);
    assert.deepEqual(await readdir(join(root,'src/examples')),['metadata.ts','scenes.ts']);
    assert.deepEqual(await readdir(join(root,'reference')),['ACTION.txt','whole.svg']);
  });
});
test('denied registration preserves both registries and creates no partial starter',() => fixture(async root => {
  const {chmod}=await import('node:fs/promises');
  const {spec,metadata,scenes}=await project(root);
  const before=await Promise.all([readFile(scenes),readFile(metadata)]);
  await chmod(metadata,0o444);
  try {
    await assert.rejects(createExample(spec,root),/EACCES|read.only|permission/i);
    assert.deepEqual(await Promise.all([readFile(scenes),readFile(metadata)]),before);
    assert.deepEqual(await readdir(join(root,'src/examples')),['metadata.ts','scenes.ts']);
    assert.deepEqual(await readdir(join(root,'reference')),['ACTION.txt','whole.svg']);
  } finally { await chmod(metadata,0o644); }
}));
test('a late filesystem failure rolls back only files created by this call',()=>fixture(async root=>{
  const {spec,metadata,scenes}=await project(root);
  const before=await Promise.all([readFile(scenes),readFile(metadata)]);
  await writeFile(join(root,'public'),'owner file');
  await assert.rejects(createExample(spec,root),/ENOTDIR|EEXIST|directory/);
  assert.deepEqual(await Promise.all([readFile(scenes),readFile(metadata)]),before);
  assert.equal(await readFile(join(root,'public'),'utf8'),'owner file');
  assert.deepEqual(await readdir(join(root,'src/examples')),['metadata.ts','scenes.ts']);
  assert.deepEqual(await readdir(join(root,'reference')),['ACTION.txt','whole.svg']);
}));


test('real registries accept another starter and reserve generated carrier variant keys and composition IDs', () => fixture(async root=>{
  await mkdir(join(root,'src/examples/ivory-carrier'));
  for (const name of ['scenes.ts','metadata.ts','ivory-carrier/variants.ts']) {
    const path = 'src/examples/'+name;
    await writeFile(join(root,path),await readFile(join(projectRoot,path)));
  }
  const args = {...options,register:true,dryRun:true};
  await assert.rejects(createExample({...args,id:'carrier-high-table'},root),/registered/);
  await assert.rejects(createExample({...args,composition:'CarrierSmallBox'},root),/registered/);
  assert.match((await createExample(args,root)).diff,/testOwlScene/);
  await assert.rejects(readFile(join(root,'authoring/test-owl.json')),{code:'ENOENT'});
}));
test('late denial while writing the plan removes partial scene, reference and generated directories', async t => {
  if (process.getuid?.()===0 || process.platform==='win32') return t.skip('Needs unprivileged POSIX permissions');
  await fixture(async root=>{
    const {chmod}=await import('node:fs/promises');
    const {spec,scenes,metadata}=await project(root);
    const before=await Promise.all([readFile(scenes),readFile(metadata)]);
    const dir=join(root,'authoring');
    await mkdir(dir);await chmod(dir,0o555);
    try {
      await assert.rejects(createExample(spec,root),{code:'EACCES'});
      assert.deepEqual(await Promise.all([readFile(scenes),readFile(metadata)]),before);
      assert.deepEqual(await readdir(dir),[]);
      assert.deepEqual(await readdir(join(root,'src/examples')),['metadata.ts','scenes.ts']);
      assert.deepEqual(await readdir(join(root,'reference')),['ACTION.txt','whole.svg']);
    } finally {await chmod(dir,0o755);}
  });
});

test('audio pin and public notice remain mandatory even when regenerating the stock inventory',()=>fixture(async root=>{
  const {spec}=await project(root);
  await createExample(spec,root);
  const tool=new URL('./lib/project-audio.mjs',import.meta.url).href;
  const probe=()=>execute(process.execPath,['--input-type=module','-e',
    "import {registerProjectAudio} from "+JSON.stringify(tool)+"; registerProjectAudio({source:(...args)=>args,put:(...args)=>console.log(JSON.stringify(args))});"],{cwd:root});
  const row=JSON.parse((await probe()).stdout);
  assert.equal(row[0],'audio/projects/test-owl/hit.wav');
  assert.deepEqual(row[1],['Test author','docs/credits.md','MIT','synthesized']);
  const target=join(root,'public',row[0]);
  const wav=await readFile(target);
  const changed=Buffer.from(wav);
  changed[51]^=1;
  await writeFile(target,changed);
  await assert.rejects(probe(),/WAV bytes differ/);
  await writeFile(target,wav);
  await writeFile(join(root,row[2]),'Missing credit');
  await assert.rejects(probe(),/Update credits/);
}));
test('CLI preview with spaces emits an applicable patch on stdout and leaves both registries untouched',()=>fixture(async root=>{
  const {spec,scenes}=await project(root);
  const cmd=[join(projectRoot,'scripts/create-example.mjs'),'--title',spec.title,'--id',spec.id,'--composition',spec.composition,
    '--reference',spec.reference,'--provenance',spec.provenance,'--action-file',spec.actionFile,'--audio',spec.audio,'--dry-run','--register'];
  const {stdout,stderr}=await execute(process.execPath,cmd,{cwd:root});
  assert.match(stderr,/Preview only/);
  assert.ok(stdout.startsWith('--- a/'));
  assert.doesNotMatch(await readFile(scenes,'utf8'),/TestOwl/);
  await assert.rejects(execute(process.execPath,[...cmd,'--register'],{cwd:root}),/repeated/);
  await assert.rejects(execute(process.execPath,[...cmd,'--toString'],{cwd:root}),/Invalid/);
}));
