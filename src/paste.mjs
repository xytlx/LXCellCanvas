import {lx} from './locale.js';
// Parse only inside an inert template. Nothing in it ever joins the live page.
function hidden(el) {
  return el.hasAttribute('hidden') || el.style?.display==='none' || el.style?.visibility==='hidden';
}
function visibleValue(cell) {
  let result='', pending=false;
  function walk(node) {
    if (node.nodeType===3) {
      // Remove HTML indentation between tags, keeping intentional spaces in values.
      const part=node.data.replace(/^[\t ]*[\r\n][ \t]*/,'').replace(/[\r\n][ \t]*$/,'');
      if (!part) return;
      if (pending && result && !result.endsWith('\n')) result+='\n';
      // Excel HTML encodes runs of normal spaces with alternating NBSPs.
      const officeSpaces=/\bmso-spacerun\s*:\s*yes\b/i.test(node.parentElement.getAttribute('style')||'');
      result+=officeSpaces?part.replace(/\u00a0/g,' '):part;
      pending=false;
      return;
    }
    if (node.nodeType!==1 || hidden(node)) return;
    const tag=node.localName;
    if (['script','style','object','iframe','svg','math','video','audio','noscript','template','canvas','select','textarea','xml','table'].includes(tag)) return;
    if (tag==='br') { result+='\n'; pending=false; return; }
    const block=['p','div','li','section'].includes(tag);
    if (block) pending=true;
    for (const child of node.childNodes) walk(child);
    if (block) pending=true;
  }
  walk(cell);
  return result;
}

export function readSelection(plain,html) {
  if (html && html.length<=2000000 && /<table[\s>]/i.test(html)) {
    const template=document.createElement('template');
    template.innerHTML=html;
    const table=template.content.querySelector('table');
    if (table) {
      if (hidden(table)) throw Error(lx("Hidden table. Copy visible cells.","表格被隐藏，请复制可见的单元格。"));
      if (table.querySelector('table')) throw Error(lx("Nested tables are unsupported. Copy the inner table separately.","一次只能处理一层表格，请单独复制内部表格。"));
      const rows=Array.from(table.rows).filter(row=>!hidden(row) && !hidden(row.parentElement));
      if (rows.length>300) throw Error(lx("Paste up to 300 rows at once.","请分块复制，每次最多 300 行。"));
      const data=rows.map((row,r)=>Array.from(row.cells,cell=>({
        text:visibleValue(cell), cs:cell.colSpan,
        rs:cell.rowSpan || rows.length-r,
        th:cell.localName==='th' || row.parentElement.localName==='thead'
      })));
      const parsed=grid(data);
      const more=template.content.querySelectorAll('table').length>1;
      return {table:parsed,source:lx("Rich text","富文本"),note:more?lx("Only the first table was imported.","发现多张表，仅导入了第一张。"):''};
    }
  }
  if (!plain.trim()) throw Error(lx("Copy cells with values, then press Ctrl + V.","请先在 Excel 或 WPS 里复制有内容的单元格，再按 Ctrl + V。"));
  return {table:grid(parseTSV(plain)),source:lx("Plain text","纯文本"),note:html?.length>2000000?lx("Rich text was too large. Imported plain text instead. Check merged headers.","富文本过大，已使用纯文本。请核对合并表头。"):''};
}
