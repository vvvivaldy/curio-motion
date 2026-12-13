import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {dirname, join} from 'node:path';

export function soundChoicePath(root, composition) {
  if (!/^[A-Za-z][A-Za-z0-9]{0,90}$/.test(composition)) throw Error('Некорректное имя композиции.');
  return join(root, '.curio-local', 'sound-choices', composition + '.json');
}

function validate(record, composition) {
  function invalid(){throw Error('Некорректная запись выбора звука для '+composition+'.');}
  const seen=new Set();
  function take(item){
    if (!item || typeof item.event!=='string' || !/^[\w.-]{1,120}$/.test(item.event) || seen.has(item.event) ||
        typeof item.file!=='string' || item.file.length>240 ||
        !/^audio\/(?:[\w-]+\/)*[\w.-]+\.(?:wav|ogg|mp3|m4a|aac)$/i.test(item.file))invalid();
    seen.add(item.event);
    return {event:item.event,file:item.file};
  }
  if(!record||record.composition!==composition)invalid();
  if(record.version===1)return {version:1,composition,...take(record)};
  if(record.version!==2||typeof record.music!=='boolean'||!Array.isArray(record.events)||record.events.length>32)invalid();
  return {version:2,composition,events:record.events.map(take),music:record.music};
}

export async function readSoundChoice(path, composition, optional = false) {
  let bytes;
  try { bytes = await readFile(path, 'utf8'); }
  catch (error) { if (optional && error.code === 'ENOENT') return null; throw error; }
  return validate(JSON.parse(bytes), composition);
}

function install(server) {
  const root = server.config.root;
  server.middlewares.use('/__curio/sound-choice', async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    const reply = (code, value) => { res.statusCode = code; res.end(JSON.stringify(value)); };
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return reply(403, 'Требуется локальный Player.');
    try {
      const url = new URL(req.url, 'http://localhost');
      const composition = url.searchParams.get('composition') ?? '';
      const path = soundChoicePath(root, composition);
      if (req.method === 'GET') return reply(200, {selection:await readSoundChoice(path, composition, true)});
      if (req.method !== 'POST') return reply(405, 'Поддерживаются GET и POST.');
      const origin = req.headers.origin ? new URL(req.headers.origin) : null;
      if (!origin || origin.host !== req.headers.host || !['localhost','127.0.0.1','[::1]'].includes(origin.hostname) ||
          req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(403, 'Запись доступна только из локального Player.');
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16384) return reply(413, 'Слишком большой файл выбора.');
      }
      const record = JSON.parse(body);
      if (record === null) {
        await rm(path, {force:true});
      } else {
        const value = validate(record, composition);
        await mkdir(dirname(path), {recursive:true});
        const tmp = path + '.' + randomUUID() + '.tmp';
        try {
          await writeFile(tmp, JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
          await rename(tmp, path);
        } finally { await rm(tmp, {force:true}); }
      }
      reply(200, {selection:record});
    } catch (error) { reply(400, {error:error.message}); }
  });
}

export const localSoundChoices = {name:'curio-local-sound-choices', configureServer:install, configurePreviewServer:install};
