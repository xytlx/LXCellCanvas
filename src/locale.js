const lxKey='LXCellCanvas.language';
function firstLanguage() {
  try { return localStorage.getItem(lxKey)==='zh-CN'?'zh-CN':'en' } catch { return 'en' }
}
function rememberLanguage(code) {
  try { localStorage.setItem(lxKey,code) } catch { /* Storage is optional, including for local files. */ }
}
function updateSwitch(english) {
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('en').setAttribute('aria-pressed',String(english));
  document.getElementById('zh').setAttribute('aria-pressed',String(!english));
  document.querySelector('.lx-languages').setAttribute('aria-label',english?'Language':'语言');
}

// Bind only the initial page copy. User text, imported files and generated results are never traversed.
const lxPage={
  "LXCellCanvas · 表格转白板": "LXCellCanvas · Table to whiteboard",
  "表格转白板": "Table to whiteboard",
  "离线处理": "Offline",
  "，数据留在本机": " · Data stays on this device",
  "使用帮助": "Help",
  "请用启用了 JavaScript 的 Edge 或 Chrome 打开这个文件。": "Open this file in Edge or Chrome with JavaScript enabled.",
  "导入表格": "Import table",
  "试用示例": "Load sample",
  "粘贴表格": "Paste table",
  "从 Excel / WPS 复制后粘贴": "Copy cells from Excel or WPS",
  "表格样式": "Appearance",
  "恢复默认样式，保留表格内容": "Reset styling and keep the table",
  "重置样式": "Reset style",
  "配色": "Colors",
  "列宽": "Width",
  "选择列": "Select column",
  "最小行高": "Min. height",
  "选择行": "Select row",
  "表头行数": "Header rows",
  "字号": "Font size",
  "文字对齐": "Alignment",
  "左对齐": "Align left",
  "居中": "Center",
  "右对齐": "Align right",
  "白板预览": "Board preview",
  "撤销上次导入、清空或改字": "Undo the last import, clear or cell edit",
  "撤销": "Undo",
  "清空": "Clear",
  "白板": "Whiteboard",
  "可滚动的表格预览，按回车编辑第一个单元格": "Scrollable table preview. Press Enter to edit the first cell.",
  "从 Excel 或 WPS 复制表格": "Copy cells from Excel or WPS",
  "回到这里按 Ctrl + V，或点「试用示例」": "Paste here with Ctrl + V, or load the sample",
  "缩小预览": "Zoom out",
  "适应窗口": "Fit to view",
  "放大预览": "Zoom in",
  "适应窗口并居中": "Fit and center",
  "编辑单元格": "Edit cell",
  "下载矢量图片，用于插入文档": "Save a vector image for documents",
  "导出 SVG": "Save SVG",
  "下载可编辑的 .excalidraw 文件": "Save an editable .excalidraw file",
  "下载白板文件": "Save board",
  "复制到 Excalidraw": "Copy to Excalidraw",
  "仅转换显示值，不计算公式": "Displayed values only. Formulas are never evaluated.",
  "把表格带到 Excalidraw": "Move a table to Excalidraw",
  "在 Excel 或 WPS 中选中单元格，按 Ctrl + C。回到本页按 Ctrl + V 即可替换预览。Mac 请用 ⌘ 键。": "Copy cells in Excel or WPS with Ctrl + C. Paste here with Ctrl + V to replace the preview. On Mac, use Command.",
  "核对行列和合并表头，点击预览中的格子可以改字。只有富文本带有合并信息。纯文本按制表符分列，长文字会自动折行。": "Check rows, columns and merged headers. Click a cell to edit it. Rich text can preserve merges. Plain text uses tabs for columns. Long lines wrap.",
  "点「复制到 Excalidraw」，切到白板，单击画布空白处，按 Ctrl + V。双击文字即可编辑，框和文字可以分别移动。": "Select Copy to Excalidraw. In your whiteboard app, click the canvas and paste. Double-click a label to edit it. Shapes and labels move separately.",
  "复制受限时，点「下载白板文件」，在 Excalidraw 新画布中打开 .excalidraw 文件。SVG 适合插图。文件保存在浏览器下载位置。": "If copying is blocked, choose Save board. Open the .excalidraw file in a fresh canvas. For a document illustration, choose Save SVG. Check browser downloads for both files.",
  "仅在本页内存中处理，不上传、不保存历史。清空后可撤销一次，关闭页面即清除。复制会覆盖系统剪贴板。每次限 300 行、60 列，最多 2,000 格。": "Tables stay in this tab until you close it. The last clear can be undone. Copying replaces your clipboard. Limit each paste to 300 rows, 60 columns and 2,000 cells in total.",
  "知道了": "Got it",
  "位置": "Cell",
  "文字": "Text",
  "回车换行。保存后可用「撤销」恢复原文。": "Press Enter for a new line. Undo restores the previous text after saving.",
  "取消": "Cancel",
  "保存": "Save"
};
let lxEnglish=typeof document!=='undefined' && firstLanguage()==='en';
export function lx(english,chinese) { return lxEnglish?english:chinese }
export function lxInstall(onChange) {
  const setters=[];
  function bind(value,put) {
    const key=value.trim();
    if (!Object.hasOwn(lxPage,key)) return;
    const target=value.replace(key,()=>lxPage[key]);
    setters.push(()=>put(lx(target,value)));
  }
  const tree=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  let node;
  while ((node=tree.nextNode())) {
    const ref=node;
    if (!ref.parentElement.closest('svg,script,style,code,pre,textarea,[contenteditable],.lx-languages'))
      bind(ref.data,v=>ref.data=v);
  }
  for (const el of document.querySelectorAll('[title],[aria-label],[placeholder],[alt],[label],[aria-description],[data-tip],[data-title]')) {
    for(const key of ['title','aria-label','placeholder','alt','label','aria-description','data-tip','data-title']) {
      if (el.hasAttribute(key)) bind(el.getAttribute(key),v=>el.setAttribute(key,v));
    }
  }
  function apply() {
    updateSwitch(lxEnglish);
    for(const set of setters) set();
  }
  apply();
  for (const id of ['en','zh']) {
    document.getElementById(id).addEventListener('click',()=>{
      if (lxEnglish===(id==='en')) return;
      lxEnglish=id==='en';
      rememberLanguage(lx('en','zh-CN'));
      apply();
      onChange();
    });
  }
}
