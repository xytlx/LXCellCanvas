import {lx,lxInstall} from './locale.js';
const $=id=>document.getElementById(id);
const icons={
  shield:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z M8 11l3 3 5-5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2 M12 17h.1',
  clipboard:'M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3 M8 3h8v4H8z M8 12h8M8 16h5',
  book:'M3 4h18v16H3z M3 9h18 M9 9v11 M3 14h18',
  reset:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
  undo:'M9 5 3 11l6 6 M3 11h11c4 0 7 2 7 7',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  left:'M3 5h18M3 10h12M3 15h18M3 20h10',
  center:'M3 5h18M6 10h12M3 15h18M7 20h10',
  right:'M3 5h18M9 10h12M3 15h18M11 20h10',
  fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  download:'M12 3v12M7 10l5 5 5-5M4 15v6h16v-6',
  copy:'M9 8h12v13H9z M15 5V3H3v13h3',
  picture:'M3 4h18v16H3z M3 17l5-5 4 4 4-5 5 5 M11 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  pen:'M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4'
};
for(const node of document.querySelectorAll('i[data-icon]')) {
  node.setAttribute('aria-hidden','true');
  node.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[node.dataset.icon]}"/></svg>`;
}
const paletteNames=()=>({lilac:lx('Iris','鸢尾紫'),sea:lx("Teal","松石绿"),blue:lx("Blue mist","雾霭蓝"),clay:lx("Clay","陶土橙"),slate:lx("Graphite","石墨灰"),paper:lx("Monochrome","黑白")});
let names=paletteNames();
for(const [key,[head,sub,stripe,border]] of Object.entries(themes)) {
  const btn=document.createElement('button');
  btn.dataset.theme=key;
  btn.title=names[key];
  btn.setAttribute('aria-label',names[key]);
  btn.innerHTML=`<svg aria-hidden="true" viewBox="0 0 42 32" preserveAspectRatio="none">
    <rect x="1" y="1" width="40" height="30" rx="3" fill="${stripe}" stroke="${border}"/>
    <path d="M1 12h40v10H1z" fill="${sub}"/>
    <path d="M1 12h40M1 22h40M15 12v19" stroke="${border}"/>
    <path d="M1 12V4q0-3 3-3h34q3 0 3 3v8Z" fill="${head}"/></svg>`;
  $('themes').append(btn);
}
function example() {
  const table=grid([
    [{text:lx("Team","工作小组"),rs:2,th:true},{text:lx("Spring workshop · Schedule","春季工作坊 · 活动安排"),cs:3,th:true},{text:lx("Lead","负责人"),rs:2,th:true}],
    [{text:lx("Time","时间"),th:true},{text:lx("Activity","活动内容"),th:true},{text:lx("Room","场地"),th:true}],
    [lx("Planning","策划组"),'09:00',lx("Welcome","开场与分组"),lx("Lobby","一楼大厅"),lx("Quinn","林溪")],
    [lx("Research","研究组"),'09:30',lx("Field notes","实地观察"),lx("Garden","植物园"),lx("Kai","陈默")],
    [lx("Design","设计组"),'11:00',lx("Map sketch","手绘地图"),lx("Studio A","创作室 A"),lx("Lina","方晴")],
    [lx("Community","协作组"),'14:00',lx("Group work","小组共创"),lx("Studio B","创作室 B"),lx("Avery","许青")],
    [lx("Records","记录组"),'16:30',lx("Showcase","成果分享"),lx("Auditorium","报告厅"),lx("Harper","周远")]
  ]);
  return {table,source:lx("Sample","示例")};
}
const initial=t=>({theme:'lilac',width:158,height:56,widths:{},heights:{},font:18,headers:t?.headers??1,align:'center'});
const ctx=document.createElement('canvas').getContext('2d');
let data=example(), options=initial(data.table), previous=null, view=null;
let zoom=null, scale=1, messageTimer;
function notify(text='',error=false) {
  clearTimeout(messageTimer);
  const box=$('notice');
  box.textContent=text;
  box.classList.toggle('error',error);
  box.hidden=!text;
  if(text) messageTimer=setTimeout(()=>box.hidden=true,error?8500:4600);
}
function choices(id,items,selected) {
  $(id).replaceChildren(...items.map(([value,label])=>new Option(label,String(value))));
  $(id).value=selected;
}
const range=n=>Array.from({length:n},(_,i)=>i);
function setup(keep=false){
  const pick=key=>keep?$(key).value:'';
  const t=data.table;
  choices('colIndex',[['',lx("All columns","全部列")],...range(t?.cols||0).map(i=>[i,lx('Column '+(i+1),'第 '+(i+1)+' 列')])],pick('colIndex'));
  choices('rowIndex',[['',lx("All rows","全部行")],...range(t?.rows||0).map(i=>[i,lx('Row '+(i+1),'第 '+(i+1)+' 行')])],pick('rowIndex'));
  choices('headers',range((t?.rows||1)+1).map(i=>[i,i?lx(i+' '+(i===1?'row':'rows'),i+' 行'):lx("No headers","无表头")]),options.headers);
  choices('font',[14,16,18,20,22,24,28].map(i=>[i,i+' px']),options.font);
  if (!keep) { zoom=null; $('canvas').scrollTo(0,0); }
  render();
}
function rescale() {
  if (!view) return;
  const area=$('canvas');
  const w=view.width+2,h=view.height+2;
  const pad=parseFloat(getComputedStyle(area).paddingLeft)*2+2;
  const fit=Math.min(1.2,(area.clientWidth-pad)/w,(area.clientHeight-pad)/h);
  // On import, keep wide tables scrollable. Explicit Fit always shows the whole grid.
  scale=zoom==='fit'?fit:zoom??Math.max(.35,fit);
  $('preview').style.width=(w*scale)+'px';
  $('fit').textContent=(scale<.01?'<1':Math.round(scale*100))+'%';
  $('zoomIn').disabled=scale>=3;
  $('zoomOut').disabled=scale<=.1;
}
new ResizeObserver(rescale).observe($('canvas'));
function position(next){
  zoom=next;
  if(next==='fit') $('canvas').scrollTo(0,0);
  rescale();
}
$('zoomIn').onclick=()=>position(Math.min(3,Math.max(.1,scale*1.25)));
$('zoomOut').onclick=()=>position(Math.max(.1,scale/1.25));
$('fit').onclick=$('expand').onclick=()=>position('fit');

