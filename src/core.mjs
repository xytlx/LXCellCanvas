import {lx} from './locale.js';
// Grid coordinates are zero-based. A merged cell exists only at its top-left.
const limits = { rows: 300, cols: 60, slots: 2000, chars: 200000, cell: 5000 };
const clean = s => s.replace(/\r\n?/g, '\n').replace(/[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '');
function checkSize(rows, cols) {
  if (rows > limits.rows || cols > limits.cols || rows * cols > limits.slots)
    throw Error(lx("Paste smaller groups of cells, up to 300 rows, 60 columns and 2,000 cells in total.","请分块复制，每次最多 300 行、60 列，共 2,000 格。"));
}

export function parseTSV(input) {
  if (input.length > limits.chars) throw Error(lx("Too much text. Paste up to 200,000 characters at a time.","文字超过 20 万字符，请分块复制。"));
  const s = clean(input).replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], i = 0;
  // Only accept a closing quote at a field boundary. Unpaired quotes are literal.
  const quoted = /"((?:[^"]|"")*)"(?=\t|\n|$)/y;
  while (i <= s.length) {
    quoted.lastIndex = i;
    const match = s[i] === '"' && quoted.exec(s);
    if (match) {
      row.push(match[1].replace(/""/g, '"'));
      i = quoted.lastIndex;
    } else {
      const start = i;
      while (i < s.length && s[i] !== '\t' && s[i] !== '\n') i++;
      row.push(s.slice(start, i));
    }
    checkSize(rows.length + 1, row.length);
    if (s[i++] !== '\t') {
      rows.push(row);
      row = [];
      if (i >= s.length) break;
    }
  }
  return rows;
}

export function grid(data) {
  const rows = data.length;
  checkSize(rows, 1);
  const taken = Array.from({length:rows}, () => []);
  const cells = [];
  let cols = 0, headers = 0, chars = 0;
  data.forEach((row,r) => {
    let c = 0;
    if (r === headers && row.some(v => v.th)) headers++;
    for (const value of row) {
      while (taken[r][c]) c++;
      const {text,rs=1,cs=1} = typeof value === 'string' ? {text:value} : value;
      if (![rs,cs].every(x => Number.isInteger(x) && x > 0)) throw Error(lx("Invalid merge. Copy the full table.","合并范围无效，请复制完整表格。"));
      if (r + rs > rows) throw Error(lx("Incomplete vertical merge. Include the lower cells.","跨行合并不完整，请连同下方单元格一起复制。"));
      cols = Math.max(cols,c+cs);
      checkSize(rows,cols);
      for (let y=r; y<r+rs; y++) for (let x=c; x<c+cs; x++) {
        if (taken[y][x]) throw Error(lx("Overlapping merged cells. Check your source table.","合并区域重叠，请检查原表后重试。"));
        taken[y][x] = true;
      }
      chars += text.length;
      if (text.length > limits.cell || chars > limits.chars)
        throw Error(lx("Paste less text. Limit each cell to 5,000 characters and the table to 200,000.","文字太长，请分块复制。每格最多 5,000 字符，合计最多 20 万字符。"));
      cells.push({r,c,rs,cs,text:clean(text)});
      c += cs;
    }
  });
  if (!cells.some(v=>v.text.trim())) throw Error(lx("Copy cells that contain text or numbers.","表格为空，请复制有文字或数字的单元格。"));
  for (let r=0; r<rows; r++) for (let c=0; c<cols; c++) {
    if (!taken[r][c]) cells.push({r,c,rs:1,cs:1,text:''});
  }
  cells.sort((a,b)=>a.r-b.r || a.c-b.c);
  if (!headers) headers = Math.min(rows,Math.max(1,...cells.filter(v=>!v.r).map(v=>v.rs)));
  return {rows,cols,cells,headers};
}

