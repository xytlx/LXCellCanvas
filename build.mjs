import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const {version}=JSON.parse(read('package.json'));
const script=['core','paste','app'].map(n=>read('src/'+n+'.mjs').replace(/^export /gm,'')).join('\n');
const hash=createHash('sha256').update(script).digest('base64');
const output=read('src/index.html').replace('{{version}}',version)
  .replace('<!DOCTYPE html>',()=> '<!DOCTYPE html>\n<!--\n'+read('LICENSE')+'-->')
  .replace('{{styles}}',()=>read('src/style.css')).replace('{{hash}}',hash).replace('{{script}}',()=>script);
const file=new URL('TableBridge.html',import.meta.url);
if (process.argv.includes('--check')) {
  if (read('TableBridge.html')!==output) throw Error('Run node build.mjs to regenerate TableBridge.html');
} else fs.writeFileSync(file,output);
console.log('TableBridge '+version+' · '+Buffer.byteLength(output)+' bytes');