const dims=[['colIndex','colWidth','colPx','width'],['rowIndex','rowHeight','rowPx','height']];
function sliders(){
  for(const [idx,id,label,key] of dims) {
    const v=options[key+'s'][$(idx).value]??options[key];
    const bar=$(id);
    bar.value=v;
    bar.style.setProperty('--p',((v-bar.min)/(bar.max-bar.min)*100)+'%');
    $(label).textContent=v+' px';
  }
}
function compose(t,o) {
  ctx.font=o.font+'px '+fontStack;
  return t ? layout(t,o,s=>ctx.measureText(s).width) : null;
}
function render() {
  const t=data.table;
  view=compose(t,options);
  $('source').textContent=data.source;
  $('source').classList.toggle('real',data.source!==lx("Sample","示例"));
  $('stats').textContent=t?`${t.rows}${lx(" rows × "," 行 × ")}${t.cols}${lx(" cols · "," 列　")}${t.cells.filter(v=>v.cs>1||v.rs>1).length}${lx(" merged"," 个合并格")}`:'';
  $('objects').textContent=t?`${t.cells.length}${lx(" shapes · "," 个矩形 · ")}${t.cells.filter(v=>v.text.trim()).length}${lx(" labels"," 段文字")}`:lx("Import a table to begin","请先导入表格");
  $('undo').disabled=!previous;
  for(const id of ['image','scene','copy','clear','edit']) $(id).disabled=!t;
  for(const el of document.querySelectorAll('.settings button,.settings input,.settings select')) el.disabled=!t;
  for(const el of document.querySelectorAll('[data-theme]')) el.setAttribute('aria-pressed',el.dataset.theme===options.theme);
  for(const el of document.querySelectorAll('[data-align]')) el.setAttribute('aria-pressed',el.dataset.align===options.align);
  $('themeName').textContent=names[options.theme];
  $('empty').hidden=!!t;
  document.querySelector('.tools').hidden=!t;
  sliders();
  // Only escaped text and internal geometry/colors reach the SVG renderer.
  $('preview').innerHTML=view?svg(view,true):'';
  rescale();
}
function style(change){
  const old=options;
  options={...options,...change};
  try { render(); notify(); }
  catch(e){ options=old; setup(); notify(e.message,true); }
}
for(const [idx,id,,key] of dims){
  $(idx).onchange=sliders;
  $(id).oninput=()=>{
    const i=$(idx).value,v=Number($(id).value);
    style(i===''?{[key]:v,[key+'s']:{}}:{[key+'s']:{...options[key+'s'],[i]:v}});
  };
}
for(const key of ['font','headers']) $(key).onchange=()=>style({[key]:Number($(key).value)});
for(const el of document.querySelectorAll('[data-theme]')) el.onclick=()=>style({theme:el.dataset.theme});
for(const el of document.querySelectorAll('[data-align]')) el.onclick=()=>style({align:el.dataset.align});

