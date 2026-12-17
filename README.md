# FVTT Toolbox

pk123 的 Foundry VTT 模組與 Macro 繁體中文資源網站。

**網站：[https://pk991233.github.io/fvtt-toolbox/](https://pk991233.github.io/fvtt-toolbox/)**

## 內容與操作

- 7 個 Mods：功能、操作步驟、正式發布版本、相容性宣告與各版本的實測紀錄。
- 3 個 Macros：完整程式碼、一鍵複製、`.js` 下載與 GitHub 原始碼。
- 分類目錄、名稱／功能／版本搜尋、各項目的固定網址與手機排版。

每個項目最上方保留「AI 生成」標示，接著是下載、GitHub 與安裝操作，再開始功能介紹。Macro 本體放在介紹之前。

模組頁的「複製安裝連結」會複製 `module.json` 網址，可直接貼到 FVTT「附加模組 → 安裝模組 → Manifest URL」。所有安裝連結與其他下載按鈕放在同一區。瀏覽器不允許讀寫剪貼簿時，會選取網址並提示手動複製。

## 版本自動同步與 GitHub Pages

Pages 的 **Settings → Pages → Build and deployment → Source** 使用 **GitHub Actions**。

工作流程：`.github/workflows/sync-modules.yml`。

觸發方式：

1. 網站相關檔案推送到 `main` 時。
2. 每日 **台灣時間 08:17**（UTC 00:17）。GitHub 排程可能因負載延後。
3. 倉庫 Actions → **Sync module versions and publish website** → **Run workflow** 手動執行。

同一個工作流程執行同步測試、讀取各模組正式 Release、產生版本快照，再直接部署 Pages。部署產物內的 `data/modules.json` 是網站目前使用的資料；repo 中同名檔案是初始快照，不會每天自動產生提交。

### 自動更新什麼

- 最新正式 Release 的版本與發布日期。
- 安裝 manifest、ZIP 下載及 Release 網址。
- 發布 manifest 宣告的 Foundry／dnd5e 相容性。
- 最後成功核對、最近嘗試時間及同步狀態。

介紹、操作方式與世界實測結論維護在 `catalog.js`，**不由版號變動自動改寫**。每項測試保留實際對應的模組與環境版本；`manifest.verified` 也不等同此網站已完成實測。

### 來源與失敗處理

- 只採用正式 Release；不把草稿、預覽版或尚未發布的 `main` 版號列為正式發布。
- 核對 Release 的 manifest、模組 ID、版本與下載資料；ZIP 必須能連線並回傳 ZIP 檔頭。
- 安裝網址若指向超前版或當下不可用，改用已核對的 Release manifest，必要時使用固定版本網址並標示。
- 單一來源暫時失敗時，保留目前公開網站上最後成功的資料，顯示待重查與原核對時間。
- 若公開快照也無法讀取，且有來源失敗，阻擋此次部署，避免用舊初始快照覆蓋較新的網站。
- 網頁無法載入版本快照時，仍可讀介紹、使用 GitHub 與安裝連結；不虛構最新版號。

工作流程不需要個人 PAT。建置只使用 `contents: read`；Pages 部署使用 `pages: write` 與 `id-token: write`，不修改其他模組倉庫。

GitHub 對公開倉庫的排程有平台限制：**連續 60 天沒有倉庫活動時，scheduled workflow 可能被自動停用**，需要在 Actions 重新啟用。首頁顯示資料更新時間，超過 48 小時會提醒查看同步紀錄。參閱 [GitHub 官方 schedule 說明](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。

## 維護與驗證

需要 Node.js 24 或更新版本。網站本身沒有建置套件、外部字型或追蹤程式。

```sh
node --check app.js
node --check catalog.js
node --test tests/version-sync.test.mjs
node scripts/sync-modules.mjs
```

同步腳本預設先讀目前 Pages 快照，再核對 GitHub；可使用 `--output /absolute/path/modules.json` 指定檔案。初次建立且明確不要讀公開快照時，可使用 `--no-published-cache`。

本機預覽：

```sh
python -m http.server 8000
```

開啟 `http://localhost:8000/`。請透過 HTTP 預覽，因為瀏覽器通常不允許 `file://` 網頁讀取 JSON。

網站驗證範圍是目錄導覽、版本呈現、安裝 manifest／ZIP 可取得，以及剪貼簿／Macro 下載內容一致。**網站操作測試不等同重新在 Foundry 安裝或完成模組功能實測。** 各模組的世界測試結果及尚待補入的紀錄，請查看對應頁面。

## 檔案配置

| 檔案 | 用途 |
| --- | --- |
| `index.html`、`styles.css` | 頁面結構與響應式外觀 |
| `app.js` | 目錄、搜尋、頁面、版本資料與複製操作 |
| `catalog.js` | 人工維護的介紹、步驟、證據來源、測試狀態與 Macro 本體 |
| `data/modules.json` | 七個模組的初始發布快照，部署時重新核對 |
| `scripts/sync-modules.mjs` | GitHub 正式版本同步與可用性檢查 |
| `tests/version-sync.test.mjs` | 版本選擇、部分失敗與來源資料的回歸測試 |
| `.github/workflows/sync-modules.yml` | 自動同步及 Pages 部署 |
| `macros/*.js` | 三個可下載的 Script Macro |

更新 Macro 時，`catalog.js` 的 `code` 必須與對應下載檔完整一致。模組原始碼與 Release 均繼續保留在原本的獨立倉庫。
