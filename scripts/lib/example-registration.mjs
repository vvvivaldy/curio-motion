import ts from 'typescript';
import {access, constants, lstat, open, readFile, rename, unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

// Keep the surrounding code, comments and line endings intact. Restrict edits
// to a named, literal registry. Refuse computed keys and dynamic registrations.
// This project also derives eight registry entries from one literal table.
// Read its keys without executing a scene or importing the browser runtime.
function checkVariants(text, id, composition) {
  if (!text) throw Error('Missing carrier variants for the registry');
  const file = ts.createSourceFile('variants.ts', text, ts.ScriptTarget.Latest, true);
  const all = file.statements.filter(ts.isVariableStatement).flatMap(s=>[...s.declarationList.declarations]);
  let list = all.find(d=>d.name.getText(file)==='carrierVariants')?.initializer;
  while (list && (ts.isSatisfiesExpression(list)||ts.isAsExpression(list))) list=list.expression;
  if (file.parseDiagnostics.length || !list || !ts.isArrayLiteralExpression(list)) throw Error('Unsupported variant registry');
  for (const item of list.elements) {
    if (!ts.isObjectLiteralExpression(item)) throw Error('Dynamic variant registry');
    for (const key of ['key','id']) {
      const field = item.properties.find(p=>p.name?.getText(file)===key);
      if (!field || !ts.isPropertyAssignment(field) || !ts.isStringLiteralLike(field.initializer)) throw Error('Dynamic variant registry');
      if (field.initializer.text===(key==='key' ? id : composition)) throw Error('Carrier variant already registered');
    }
  }
}

function insertion(name, text, key, ids, composition, variants) {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true);
  if (source.parseDiagnostics.length) throw Error('Cannot parse registry ' + name);
  const declarations = source.statements.filter(ts.isVariableStatement)
    .filter(s => s.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword))
    .flatMap(s => [...s.declarationList.declarations]).filter(d => d.name.getText(source) === key);
  let value = declarations.length === 1 && declarations[0].initializer;
  while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value) || ts.isParenthesizedExpression(value))) value = value.expression;
  if (!value || !ts.isObjectLiteralExpression(value)) throw Error('Unsupported registry ' + name);
  for (const p of value.properties) {
    if (ts.isSpreadAssignment(p) && p.expression.getText(source).replace(/\s/g,'').startsWith('Object.fromEntries(carrierVariants.map(v=>[v.key,')) {
      checkVariants(variants,ids.id,composition);
      continue;
    }
    if (!p.name || !ts.isStringLiteralLike(p.name) && !ts.isIdentifier(p.name)) throw Error('Dynamic registry key in ' + name);
    if (p.name.text === ids.id) throw Error('Example already registered in ' + name);
  }
  function visit(node) {
    if (ts.isIdentifier(node) && ids.names.includes(node.text)) throw Error('Import collision in ' + name + ' for ' + node.text);
    if (composition && ts.isStringLiteralLike(node) && node.text === composition) throw Error('Composition already registered');
    ts.forEachChild(node, visit);
  }
  visit(source);
  return value.getStart(source) + 1;
}

// Two insertion sites, with context for git apply. Compact registries share one hunk.
function patch(name, before, offset, imports, entry) {
  const nl = before.includes('\r\n') ? '\r\n' : '\n';
  const finalNewline = before.endsWith('\n');
  if (!finalNewline) before += nl;
  const lines = before.slice(0,-nl.length).split(nl);
  const pos = before.slice(0,offset).split(nl);
  const row = pos.length-1, col = pos.at(-1).length;
  const header = lines[row], next = header.slice(col);
  const change = [header.slice(0,col),entry,...(next ? [next] : [])];
  const chunks = row > 6 ? [[0,3],[row-3,Math.min(row+4,lines.length)]] : [[0,Math.min(row+4,lines.length)]];
  const result = ['--- a/'+name, '+++ b/'+name];
  const eol = nl.slice(0,-1);
  for (const [from,to] of chunks) {
    const added = (from === 0 ? imports.length : 0) + (to > row ? change.length-1 : 0);
    result.push(`@@ -${from+1},${to-from} +${from+1+(from ? imports.length : 0)},${to-from+added} @@`);
    if (!from) result.push(...imports.map(line=>'+'+line+eol));
    for (let i=from; i<to; i++) {
      if (i !== row) result.push(' '+lines[i]+eol);
      else result.push('-'+header+eol);
      const last = !finalNewline && i === lines.length-1;
      if (last) result.push('\\ No newline at end of file');
      if (i === row) {
        result.push(...change.map(line=>'+'+line+eol));
        if (last) result.push('\\ No newline at end of file');
      }
    }
  }
  lines.splice(row,1,...change);
  return {after:[...imports,...lines].join(nl)+(finalNewline ? nl : ''), diff:result.join('\n')+'\n'};
}

export function registerProject({id, stem, title, composition, audio}, registry, meta, variants) {
  const scene = stem+'Scene', settings = stem+'Settings', sound = stem+'Sound';
  const add = (name, before, key, names, imports, entry) => {
    const offset = insertion(name,before,key,{id,names},key==='scenes' ? composition : undefined, variants);
    const edit = patch(name,before,offset,imports,entry);
    return {name, before, ...edit};
  };
  const picture = `entry('${composition}', ${scene})`;
  return [
    add('src/examples/scenes.ts',registry,'scenes',[scene,...(audio?[sound]:[])],
      [`import {${scene}} from './${id}/scene';`,...(audio?[`import {${sound}} from './${id}/sound';`]:[])],
      ` '${id}': ${audio ? '{...'+picture+', ...'+sound+'}' : picture},`),
    add('src/examples/metadata.ts',meta,'examples',[settings],[`import {${settings}} from './${id}/settings';`],
      ` '${id}': {title: ${JSON.stringify(title)}, settings: ${settings}, ${audio?'audio: true, ':''}reference: null, film: '', description: 'Unillustrated starter.'},`),
  ];
}

export async function assertEditable(path) {
  const stat = await lstat(path);
  if (!stat.isFile() || !(stat.mode & 0o222)) throw Error('Read-only or non-file registry '+path);
  await access(path,constants.W_OK);
  return stat.mode & 0o777;
}

// Never truncate an original. Re-check its bytes before an atomic same-directory
// replacement and on rollback, so an intervening owner edit is never reverted.
export async function replaceRegistry(path, before, after) {
  const mode = await assertEditable(path);
  const temp = path+'.'+randomUUID()+'.tmp';
  const file = await open(temp,'wx',mode);
  try {
    try { await file.writeFile(after); await file.chmod(mode); } finally { await file.close(); }
    if ((await readFile(path,'utf8')) !== before) throw Error('Registry changed during registration: '+path);
    await rename(temp,path);
  } catch (error) {
    await unlink(temp).catch(()=>{});
    throw error;
  }
}
