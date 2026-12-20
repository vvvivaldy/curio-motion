import {release} from 'node:os';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

export function rendererInput(name=process.env.RENDER_BACKEND) {
  if (name===undefined) return {};
  if (name!=='webgl' && name!=='canvas') throw Error('RENDER_BACKEND must be webgl or canvas');
  return {renderer:name};
}

export function environment(executable) {
  const dependencies=JSON.parse(readFileSync('package.json','utf8')).dependencies;
  return {platform:process.platform,arch:process.arch,osRelease:release(),node:process.version,
    browserVersion:execFileSync(executable,['--version'],{encoding:'utf8',timeout:10000}).trim(),
    remotion:dependencies.remotion,pixi:dependencies['pixi.js']};
}

export const unsupported = text => /CanvasRenderer:.*(?:not supported|unsupported)|FillStyle not recognised/i.test(text);

/** Report what the initialized stage observed, never infer this from the CLI. */
export function observeRenderer(requested, errors) {
  const prefix='CURIO_RENDERER ';
  let observed;
  function onBrowserLog({text,type}) {
    if (type==='error' || unsupported(text)) errors.push(text);
    if (type!=='log' || !text.startsWith(prefix)) return;
    try {
      const info=JSON.parse(text.slice(prefix.length));
      if (!['webgl','canvas'].includes(info.actual) || info.requested!==info.actual ||
        requested && info.actual!==requested || !info.context || !info.browser || !info.pixi) {
        throw Error('Invalid renderer observation');
      }
      if (observed && JSON.stringify(info)!==JSON.stringify(observed)) throw Error('Renderer changed during export');
      observed=info;
    } catch (error) { errors.push(String(error)); }
  }
  function result() {
    if (errors.length) throw Error('Browser errors: '+errors.join(', '));
    if (!observed) throw Error('No Pixi renderer observation received from the rendering browser');
    return observed;
  }
  return {onBrowserLog,result};
}
