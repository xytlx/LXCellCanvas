# LXCellCanvas

**0.2.1**  In the offline page, press **Alt + /** to find a button or field. Enter moves focus without activating it. Esc returns to your work. Keyboard focus is easier to see and the page respects reduced motion.


Turn copied spreadsheet cells into editable whiteboard shapes.

[**Download LXCellCanvas.html**](https://github.com/xytlx/LXCellCanvas/releases/latest/download/LXCellCanvas.html) · [All downloads](https://github.com/xytlx/LXCellCanvas/releases/latest) · [Chinese guide](README.zh-CN.md)

![The LXCellCanvas workspace using demonstration data](docs/preview.png)

## Getting started

Save **LXCellCanvas.html** and open it in a recent desktop version of Edge or Chrome. The source ZIP is for developers. The interface starts in English. Switch to Simplified Chinese in the app. If local preference storage is unavailable, the switch works for the current session.

1. Start with the sample, or paste a range from a spreadsheet with **Ctrl + V**. Plain text uses tabs for columns. Rich text can preserve merged cells.
2. Pick colors, adjust the headers and select a single column or row to change its size. Click a cell to edit it. **Undo** restores the last import, edit or clear.
3. Choose **Save board** for a file you can edit in Excalidraw, or **Save SVG** for an illustration. If clipboard access is allowed, **Copy to Excalidraw** places shapes and text on the clipboard.

Paste up to 300 rows, 60 columns and 2,000 cells in total. The table lives in memory. Save the result before closing the page. Formulas are never evaluated.

## Verification and support

The latest release provides the downloadable files and SHA256SUMS.txt. Keep the old version and export important data before upgrading. Check the new copy before retiring the previous one. For bug reports, include a small synthetic example and the app version. Never post private files or credentials.

[Build and test](docs/verification.md) · [Release notes](CHANGELOG.md) · [Rights and credits](RIGHTS.md) · [MIT license](LICENSE)
