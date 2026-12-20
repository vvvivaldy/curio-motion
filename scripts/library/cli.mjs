import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {buildLibrary} from './build.mjs';
import {filename,output,pack,verify,save} from './archive.mjs';

const [mode,archive,hash,...rest]=process.argv.slice(2);
if(!['pack','verify'].includes(mode)||rest.length||mode==='pack'&&archive!==undefined){
  throw Error('Use npm run pack:local or npm run verify:local -- [file.tgz] [expected-sha256]');
}
const build=buildLibrary();
const path=archive?resolve(archive):join(output,filename(build.pkg));
const bytes=mode==='pack'?pack(build):readFileSync(path);
const receipt=verify(bytes,build,hash);
if(mode==='pack')save(bytes,receipt);
console.log(`PASS ${path}\n${receipt.entries} files, ${receipt.declarations} declarations, ${receipt.bytes} bytes\nSHA256 ${receipt.sha256}`);