// Each palette uses [header, subheader, alternate row, grid line, text, heading text].
export const themes = {
  lilac: ['#5645aa','#dcd5fa','#f5f3ff','#9b90c9','#322858','#ffffff'],
  sea:   ['#17655f','#cbe8df','#f0f8f5','#719c95','#173c39','#ffffff'],
  blue:  ['#34578a','#d9e7fa','#f2f6fc','#839bbd','#203658','#ffffff'],
  clay:  ['#994c33','#f8decb','#fdf5ef','#bb9281','#542e22','#ffffff'],
  slate: ['#394352','#e2e6eb','#f5f6f8','#9099a5','#273240','#ffffff'],
  paper: ['#ffffff','#ffffff','#ffffff','#4c5157','#22272c','#22272c']
};
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh',{granularity:'grapheme'}) : null;
function breakLines(text, max, measure) {
  const lines = [];
  for (const line of text.replaceAll('\t','        ').split('\n')) {
    if (measure(line) <= max) { lines.push(line); continue; }
    const units = segmenter ? Array.from(segmenter.segment(line),v=>v.segment) : Array.from(line);
    let i=0;
    while (i<units.length) {
      let low=1, high=Math.min(16,units.length-i);
      const fits = n => measure(units.slice(i,i+n).join('')) <= max;
      while (i+high<units.length && fits(high)) high=Math.min(2*high,units.length-i);
      while (low<high) {
        const mid = Math.ceil((low+high)/2);
        if (fits(mid)) low=mid;
        else high=mid-1;
      }
      lines.push(units.slice(i,i+low).join(''));
      i+=low;
    }
  }
  return lines;
}
function offsets(count, size, overrides) {
  const out=[0];
  for(let i=0;i<count;i++) out.push(out[i]+(overrides[i] ?? size));
  return out;
}
export const fontStack = 'Helvetica, "Segoe UI Emoji"';
const lineHeight=1.15, padding=12;
export function layout(table,opts,measure) {
  const {width,height,widths,heights,font,headers,align,theme} = opts;
  const [head,sub,stripe,border,ink,light] = themes[theme];
  const xs=offsets(table.cols,width,widths);
  const sizes=Array.from({length:table.rows},(_,r)=>heights[r]??height);
  const cells=table.cells.map(v=>{
    const w=xs[v.c+v.cs]-xs[v.c];
    const lines=breakLines(v.text,w-2*padding,measure);
    const tw=Math.max(...lines.map(s=>measure(s||' ')));
    const th=font*lineHeight*lines.length;
    if (tw > w-2*padding+0.01) throw Error(lx("A character does not fit. Widen the column or reduce the font size.","单个字符放不下，请加宽列或缩小字号。"));
    const header=v.r<headers;
    const fill=header ? (v.r===0?head:sub) : (v.r-headers)%2 ? stripe : '#ffffff';
    return {...v,lines,tw,th,x:xs[v.c],width:w,fill,color:header&&!v.r?light:ink};
  });
  // Expand ordinary rows before charging merged cells for any missing space.
  for (const v of [...cells].sort((a,b)=>a.rs-b.rs)) {
    const need=Math.ceil(v.th+18)-sizes.slice(v.r,v.r+v.rs).reduce((a,b)=>a+b,0);
    if (need>0) sizes[v.r+v.rs-1]+=need;
  }
  const ys=[0];
  for (const h of sizes) ys.push(ys.at(-1)+h);
  for (const v of cells) {
    v.y=ys[v.r];
    v.height=ys[v.r+v.rs]-v.y;
    v.tx=v.x+(align==='left'?padding:align==='right'?v.width-padding-v.tw:(v.width-v.tw)/2);
    v.ty=v.y+(v.height-v.th)/2;
  }
  return {width:xs.at(-1),height:ys.at(-1),cells,font,align,border};
}

export function serialize(view, clipboard=false) {
  const elements=[], now=Date.now();
  const rand=()=>Math.floor(Math.random()*2147483646)+1;
  const prefix=crypto.randomUUID().slice(0,18);
  function base(type,x,y,width,height,strokeColor,backgroundColor) {
    return {id:prefix+'-'+elements.length,type,x,y,width,height,strokeColor,backgroundColor,
      angle:0,fillStyle:'solid',strokeWidth:1,strokeStyle:'solid',roughness:0,opacity:100,
      groupIds:[],frameId:null,roundness:null,seed:rand(),version:1,versionNonce:rand(),
      isDeleted:false,boundElements:null,updated:now,created:now,link:null,locked:false};
  }
  for (const v of view.cells) {
    elements.push(base('rectangle',v.x,v.y,v.width,v.height,view.border,v.fill));
    if (!v.text.trim()) continue;
    const text=v.lines.join('\n');
    elements.push({...base('text',v.tx,v.ty,v.tw,v.th,v.color,'transparent'),
      text,originalText:text,fontSize:view.font,fontFamily:2,lineHeight,autoResize:true,
      textAlign:view.align,verticalAlign:'top',containerId:null});
  }
  return clipboard ? {type:'excalidraw/clipboard',elements,files:{}} :
    {type:'excalidraw',version:2,source:'https://github.com/xytlx/LXCellCanvas',elements,
     appState:{viewBackgroundColor:'#ffffff',gridSize:null},files:{}};
}

const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function svg(view,interactive=false) {
  const {width,height,border,font,align}=view;
  const anchor={left:'start',center:'middle',right:'end'}[align];
  const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${width+2}" height="${height+2}" viewBox="-1 -1 ${width+2} ${height+2}" xml:space="preserve" font-family='${fontStack}' font-size="${font}" text-anchor="${anchor}">`];
  view.cells.forEach((v,i)=>{
    parts.push(interactive?`<g data-cell="${i}">`:'<g>',
      `<rect x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}" fill="${v.fill}" stroke="${border}"/>`);
    const x=v.tx+v.tw*({left:0,right:1,center:0.5}[align]);
    v.lines.forEach((s,k)=>{
      const y=v.ty+font*(lineHeight*(k+0.5)+0.34);
      if(s) parts.push(`<text x="${x}" y="${y}" fill="${v.color}">${escapeXML(s)}</text>`);
    });
    parts.push('</g>');
  });
  return parts.join('')+'</svg>';
}
