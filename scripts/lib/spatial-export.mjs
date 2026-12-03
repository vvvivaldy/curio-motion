import {readFile, mkdir, writeFile, realpath} from 'node:fs/promises';
import {join, relative, isAbsolute, sep} from 'node:path';
import {tsImport} from 'tsx/esm/api';
import {createHash} from 'node:crypto';

async function assetPath(root, file) {
  const resolved = await realpath(join(root,file));
  const local = relative(root,resolved);
  if (!local || local === '..' || local.startsWith('..'+sep) || isAbsolute(local))
    throw Error('Expected a local recording: '+file);
  return resolved;
}

export async function verifyFoleyFiles(manifest, bundleDir) {
  const root = await realpath(join(bundleDir,'public'));
  const files = new Map(manifest.rows.filter(row => row.sha256).map(row => [row.file,row.sha256]));
  for (const [file,expected] of files) {
    const bytes = await readFile(await assetPath(root,file));
    if (createHash('sha256').update(bytes).digest('hex') !== expected)
      throw Error('Foley recording differs from its source catalog: '+file);
  }
}

// Each bundle has a private temporary directory. Concurrent exports never share generated stems.
export async function prepareSpatialFiles(cues, bundleDir) {
  const bound = Object.create(null);
  const plans = cues.filter(cue => cue.plan);
  if (!plans.length) return bound;
  const {renderSpatialWave} = await tsImport('../../src/audio/spatial.ts',import.meta.url);
  const root = await realpath(join(bundleDir,'public'));
  const dest = join(root,'__curio-spatial');
  await mkdir(dest);
  for (const [index, cue] of plans.entries()) {
    const path = await assetPath(root,cue.plan.file);
    const name = index+'.wav';
    await writeFile(join(dest,name),renderSpatialWave(await readFile(path),cue.plan));
    bound[cue.id] = '__curio-spatial/'+name;
  }
  return bound;
}
