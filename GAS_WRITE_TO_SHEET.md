# 使用 Google Apps Script 將前端計算結果寫入 Google 試算表

此文件說明如何建立 Google Apps Script (GAS) 後端，接收前端傳來的計算結果並寫入 Google 試算表，包含部署、範例程式碼與前端整合範例。

---

## 概要流程

- 在 Google Drive 建立一個 Google 試算表（Spreadsheet），記下試算表 ID。
- 建立一個 Apps Script 專案（可綁定在試算表或獨立），撰寫 `doPost(e)` 接收 JSON 並使用 `SpreadsheetApp` 寫入試算表。
- 在 Apps Script 中設定一組秘密金鑰（Script Properties）作為簡單驗證。
- 部署為 Web App，取得部署 URL。
- 前端在計算後以 `fetch` POST JSON 到 Web App URL，包含秘密金鑰、運算式與結果。

---

## 1) 建立試算表並取得 Spreadsheet ID

1. 前往 https://docs.google.com/spreadsheets/ 並建立新試算表。
2. 從瀏覽器網址列複製試算表 ID，格式為：

   https://docs.google.com/spreadsheets/d/<<SPREADSHEET_ID>>/edit

3. 建議在第一個工作表（Sheet1）加上表頭，例如：`Timestamp | Expression | Result | Meta`。

---

## 2) 建立 Apps Script 專案與範例程式碼

可在試算表選單：擴充功能 → Apps Script（綁定專案），或到 https://script.google.com/ 建立獨立專案。

在專案中貼上以下程式碼，並替換 `SPREADSHEET_ID`：

```javascript
// 建議把 SECRET 存在 Script Properties（請參閱下方設定步驟）
const SPREADSHEET_ID = 'REPLACE_WITH_SPREADSHEET_ID';

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const token = body.token || (e.parameter && e.parameter.token);

    // 簡單驗證
    const secret = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
    if (!secret || token !== secret) {
      return ContentService
        .createTextOutput(JSON.stringify({status:'error',message:'unauthorized'}))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const expression = body.expression || '';
    const result = body.result || '';
    const meta = body.meta || '';

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Sheet1') || ss.getSheets()[0];
    const now = new Date();
    sheet.appendRow([now.toISOString(), expression, result, meta]);

    return ContentService
      .createTextOutput(JSON.stringify({status:'ok'}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({status:'error',message: err.message}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

註：此範例使用 `PropertiesService` 取得名為 `WEBHOOK_SECRET` 的值作為驗證。

### 在 Apps Script 設定 Script Properties（放置秘密金鑰）

1. 在 Apps Script 編輯器左側選單選 `Project Settings`（或右上三個點 → `Project properties`）。
2. 找到 `Script properties`（或直接在程式碼用 `PropertiesService.getScriptProperties().setProperty('WEBHOOK_SECRET','your_secret')` 設定一次）。
3. 建議產生一個長且不易猜的金鑰（例如用密碼管理器或 `openssl rand -hex 16`）。

---

## 3) 部署為 Web App

1. 在 Apps Script 編輯器按右上角 `Deploy` → `New deployment`。
2. 部署類型選擇 **Web app**。
3. 設定 `Description`（可選）、`Execute as` 選 `Me`（以你帳號存取試算表）、`Who has access` 建議選「Anyone」或「Anyone with the link」（如果要允許無登入用戶 POST）。
4. 完成部署後，複製 `Web app URL`，範例：

   https://script.google.com/macros/s/DEPLOYMENT_ID/exec

注意：若選擇允許匿名存取，請務必使用上面提到的 `WEBHOOK_SECRET` 驗證，以防濫用。

---

## 4) 測試 Web App（curl 範例）

替換 `DEPLOYMENT_URL` 與 `YOUR_SECRET` 後執行：

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"token":"YOUR_SECRET","expression":"1+2","result":"3","meta":"test"}' \
  "https://script.google.com/macros/s/DEPLOYMENT_ID/exec"
```

回應應為 JSON，例如： `{"status":"ok"}`。

---

## 5) 前端整合範例（將計算結果送到 GAS）

在 `script.js` 的 `calculate()` 成功得到結果後，呼叫一個簡單的發送函式：

```javascript
function sendCalculationToGAS(expression, result){
  const url = 'https://script.google.com/macros/s/DEPLOYMENT_ID/exec';
  const payload = { token: 'YOUR_SECRET', expression, result, meta: navigator.userAgent };
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
  .then(r=>r.json())
  .then(json=>console.log('GAS response',json))
  .catch(err=>console.error('GAS send error',err));
}

// 範例：在原本的 calculate() 成功後加入
// sendCalculationToGAS(expr, exprResult);
```

推薦作法：使用本地 `config.js` 儲存部署 URL 與 secret，並把 `config.js` 加入 `.gitignore`。

1. 複製專案中的 `config.example.js` 為 `config.js`。
2. 在 `config.js` 中填入 `GAS_WEBHOOK_SECRET`（及 `GAS_DEPLOYMENT_URL` 如需覆寫）。
3. 你的前端會讀取 `window.CONFIG`（來自 `config.js`）以取得 secret，避免把密鑰寫進原始程式碼檔案。

若你想在本地開發時避免暴露 `YOUR_SECRET`，可在後端實作更複雜的驗證或透過代理伺服器保護金鑰。

---

## 6) 權限與安全建議

- 儘量不要將 Web App 設為完全公開且不驗證；若必須公開，務必使用 `WEBHOOK_SECRET`。
- 若後端需辨識使用者身分，請考慮使用 OAuth 或 Cloud Functions + IAM，而非公開 Web App。
- 在 Apps Script 中寫入試算表時，使用 `openById` 並限制 sheet 權限與存取範圍。
- 日誌或敏感資訊不要寫進試算表以免外洩。

---

## 7) 常見問題

- Q: 為何 `doPost` 收不到 body？
  - A: 確認 `Content-Type: application/json` 且在 Apps Script 中使用 `e.postData.contents` 解析 JSON。
- Q: 權限錯誤（403）？
  - A: 檢查部署時 `Who has access` 設定，且確認 `Execute as` 使用有存取試算表權限的帳戶。

---

## 範例完整流程小結

1. 建立試算表 → 取得 `SPREADSHEET_ID`。
2. 在 Apps Script 貼上 `doPost` 範例程式並把 `SPREADSHEET_ID` 放入程式。
3. 在 `Project Properties` 或程式中設定 `WEBHOOK_SECRET`。
4. Deploy → Web app → 設定公開存取。
5. 用 curl 或前端 `fetch` POST JSON（含 token）到 Web App URL。
6. 試算表會自動新增一列，含時間、運算式、結果與 metadata。

---

若要我直接把前端 `script.js` 加上呼叫 `sendCalculationToGAS()` 的程式碼（包含環境變數位置註記），或示範如何把 `WEBHOOK_SECRET` 存入 Apps Script 的 Project Properties，我可以幫你修改並示範。 
