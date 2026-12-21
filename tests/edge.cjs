const { chromium }=require('playwright');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const qa=path.resolve(process.env.XYTLXCELLCANVAS_QA||'.qa');
fs.mkdirSync(qa,{recursive:true});
const file=path.resolve(process.argv[2]||'XytlxCellCanvas.html');
async function start() {
  const browser=await chromium.launch({channel:process.env.TB_BROWSER||'msedge',headless:true,downloadsPath:qa,
    env:{...process.env,TEMP:qa,TMP:qa}});
  const context=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1440,height:900}});
  const page=await context.newPage();
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())});
  await page.goto(pathToFileURL(file).href);
  return {context,page,errors,browser};
}
async function paste(page,plain,html=''){
  return page.evaluate(([plain,html])=>{
    const dt=new DataTransfer();
    dt.setData('text/plain',plain);
    if(html)dt.setData('text/html',html);
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));
  },[plain,html]);
}
async function download(page,selector) {
  const done=page.waitForEvent('download');
  await page.click(selector);
  const dl=await done;
  const text=fs.readFileSync(await dl.path(),'utf8');
  return {text,name:dl.suggestedFilename()};
}
module.exports={start,paste,download,qa};
