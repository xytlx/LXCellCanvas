> 以下为 0.1.0 版的历史记录，保留当时的项目名、文件名与测试范围。新版请参阅[使用说明](../README.md)和[权利说明](../RIGHTS.md)。

# TableBridge 0.1.0 测试记录

2026-12-21，Windows 本地验收。Node.js 24.22.3、Playwright 1.62.1、无头 Edge 159.0.4402.72。浏览器使用一次性配置，测试输入均为虚构内容。以下区分真实程序、模拟事件和未测部分。

## 实际结果

| 环节 | 操作和结论 |
| --- | --- |
| 核心转换 | `tests/core.test.mjs` 共 16 项通过。涵盖 BOM、回车换行、汉字、空格、尾空列、引号与制表符、公式字符串、日期、金额、组合字符、跨行占位和补空、超限和重叠、文字坐标、长文本与 SVG 转义。 |
| 离线页面 | `tests/browser.cjs` 以 `file:` 直接打开单文件。10 组 TSV 加长中文、Office 空格、60 列宽表、跨行跨列的富文本、错误恢复等场景通过。文件通过真实浏览器下载事件取得，核对了场景 JSON 和 SVG 中的矩形与文字。 |
| 输入隔离 | 测试 HTML 含脚本、样式导入、外部图片、框架、SVG 事件、链接、隐藏文字以及公式属性。页面没有发起 HTTP(S) 请求，没有脚本执行迹象，SVG 不含这些活动内容。此结果只覆盖列出的样本。 |
| 误操作 | 空输入和跨度越界保留当前表，修正后能导入。可点击文字或键盘回车改字、取消、保存、清空再撤销、重置样式。模拟剪贴板权限被拒时，分别提示键盘粘贴和下载文件。 |
| 版面 | 测过宽度 320、375、768、1024、1280、1440 像素及 375 像素下根字号 200%。页面无横向溢出，宽表可在画布内滚动。另用离线页面检查器检查控件名称、首屏内容、请求和脚本错误。属于自动化走查，未做真人、触屏或读屏器测试。 |
| 原生 Excel 生成内容 | 独立启动本机 Excel 16.0 Build 17932，新建临时工作簿，使用 `PublishObjects` 的选区静态 HTML 输出。将生成的 HTML 送进浏览器合成粘贴事件。核对 5 行 × 3 列、13 个矩形、13 段文字、2 个合并格、换行、两个空格及 Excel 自己显示的求和结果 5。未调用系统剪贴板。 |
| 真实 Excalidraw | 本地运行官方 npm 包 `@excalidraw/excalidraw@0.18.1`、React / React DOM 18.3.1。使用 esbuild 0.25.11 仅为测试打包编辑器。13 个下载场景由官方 `loadFromBlob` 读取，再用 `serializeAsJSON` 保存并重新打开，同时用 `restoreElements` 重新测量。逐元素核对类型、文本、对齐和尺寸位置，容差 0.1 像素，均通过。 |
| 剪贴板互操作 | 拦截本页「复制到 Excalidraw」写出的文本，在独立的真实编辑器画布上投递合成 `ClipboardEvent`。内置示例得到 31 个矩形、31 段文字，扣除整体平移后坐标一致。实测双击首格文字并修改，元素总数仍为 62。 |

13 个场景分别为内置示例、双层合并表头、首尾与连续空格、中文、空格子、超长中文、形似公式的文本、拉丁字母与数字、单格换行、特殊符号、左对齐、右对齐和组合字符。样例和断言在 `tests/interop.cjs` 中。

**未覆盖的环节**　没有从 Excel 或 WPS 用真实系统剪贴板端到端粘贴，也没有实际覆盖系统剪贴板或取得读取授权。Excel 的静态 HTML 与剪贴板富文本可能不同。WPS 当时已有进程，未操作该程序。未测试线上白板、其他版本、其他操作系统及其他浏览器内核。

## 发现和复测

- Excel 以 `mso-spacerun:yes` 包裹不换行空格和普通空格。原先看起来相同，字符比较不一致。仅在这一标记内还原普通空格，原生 Excel 样本与普通不换行空格回归测试均通过。
- 最低自动缩放比例曾使超宽表无法一屏显示。现将主动「适应窗口」与默认可读比例分开，60 列样本已复测。
- 键盘回车原先会向新打开的编辑框再输入一个换行。现阻止该次按键的默认输入，核对编辑框文字无额外换行。
- 375 像素首屏曾隐藏本机处理提示。现保留简短「离线处理」提示，已复测可见。
- 对照 [excalidraw-table-maker 的转换源文件](https://github.com/aumirza/excalidraw-table-maker/blob/main/src/lib/table-utils.ts)。在隔离浏览器运行该文件的 HTML 解析与转换函数，同一 Excel 样本得到 6 行、16 个等宽框，包含 Excel 的隐藏补位行，前两行各 2 个等高框，没有表达跨行和跨列。结论仅对应这份源码和此样本。对照源文件 SHA-256 为 `dab0bcb6e77655b6ed9dbbcace3dc841fa2a3283e1fe6eabdd255edbca68b427`。
- 已核对 [Excalidraw JSON 文档](https://plus.excalidraw.com/docs/sdk/codebase/json-schema) 和[剪贴板实现](https://github.com/excalidraw/excalidraw/blob/master/packages/excalidraw/clipboard.ts)。使用 `excalidraw` 版本 2 场景以及 `excalidraw/clipboard` 元素数组，文字使用 Helvetica 编号 2，按目标库行高系数 1.15 计算。没有把编辑器打入成品。

## 如何复验

在源码根目录执行下列命令。前两条无需安装依赖。其余为开发测试，请在独立测试环境安装对应版本，使用 Edge 或设置 `TB_BROWSER` 为 Playwright 支持的 Chromium 通道。下面使用 PowerShell 和 npm。也可在 `.qa` 下用 pnpm 安装相同的测试依赖。

```powershell
node build.mjs --check
node --test tests/core.test.mjs
New-Item -ItemType Directory .qa -Force | Out-Null
$env:TEMP = $env:TMP = (Resolve-Path .qa).Path
$env:NODE_PATH = Join-Path $env:TEMP node_modules
npm install --prefix .qa --cache .qa/npm-cache --ignore-scripts --no-save playwright@1.62.1 esbuild@0.25.11 react@18.3.1 react-dom@18.3.1 '@excalidraw/excalidraw@0.18.1'
node tests/browser.cjs TableBridge.html
node tests/interop.cjs TableBridge.html
```

可选的 Excel 复验使用自己的临时空白簿。A1:A2 合并写「站点」，B1:C1 合并写「春季记录」，B2、C2 分别填「数量」「备注」。第 3 行为「北京」「2」「早晨」加单元格内换行再写「晴」。第 4 行为「南  京」（两个普通空格）、「3」「手动核对」。第 5 行为「总计」、B3 和 B4 的和、「完成」。选区 A1:C5 静态导出为 UTF-8 HTML 后运行 `node tests/excel.cjs TableBridge.html .qa/example.htm`。不需要读取自己的业务文件。

## 打包验收方法

1. 源码由本地 Git 提交通过 `git archive` 生成。检查 ZIP 文件列表，排除私有数据、依赖、临时目录、绝对路径、越界路径、链接和重名文件。
2. 将源码包解压到空目录，核对内外 HTML 字节，重跑构建一致性检查、单元测试和浏览器测试。成品直接通过本地文件地址单独验证，无需服务器。
3. 对照发布目录的 `SHA256SUMS.txt` 检查文件名、文件集及摘要。摘要只能验证文件一致性，不能证明签名或来源。
