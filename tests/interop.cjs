// Test against a real, locally bundled Excalidraw editor, with OS clipboard
// writes redirected to a variable to avoid modifying the user's clipboard.
const {start,paste,download,qa}=require('./edge.cjs');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const esbuild=require(require.resolve('esbuild',{paths:[qa]}));
const pkg=path.join(qa,'node_modules/@excalidraw/excalidraw');
const version=JSON.parse(fs.readFileSync(path.join(pkg,'package.json'))).version;
const client=esbuild.buildSync({
  stdin:{resolveDir:qa,contents:`
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import * as lib from '@excalidraw/excalidraw';
    window.lib=lib;
    createRoot(document.getElementById('root')).render(React.createElement(lib.Excalidraw,{
      excalidrawAPI:api=>window.api=api, autoFocus:true, handleKeyboardGlobally:true
    }));
  `},
  bundle:true,write:false,minify:true,define:{'process.env.NODE_ENV':'"production"'}
}).outputFiles[0].text;

const html='<table><tr><th rowspan="2">样品</th><th colspan="2">统计</th></tr>'+
  '<tr><th>均值</th><th>记录</th></tr><tr><td>甲</td><td> 0.1 </td><td>第一行<br>第二行</td></tr></table>';
const inputs=[
  ['示例',null],['合并','',html],['空格','  A  B \t  01 '],['中文','火星\t砂岩\n黏土\t泥岩'],
  ['空格子','\tX\t\n1\t\t'],['长文本','长文本叠加测试'.repeat(18)],['公式样式','=1+2\t9%'],
  ['混合英文','Ab9.5\tÅngström'],['换行','"A\nB"\tC'],['特殊字符','<&>\t"aa""b"'],
  ['左对齐','A\nB\tC'],['右对齐','一二三\t000.18'],['组合字符','👩‍🔬\te\u0301']
];
function compare(actual,expected,offset=false){
  assert.equal(actual.length,expected.length);
  const dx=offset?actual[0].x-expected[0].x:0;
  const dy=offset?actual[0].y-expected[0].y:0;
  for (let i=0;i<actual.length;i++) {
    const a=actual[i],e=expected[i];
    assert.equal(a.type,e.type);
    for (const key of ['x','y','width','height']){
      const diff=a[key]-e[key]-(key==='x'?dx:key==='y'?dy:0);
      assert.ok(Math.abs(diff)<.1,`${i} ${key}: ${a[key]} vs ${e[key]}, delta ${diff}`);
    }
    if(a.type==='text'){
      for (const key of ['text','textAlign','originalText','containerId','fontFamily']) assert.equal(a[key],e[key]);
      const box=actual[i-1];
      assert.ok(a.x>=box.x && a.x+a.width<=box.x+box.width && a.y>=box.y && a.y+a.height<=box.y+box.height);
    }
  }
}
(async()=>{
  const {context,page,browser,errors}=await start();
  const board=await context.newPage();
  try{
    console.log('Excalidraw',version,'Edge',browser.version());
    board.setDefaultTimeout(6000);
    board.on('pageerror',e=>{console.log('BOARD ERROR',e.message);errors.push(e.message)});
    await board.setContent('<!doctype html><div id="root" style="height:100vh"></div><style>body{margin:0}</style>');
    await board.addStyleTag({path:path.join(pkg,'dist/prod/index.css')});
    await board.addScriptTag({content:client});
    await board.waitForFunction(()=>window.api && document.querySelector('canvas'));
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async s=>{window.saved=s}
    }}));
    for(const [label,plain,rich] of inputs) {
      if(plain!==null) await paste(page,plain,rich);
      if(label==='左对齐') await page.click('[data-align="left"]');
      if(label==='右对齐') await page.click('[data-align="right"]');
      const file=await download(page,'#scene');
      const expected=JSON.parse(file.text).elements;
      const result=await board.evaluate(async({text,name})=>{
        const state=await lib.loadFromBlob(new File([text],name,{type:'application/json'}),null,null);
        const saved=lib.serializeAsJSON(state.elements,state.appState,state.files,'local');
        const reloaded=await lib.loadFromBlob(new Blob([saved],{type:'application/json'}),null,null);
        const refreshed=lib.restoreElements(state.elements,null,{refreshDimensions:true});
        return {loaded:state.elements,again:reloaded.elements,refreshed};
      },file);
      compare(result.loaded,expected);
      compare(result.again,expected);
      compare(result.refreshed,expected);
      console.log('OK load, save, reload, remeasure',label,expected.length);
    }
    await page.click('#sample');
    await page.click('#copy');
    const clip=await page.evaluate(()=>window.saved);
    const expected=JSON.parse(clip);
    assert.equal(expected.type,'excalidraw/clipboard');
    assert.equal(expected.elements.length,62);
    await board.bringToFront();
    await board.mouse.move(720,450);
    await board.mouse.click(720,450);
    await paste(board,clip);
    await board.waitForFunction(()=>api.getSceneElements().length>0);
    compare(await board.evaluate(()=>api.getSceneElements()),expected.elements,true);
    await board.mouse.click(100,200);
    await board.waitForTimeout(250);
    await board.screenshot({path:path.join(qa,'actual-board.png')});
    const [x,y]=await board.evaluate(()=>{
      const t=api.getSceneElements()[1],s=api.getAppState();
      return [(t.x+t.width/2+s.scrollX)*s.zoom.value+s.offsetLeft,(t.y+t.height/2+s.scrollY)*s.zoom.value+s.offsetTop];
    });
    await board.mouse.dblclick(x,y);
    await board.locator('textarea:visible').fill('修改成功');
    await board.keyboard.press('Escape');
    await board.waitForFunction(()=>api.getSceneElements().some(e=>e.text==='修改成功'));
    assert.equal(await board.evaluate(()=>api.getSceneElements().length),62);
    assert.deepEqual(errors,[]);
    console.log('PASS real editor, synthetic clipboard event, 62 elements, double-click text edit.');
  } catch(e) {
    await board.screenshot({path:path.join(qa,'failure.png')});
    throw e;
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
