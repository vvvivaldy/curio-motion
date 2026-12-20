import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve,dirname,extname} from 'node:path';
import {findTool} from '../tools.mjs';

export const root=resolve(process.env.HARBOR_DIR || 'qa/harbor-edit');
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const checksum=path=>hash(readFileSync(path));
export const json=path=>JSON.parse(readFileSync(path,'utf8'));
export const describe=data=>JSON.stringify(data,null,2)+'\n';
export function probe(file) {
  const ffmpeg=findTool('ffmpeg');
  const ffprobe=process.env.FFPROBE_PATH || join(dirname(ffmpeg),'ffprobe'+extname(ffmpeg));
  return JSON.parse(execFileSync(ffprobe,['-v','error','-show_streams','-show_format','-of','json',file],
    {encoding:'utf8'}));
}
export const chrome=()=>({executablePath:findTool('chrome'),headless:true,
  args:['--disable-gpu','--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