function replace(next,settings=initial(next.table)){
  compose(next.table,settings);
  previous={data,options};
  data=next;
  options=settings;
  setup();
  notify(next.note||'');
}
$('reset').onclick=()=>{options=initial(data.table);setup();notify(lx("Default style restored. Cell values stayed the same.","已恢复默认样式，内容不变。"))};
$('clear').onclick=()=>replace({table:null,source:lx("Empty","待导入")});
$('undo').onclick=()=>{
  if(!previous)return;
  ({data,options}=previous);
  previous=null;
  setup();
  notify(lx("Previous table restored.","已恢复上一次的表格。"));
};
$('sample').onclick=()=>replace(example());
$('help').onclick=()=>$('guide').showModal();
$('close').onclick=()=>$('guide').close();
function ingest(plain,html) {
  try {replace(readSelection(plain,html));}
  catch(e){notify(e.message,true)}
}
document.addEventListener('paste',event=>{
  if(document.querySelector('dialog[open]')||!event.clipboardData) return;
  event.preventDefault();
  ingest(event.clipboardData.getData('text/plain'),event.clipboardData.getData('text/html'));
});
$('paste').onclick=async()=>{
  $('paste').disabled=true;
  try {
    const [item]=await navigator.clipboard.read();
    const get=async type=>item.types.includes(type)?(await item.getType(type)).text():'';
    ingest(await get('text/plain'),await get('text/html'));
  } catch {notify(lx("Clipboard access was blocked. Press Ctrl + V on this page.","浏览器未允许读取。请在本页直接按 Ctrl + V 粘贴。"),true)}
  finally { $('paste').disabled=false }
};
function openCell(i=0){
  if (!data.table) return;
  choices('cellIndex',data.table.cells.map(({r,c,text},i)=>[i,lx(`Row ${r+1} · Column ${c+1}`,`第 ${r+1} 行 · 第 ${c+1} 列`)+'  '+text.slice(0,22)]),i);
  $('cellIndex').onchange();
  $('editor').showModal();
  $('value').focus();
}
$('preview').onclick=event=>{
  const group=event.target.closest('g[data-cell]');
  if(group)openCell(+group.dataset.cell);
};
$('canvas').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();openCell()}};
$('edit').onclick=()=>openCell();
$('cellIndex').onchange=()=>$('value').value=data.table.cells[+$('cellIndex').value].text;
$('cancel').onclick=()=>$('editor').close();
$('save').onclick=()=>{
  const table=structuredClone(data.table);
  const cell=table.cells[+$('cellIndex').value];
  cell.text=clean($('value').value);
  $('editor').close();
  if(table.cells.reduce((n,c)=>n+c.text.length,0)>limits.chars) return notify(lx("Table exceeds 200,000 characters. No changes made.","表格超过 20 万字符，未修改。"),true);
  try {replace({table,source:lx("Edited","已编辑")},options)}
  catch(e){notify(e.message,true)}
};

$('copy').onclick=async()=>{
  try {
    await navigator.clipboard.writeText(JSON.stringify(serialize(view,true)));
    notify(lx("Copied. Click the Excalidraw canvas and press Ctrl + V.","已复制。切到 Excalidraw，单击画布空白处后按 Ctrl + V。"));
  } catch {notify(lx("Copy unavailable. Choose Save board, then open the file in Excalidraw.","复制受限。请点「下载白板文件」，再用 Excalidraw 打开。"),true)}
};
function downloadFile(content,ext,mime){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type:mime}));
  a.download='LXCellCanvas-'+new Date().toISOString().replace(/[-:.TZ]/g,'')+'.'+ext;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  notify(lx("Check your browser downloads for the ","已请求下载，请在浏览器的下载列表查看 ")+ext+lx(" file."," 文件。"));
}
$('scene').onclick=()=>downloadFile(JSON.stringify(serialize(view)), 'excalidraw','application/json');
$('image').onclick=()=>downloadFile(svg(view),'svg','image/svg+xml;charset=utf-8');
lxInstall(()=>{
  names=paletteNames();
  for (const el of document.querySelectorAll('[data-theme]')) {
    el.title=names[el.dataset.theme];
    el.setAttribute('aria-label',el.title);
  }
  // Only our own source tags are localized. Never rewrite a pasted or edited cell.
  for(const item of [data,previous?.data]){
    if(!item) continue;
    if (['Sample','示例'].includes(item.source)) Object.assign(item,example());
    else for (const tag of [['Empty','待导入'],['Plain text','纯文本'],['Rich text','富文本'],['Edited','已编辑']]){
      if (tag.includes(item.source)) item.source=lx(...tag);
    }
  }
  notify();
  setup(true);
});
setup();
