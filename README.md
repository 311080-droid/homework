# 純前端計算機 App

簡單說明：一個不使用任何框架、僅靠 HTML/CSS/JS 的計算機範例。

如何使用：

- 開啟 [index.html](index.html)（直接在瀏覽器開啟檔案）。
- 支援滑鼠點擊與鍵盤輸入（數字、運算子、Enter 計算、Backspace 刪除、Esc 清除）。

檔案：

- [index.html](index.html)
- [styles.css](styles.css)
- [script.js](script.js)
安全性說明：不要把密鑰直接提交到版本控制。

1. 請複製 `config.example.js` 為 `config.js`，並填入 `GAS_WEBHOOK_SECRET`。
2. 專案已在 `.gitignore` 中忽略 `config.js`。
3. 參考 `GAS_WRITE_TO_SHEET.md` 內的步驟設定 Apps Script 的 `WEBHOOK_SECRET`。

# homework