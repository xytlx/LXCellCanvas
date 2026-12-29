import addFinder from './workspace.cjs';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const {version}=JSON.parse(read('package.json'));
const script=['locale.js','core.mjs','paste.mjs','app.mjs'].map(n=>read('src/'+n).replace(/^import .*;$/gm,'').replace(/^export /gm,'')).join('\n');
const hash=createHash('sha256').update(script).digest('base64');
let output=read('src/index.html').replace('{{version}}',version)
  .replace('<!DOCTYPE html>',()=> '<!DOCTYPE html>\n<!--\n'+read('LICENSE')+'-->')
  .replace('{{styles}}',()=>read('src/style.css')).replace('{{hash}}',hash).replace('{{script}}',()=>script);
const file=new URL('LXCellCanvas.html',import.meta.url);
output = addFinder(output);
if (process.argv.includes('--check')) {
  if (read('LXCellCanvas.html')!==output) throw Error('Run node build.mjs to regenerate LXCellCanvas.html');
} else fs.writeFileSync(file,output);
console.log('LXCellCanvas '+version+' · '+Buffer.byteLength(output)+' bytes');
