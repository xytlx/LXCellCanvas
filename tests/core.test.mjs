import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTSV,grid,layout,serialize,svg} from '../src/core.mjs';

const samples = [
  ['中文与编号', '\ufeff编号\t样品\r\n001\t砂岩\r\n', [['编号','样品'],['001','砂岩']]],
  ['连续空格', '  a b \t北  京 ', [['  a b ','北  京 ']]],
  ['中间与尾空列', '\tA\t\tB\t\n', [['','A','','B','']]],
  ['空行和回车', 'a\rb\r\rc\n\n', [['a'],['b'],[''],['c'],['']]],
  ['引号内换行', '"第一行\r\n第二行"\tC', [['第一行\n第二行','C']]],
  ['转义双引号和制表符', 'a\t"say ""Hello""\t!"', [['a','say "Hello"\t!']]],
  ['普通引号', '5" x 2"\t"引号未闭合\n乙\t4', [['5" x 2"','"引号未闭合'],['乙','4']]],
  ['公式字符串与日期', '=A1+2\t+1\t2026/08/01\t-4.5%', [['=A1+2','+1','2026/08/01','-4.5%']]],
  ['不按逗号分隔', '1,002.35\t¥12.00', [['1,002.35','¥12.00']]],
  ['混合字符', 'e\u0301\t👩‍🔬\t火星\u0001', [['e\u0301','👩‍🔬','火星']]],
];
for (const [name,raw,want] of samples) test(name,()=>assert.deepEqual(parseTSV(raw),want));

const merged = () => grid([
  [{text:'地点',rs:2,th:true},{text:'记录',cs:2,th:true}],
  [{text:'上午',th:true},{text:'下午',th:true}],
  ['甲','1','2'], ['乙','3']
]);
test('跨行占位与短行补空',()=>{
  const t=merged();
  assert.deepEqual([t.rows,t.cols,t.headers,t.cells.length],[4,3,2,10]);
  assert.deepEqual(t.cells.map(c=>[c.r,c.c,c.rs,c.cs,c.text]),[
    [0,0,2,1,'地点'],[0,1,1,2,'记录'],[1,1,1,1,'上午'],[1,2,1,1,'下午'],
    [2,0,1,1,'甲'],[2,1,1,1,'1'],[2,2,1,1,'2'],[3,0,1,1,'乙'],[3,1,1,1,'3'],[3,2,1,1,'']
  ]);
});
test('异常输入在分配大网格前拒绝',()=>{
  assert.throws(()=>grid([[' \n']]),/空/);
  assert.throws(()=>grid([[{text:'x',cs:10000000}]]),/列/);
  assert.throws(()=>grid(Array.from({length:100},()=>Array(30).fill('x'))),/格/);
  assert.throws(()=>parseTSV('X'.repeat(200001)),/字符/);
  assert.throws(()=>grid([[{text:'x',rs:2}]]),/跨行/);
  assert.throws(()=>grid([['a',{text:'b',rs:2}],[{text:'c',cs:2}]]),/重叠/);
});
const measure=s=>[...s].length*10;
const opts={width:130,height:54,widths:{1:90},heights:{3:66},font:18,align:'center',theme:'sea',headers:2};
test('实际合并尺寸，逐行列调整，文本中心与矩形中心一致',()=>{
  const l=layout(merged(),opts,measure);
  assert.deepEqual([l.width,l.height],[350,228]);
  assert.equal(l.cells[0].height,108);
  assert.equal(l.cells[1].width,220);
  const scene=serialize(l);
  assert.equal(scene.type,'excalidraw');
  assert.equal(scene.version,2);
  assert.equal(scene.elements.length,19);
  assert.equal(new Set(scene.elements.map(e=>e.id)).size,19);
  const [rect,txt]=scene.elements;
  assert.equal(rect.type,'rectangle');
  assert.equal(txt.type,'text');
  assert.equal(txt.containerId,null);
  assert.equal(txt.x+txt.width/2,rect.x+rect.width/2);
  assert.equal(txt.y+txt.height/2,rect.y+rect.height/2);
  assert.equal(txt.text,'地点');
  assert.equal(txt.height,txt.fontSize*txt.lineHeight);
  assert.equal(serialize(l,true).type,'excalidraw/clipboard');
  assert.notEqual(serialize(l).elements[0].id,rect.id);
});
test('长中文自动增高，保留内容与字素边界',()=>{
  const s='单元格内长文字'.repeat(20)+'👩‍🔬';
  const l=layout(grid([[s,'好']]),opts,measure);
  const t=serialize(l).elements[1];
  assert.ok(l.height>200 && t.width<=110 && t.height<l.height);
  assert.equal(t.text.replaceAll('\n',''),s);
  assert.ok(t.text.endsWith('👩‍🔬'));
  assert.equal(l.cells[0].height,l.cells[1].height);
});
test('左、右边距和换行按同一个锚点排版',()=>{
  for (const align of ['left','right']) {
    const [box,t]=serialize(layout(grid([['a\nbbb']]),{...opts,align,headers:0},measure)).elements;
    assert.equal(t.textAlign,align);
    assert.equal(t.width,30);
    assert.equal(align==='left'?t.x-box.x:box.x+box.width-t.width-t.x,12);
    assert.equal(t.height,2*18*t.lineHeight);
  }
});
test('SVG 文本转义且保留空格',()=>{
  const s=svg(layout(grid([['<script> A  & </script>']]),{...opts,width:350},measure));
  assert.doesNotMatch(s,/<script>/);
  assert.match(s,/&lt;script&gt; A  &amp; &lt;\/script&gt;/);
  assert.match(s,/xml:space="preserve"/);
});
