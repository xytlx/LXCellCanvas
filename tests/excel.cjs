// Optional. Only pass a synthetic HTML export from a disposable workbook.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {start,paste,download}=require('./edge.cjs');
const html=fs.readFileSync(process.argv[3],'utf8');
(async()=>{
  const {page,browser,errors}=await start();
  try {
    await paste(page,'',html);
    const file=JSON.parse((await download(page,'#scene')).text);
    const rects=file.elements.filter(e=>e.type==='rectangle');
    const text=file.elements.filter(e=>e.type==='text').map(e=>e.text);
    console.log(JSON.stringify(text));
    assert.equal(rects.length,13);
    assert.equal(rects[0].height,2*rects[2].height);
    assert.equal(rects[1].width,2*rects[2].width);
    assert.deepEqual(text,['站点','春季记录','数量','备注','北京','2','早晨\n晴','南  京','3','手动核对','总计','5','完成']);
    assert.deepEqual(errors,[]);
    console.log('PASS Excel HTML via synthetic paste. 5 rows × 3 columns, 2 merges, line breaks, two spaces, displayed sum.');
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
