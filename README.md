# finder-in-obsidian

在 Obsidian 裡開一個像 macOS Finder 列表模式的分頁：資料夾和檔案在同一棵樹裡，點資料夾就在原地展開。

## 使用方式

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

## 開發

```
npm install
npm run build
```

把 `dist/main.js`、`manifest.json`、`styles.css` 放進 vault 的 `.obsidian/plugins/finder-in-obsidian/`。

## 來源

改寫自 Ozan Tellioglu 的 [File Tree Alternative](https://github.com/ozntel/file-tree-alternative)（MIT）。
