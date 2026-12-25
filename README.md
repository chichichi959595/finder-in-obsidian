# Finder Tab

Browse your vault in a tab that works like the list view of the macOS Finder: folders and files share one tree, and a folder expands in place when you click it.

[繁體中文](#繁體中文)

## Usage

Click the folder tree icon in the ribbon, or run the command **Open Finder Tab**.

| Action | How |
| --- | --- |
| Expand or collapse a folder | Click it, or press → / ← |
| Open a file | Double-click it, or press Enter. It opens in a new tab, or goes to the tab that already shows it |
| Move the selection | ↑ / ↓ |
| Sort | Click a column title: name, date modified, size or kind |
| Move a file or folder | Drag it onto another folder |
| Create, rename, delete or hide | Right-click |

Every tab remembers its open folders and sorting. Hidden folders can be shown again in the plugin settings.

The interface is in Traditional Chinese by default. To switch to English, open the plugin settings and change **語言 / Language**.

The plugin works on desktop only.

## Development

```
npm install
npm run check
npm run build
```

`npm run check` runs the checks of the Obsidian plugin review. CI runs them too, and publishes no release when they fail.

Copy `dist/main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/finder-tab/` in your vault.

## Credits

Based on [File Tree Alternative](https://github.com/ozntel/file-tree-alternative) by Ozan Tellioglu. Released under the [MIT License](LICENSE).

## 繁體中文

在 Obsidian 裡開一個像 macOS Finder 列表模式的分頁：資料夾和檔案在同一棵樹裡，點資料夾就在原地展開。

### 使用方式

點左側功能列的 Finder 圖示，或執行指令「新增 Finder 分頁」。

| 操作 | 方式 |
| --- | --- |
| 展開／收合資料夾 | 點一下資料夾，或按 → ／ ← |
| 打開檔案 | 點兩下，或按 Enter；開在新分頁，已經開著就切過去 |
| 移動選取 | ↑ ／ ↓ |
| 排序 | 點欄位標題（名稱、修改日期、大小、種類） |
| 移動檔案或資料夾 | 拖到另一個資料夾 |
| 新增、重新命名、刪除、隱藏資料夾 | 按右鍵 |

隱藏的資料夾可以在外掛設定裡取消隱藏。
