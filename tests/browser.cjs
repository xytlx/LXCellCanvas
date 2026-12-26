const assert=require('node:assert/strict');
const path=require('node:path');
const {start,paste,download,qa}=require('./edge.cjs');

(async()=>{
  const {page,errors,browser}=await start();
  try {
    console.log('Offline Edge',browser.version());
    const all=selector=>page.locator('#preview '+selector);
    const cells=all('rect');
    const texts=()=>all('text').allTextContents();
    const count=async n=>assert.equal(await cells.count(),n);
    const shot=name=>page.screenshot({path:path.join(qa,name+'.png'),fullPage:true});
    assert.ok(await cells.count()>10,'first launch has a populated sample');
    await shot('desktop');assert.equal(await page.locator('html').getAttribute('lang'),'en');await page.click('#zh');
    await page.click('#help');
    assert.ok(await page.locator('dialog[open]').count());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(),0);
    for (const [raw,expected,boxes] of [
      ['\ufeff中文\tEnglish\n甲\t001\n',['中文','English','甲','001'],4],
      [' A  B \t  x',[' A  B ','  x'],2],
      ['\t甲\t\n乙\t\t',['甲','乙'],6],
      ['"一\n二"\t三',['一','二','三'],2],
      ['"a""b"\t2,300',['a"b','2,300'],2],
      ['=2+5\t@name',['=2+5','@name'],2],
      ['<b>A</b>\t&',['<b>A</b>','&'],2],
      ['👩‍🔬\t🌱',['👩‍🔬','🌱'],2],
      ['短\r行\t齐',['短','行','齐'],4],
      ['% / ¥\t-0.23',['% / ¥','-0.23'],2],
    ]) {
      await paste(page,raw);
      await count(boxes);
      assert.deepEqual(await texts(),expected);
    }
    await paste(page,'','<table><tr><td>南<span style="mso-spacerun:yes">&nbsp; </span>京</td><td>原&nbsp;样</td></tr><tr style="display:none"><td>padding</td></tr></table>');
    assert.deepEqual(await texts(),['南  京','原\u00a0样']);
    await paste(page,Array(60).fill('列').join('\t'));
    await page.click('#expand');
    assert.ok(await page.evaluate(()=>{const a=document.querySelector('#canvas');return a.scrollWidth<=a.clientWidth+1}),'fit shows all 60 columns');
    await page.locator('#canvas').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.inputValue('#value'),'列');
    await page.keyboard.press('Escape');
    const long='非常长的中文内容'.repeat(20);
    await paste(page,long);
    assert.equal((await texts()).join(''),long);
    assert.ok((await texts()).length>5);
    const html='<table><thead><tr><td rowspan="2">地区</td><td colspan="2">总量</td></tr>'+
      '<tr><td>一月</td><td>二月</td></tr></thead><tr><td>上海</td><td x:fmla="=UNUSED">9</td><td> 8 </td></tr></table>';
    await paste(page,'fallback',html);
    await count(7);
    assert.deepEqual(await texts(),['地区','总量','一月','二月','上海','9',' 8 ']);
    assert.equal(await page.inputValue('#headers'),'2');
    assert.equal(+await cells.nth(0).getAttribute('height'),2* +await cells.nth(2).getAttribute('height'));
    await page.selectOption('#colIndex','1');
    await page.fill('#colWidth','208');
    assert.equal(+await cells.nth(2).getAttribute('width'),208);
    assert.notEqual(+await cells.nth(3).getAttribute('width'),208);
    await page.selectOption('#rowIndex','2');
    await page.fill('#rowHeight','84');
    assert.equal(+await cells.last().getAttribute('height'),84);
    await page.click('[data-theme="blue"]');
    await page.click('[data-align="right"]');
    await page.selectOption('#font','20');
    await page.selectOption('#headers','0');
    const json=await download(page,'#scene');
    assert.match(json.name,/\.excalidraw$/);
    const scene=JSON.parse(json.text);
    assert.equal(scene.elements.length,14);
    assert.equal(scene.elements[0].backgroundColor,'#ffffff');
    assert.equal(scene.elements[1].textAlign,'right');
    assert.equal(scene.elements[1].fontSize,20);
    assert.ok(!json.text.includes('UNUSED'));
    await page.click('#reset');
    assert.equal(await page.inputValue('#headers'),'2');
    assert.equal((await texts())[0],'地区');
    const special='<table><tr><td><a href="https://invalid.example/">北 &amp; 南</a><br>次行</td>'+
      '<td><div>内</div><div>容</div><span hidden>hidden</span><b style="display:none">secret</b></td>'+
      '<td><script>window.bad=1</script><style>@import "https://invalid.example/";</style><img src="https://invalid.example/x" onerror="window.bad=1">'+
      '<iframe src="https://invalid.example/y"></iframe><svg onload="window.bad=1"></svg>&lt;tag&gt;</td></tr></table>';
    await paste(page,'',special);
    assert.deepEqual(await texts(),['北 & 南','次行','内','容','<tag>']);
    assert.equal(await page.evaluate(()=>window.bad),undefined);
    const sv=await download(page,'#image');
    assert.match(sv.name,/\.svg$/);
    assert.doesNotMatch(sv.text,/invalid.example|script|<tag>|hidden|secret|onerror|onload/);
    assert.equal(await page.evaluate(s=>new DOMParser().parseFromString(s,'image/svg+xml').querySelectorAll('rect').length,sv.text),3);
    await paste(page,'纯文本\t回退','<p>non-table</p>');
    await count(2);
    await paste(page,'', '<table><tr><td colspan="9000">大</td></tr></table>');
    assert.match(await page.innerText('#notice'),/列/);
    assert.deepEqual(await texts(),['纯文本','回退']);
    await paste(page,'');
    assert.match(await page.innerText('#notice'),/复制/);
    await paste(page,'新表');
    await count(1);
    await all('text').first().click();
    await page.fill('#value','修改\n保留');
    await page.click('#save');
    assert.deepEqual(await texts(),['修改','保留']);
    await page.click('#undo');
    assert.deepEqual(await texts(),['新表']);
    await page.click('#clear');
    await count(0);
    assert.ok(await page.isDisabled('#scene'));
    await page.click('#undo');
    await count(1);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
      read:async()=>{throw Error('Permission denied')},
      writeText:async()=>{throw Error('Permission denied')}
    }}));
    await page.click('#paste');
    assert.match(await page.innerText('#notice'),/Ctrl \+ V/);
    await page.click('#copy');
    assert.match(await page.innerText('#notice'),/下载白板文件/);
    await page.click('#sample');
    await page.click('#zoomIn');
    await page.click('#fit');
    for (const w of [1280,1024,768]) {
      await page.setViewportSize({width:w,height:w===1280?720:844});
      await page.waitForTimeout(100);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no page overflow at '+w);
      if([768,1280].includes(w)) await shot('width'+w);
    }
    await page.setViewportSize({width:1100,height:812});
    assert.ok(await page.locator('.local').isVisible(),'offline status visible at 1100px');
    await page.evaluate(()=>document.documentElement.style.fontSize='200%');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'large text');
    assert.deepEqual(errors,[]);
    console.log('PASS sample, help, 10 TSV cases, long CJK, merged HTML, safety, exports, error recovery, editing, undo, reset, widths 768–1440. No online requests or page errors.');
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
