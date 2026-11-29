# wiki-generate - 技術文件

最後更新：2026-11-30

> 返回 [README](./README.zh.md)

## 前置需求

- 可載入 `SKILL.md` skill 並執行 shell 指令的 agent harness
- Python 3.10 或更高版本（執行 `setup_config.py`、`analyze_project.py`、`check_coverage.py`）
- Node.js 與 npm（在目標專案編譯文件站、同步版本紀錄與 NanoMD、送出 IndexNow）
- Git；目標專案根目錄必須有 `README.md`
- Go 工具鏈（目標為 Go 專案時，`check_coverage.py` 以 `go doc -all` 取得公開符號）
- `seo-optimize` skill（必要；不存在時自動從 `https://github.com/agenvoy/skill-seo-optimize` clone，clone 失敗即停止）
- macOS `sips`（把作者頭像轉成 192x192 favicon）
- Cloudflare 帳號（部署時使用）
- `GITHUB_TOKEN`（選用；提高 GitHub API 速率上限，私有 repo 必須設）

## 安裝

`<skills-dir>` 為所用 harness 掃描的 skill 目錄。

### 從 GitHub 複製

```bash
git clone https://github.com/agenvoy/skill-wiki-generate.git \
    <skills-dir>/wiki-generate
```

### 確認安裝

```bash
ls <skills-dir>/wiki-generate/SKILL.md
ls <skills-dir>/wiki-generate/references/templates/build.js
```

安裝完成後，於 harness 中以 `/wiki-generate` 呼叫即可。

## 設定

### 作者設定（與 readme-generate 共用）

作者資訊存放於 `~/.skill-readme-generate.json`，已設定過 readme-generate 即可直接沿用；缺失時 agent 會向使用者詢問四個必填欄位並寫入。

```bash
python3 <skills-dir>/wiki-generate/scripts/setup_config.py check
```

| 欄位 | 用途 |
|------|------|
| `author_name` | 英文頁署名列與 `meta author`（英文名在前、中文名放括號，如 `Jane Doe (王小明)`） |
| `author_name_zh` | 中文頁署名列與 `meta author`（中文名在前）；沒有時中文頁沿用 `author_name` |
| `author_email` | 聯絡資訊 |
| `author_url` | 平台個人頁；`same_as` 沒有個人網站時才作為署名列作者連結 |
| `github_owner` | 預設 `{owner}`、署名列作者帳號、favicon 頭像來源 |
| `same_as` | Person `sameAs` 必含清單；其中的個人網站作為署名列作者連結 |

### 站台設定（每個專案首次生成）

存放於 skill 層，依專案根目錄絕對路徑的 sha256 前 16 碼分資料夾，不寫入專案目錄：

```bash
PROJECT_HASH=$(printf %s "$(cd <project_root> && pwd -P)" | shasum -a 256 | cut -c1-16)
<skills-dir>/wiki-generate/.doc/$PROJECT_HASH/config.json
```

| 欄位 | 用途 | 預設 |
|------|------|------|
| `site_name` | 站名（title 尾綴、署名列、`og:site_name`、llms.txt 標題）；只寫專案名，不含 `{owner}/` | `{repo}` |
| `domain` | 正式網域（canonical、sitemap、llms.txt），不含結尾斜線 | 從 `wrangler.toml` 或 repo homepage 推得，推不出就詢問 |
| `gtag_id` | Google Analytics ID | 空字串（不注入） |
| `zh_only` | 站台只有繁中時為 `true`，重新複製範本時依此填回 `ZH_ONLY` | 不設 |
| `project_path`／`repo` | 反查 hash 對應的專案；專案搬移後依 `repo` 找回舊資料夾 | 自動寫入 |
| `relations` | 使用者指定的專案關聯，寫進指定頁的內文 | 不設 |

同資料夾的 `reminders.md` 記錄專案專屬客製（目的、`seo.json` 欄位與要加的程式碼）；每次複製範本後逐項套回。舊版存在專案內的 `wiki-worker/.doc/seo/config.json` 會在首次執行時搬過來並刪除。

### SEO 值（`wiki-worker/seo.json`）

title、description、keywords、Person／Organization、OG 圖、favicon、`x-default`、AI 使用偏好等值不在站台設定，由 Step 8 依 `/seo-optimize` 當次結果寫入 `seo.json`（欄位與規則見 `references/seo_contract.md`）。沒有 `seo.json` 時 build 只輸出內容頁，不產生 meta、JSON-LD、sitemap、robots.txt、llms.txt，不可部署。

### 環境變數

| 變數 | 必要 | 說明 |
|------|------|------|
| `GITHUB_TOKEN` | 否 | `sync-tags.js` 帶 `Authorization: Bearer`；匿名上限 60 req/h，私有 repo 必須設 |

## 使用方式

### 基本用法

```bash
/wiki-generate
```

於目標專案根目錄執行：

1. 載入作者設定；首次生成詢問站台設定
2. 執行 `check_coverage.py`，找出文件缺漏與已移除的公開符號
3. 以 `analyze_project.py` 取得符號索引，再完整讀取每頁對應的原始碼與 `CLAUDE.md`
4. 推導頁面集合（一頁一個主題，頁數不設上限）；首次生成複製範本，非首次依版號對齊範本並比對 CHANGELOG
5. 撰寫 `pages/home.md`（鏡像 README）與各主題頁的英中成對檔
6. 同步 GitHub Releases 與 NanoMD 版本、取得作者頭像 favicon、編譯 HTML
7. 執行 `/seo-optimize`，依其結果寫入 `seo.json` 後重新編譯並跑契約檢查

### 首次生成後部署

```bash
cd wiki-worker
npm install
npm run dev
npm run deploy
```

`npm run deploy` 會在部署前產生 IndexNow key 檔，部署後只送出內容有變動的 URL。

### 只刷新部分頁面

```bash
/wiki-generate --only home,configuration
```

未指定的頁面不讀不寫，也不同步版本紀錄；新頁或頁面主題有變時仍執行 `/seo-optimize` 補該頁的 description／keywords。

### 自訂頁面集合

```bash
/wiki-generate --pages getting-started,api-reference,faq
```

### 覆蓋儲存庫路徑

```bash
/wiki-generate github.com/foo/bar
```

### 手動操作目標專案的文件站

```bash
python3 <skills-dir>/wiki-generate/scripts/check_coverage.py . \
    --write-symbols wiki-worker/public/docs/symbols.json
cd wiki-worker
node sync-tags.js
node sync-nanomd.js
node build.js
```

`check_coverage.py` 有缺漏時 exit 1 並輸出 `missing`／`removed`／`undocumented_removals`。`build.js` 每行輸出 `OK: ...`；出現 `SKIP: <slug>.md not found` 代表 NAV 宣告的頁面缺少 md 檔。

### 從舊範本（< 7.0.0）遷移 SEO 值

```bash
node <skills-dir>/wiki-generate/scripts/migrate_seo_json.js wiki-worker/build.js wiki-worker/seo.json
```

在重新複製範本前執行，把舊 `build.js` 裡的 SEO 常數與 `DESCRIPTIONS`／`KEYWORDS` 原值搬進 `seo.json`。

## 設定參考

### 指令參數

| 參數 | 格式 | 說明 |
|------|------|------|
| `REPO_PATH` | `github.com/{owner}/{repo}` | 覆蓋預設 owner／repo |
| `--only <pages>` | 逗號分隔 slug | 僅重生成指定頁 |
| `--pages <list>` | 逗號分隔 slug | 覆蓋自動推導的頁面集合 |

參數順序無關。

### 預設頁面集

| 頁 | slug | 觸發條件 |
|----|------|----------|
| Home | `home` | 永遠（鏡像 `README.md`） |
| Getting Started | `getting-started` | 永遠 |
| Architecture | `architecture` | 有 `doc/architecture.md` 或 `CLAUDE.md` 描述模組關係；只放一張概覽圖 |
| Core Concepts | `core-concepts` | 非 trivial 專案 |
| Configuration | `configuration` | 有 `.env.example` 或多處讀取環境變數 |
| CLI Reference | `cli-reference` | 有指令派發或可執行的 make target |
| API Reference | `api-reference` | 函式庫專案 |

`CLAUDE.md` 中 50 行以上的子系統段落另外推導為專屬頁面。英文原始檔超過約 6 KB 且段落描述不同功能時才拆成子頁，非首次生成拆頁前先詢問。slug 一律 lowercase-kebab-case，ZH 版加 `.zh` 中綴。

### 已上線頁面的拆分、改名與移除

`public/docs/dates.json` 有紀錄的頁面都已上線，變動前一律詢問使用者：

| 決定 | 寫入 | 線上行為 |
|------|------|----------|
| 拆頁、改名、併入 | `redirects.json` 加 `"/舊": "/新"`（EN、ZH 各一條） | `worker.js` 回 301 |
| 移除 | `removed.json` 加 `"/slug"`、`"/zh/slug"` | 回 404 頁（狀態碼 404） |

已上線網址不在現有頁面、`redirects.json`、`removed.json` 任一處時，`build.js` 以 `[Conflict]` 中止並列出網址。

### API 覆蓋率（`check_coverage.py`）

| 輸出欄位 | 意義 |
|----------|------|
| `missing` | 程式碼有、文件沒寫的公開符號 |
| `removed` | 文件提到、程式碼已不存在的識別字，附 `removed_in` |
| `undocumented_removals` | 沿 tag 比對出的歷史移除符號，文件尚無移除紀錄（僅 Go） |

Go 專案以 `go doc -all` 取得符號，其他語言改用 `analyze_project.py`。移除紀錄以 `Removed in`／`移除於` 標記，腳本以這兩個關鍵字辨識。

### 範本內建的頁面行為

| 行為 | 說明 |
|------|------|
| 側欄搜尋 | 側欄頂部輸入框（版本頁除外）；focus 時載入該語言的 `search.json`，比對頁名、分組、description、keywords 與 `##`／`###` 標題，空白分隔的詞須全部命中；Esc 清空、Enter 開啟第一個結果 |
| 上一篇／下一篇 | 依 NAV 順序、只連到該語言有 md 檔的頁，顯示在署名列前（404、版本頁除外） |
| 側欄定位 | 載入時把當前頁捲到側欄中央，不連帶捲動整頁 |
| 語言切換 | 右下角 `lang-fab`；`ZH_ONLY` 站與版本頁不顯示 |
| 最後更新日期 | h1 下方，取內容雜湊變動的日期，與 JSON-LD、sitemap `lastmod` 同值 |
| 即時範例 | 前端套件的 ` ```demo ` fence 在程式碼下方以 iframe 預覽並顯示 console log |
| 版本紀錄 | `/released/` 依 minor 分組，單版本頁 `noindex, follow`、不列入 sitemap |
| 404 頁 | 含專案介紹與文件導覽，`noindex` |

每頁載入 NanoMD（版本由 `nanomd/version.json` 決定）與 QuickUI 1.0.0。

### 輸出結構

| 路徑 | 來源 | 可手動編輯 |
|------|------|------------|
| `wiki-worker/public/docs/pages/*.md` | skill 生成 | 是（唯一來源） |
| `wiki-worker/seo.json` | Step 8 依 `/seo-optimize` 結果寫入 | 由 skill 維護 |
| `wiki-worker/redirects.json`、`removed.json` | 經使用者同意後寫入 | 由 skill 維護 |
| `wiki-worker/public/docs/tags/*.md`、`manifest.json` | `sync-tags.js` | 否 |
| `wiki-worker/public/docs/symbols.json` | `check_coverage.py --write-symbols` | 否 |
| `wiki-worker/public/docs/dates.json` | `build.js`（每頁內容雜湊與日期） | 否，刪除會重置所有日期 |
| `wiki-worker/nanomd/version.json`、`parser.css` | `sync-nanomd.js` | 否 |
| `wiki-worker/public/*.html`、`zh/*.html`、`released/*.html`、`404.html` | `build.js` | 否 |
| `wiki-worker/public/sitemap.xml`、`robots.txt`、`_headers`、`llms.txt`、`llms-full.txt` | `build.js`（需 `seo.json`） | 否 |
| `wiki-worker/public/search.json`、`zh/search.json` | `build.js` | 否 |
| `wiki-worker/public/favicon.png` | 作者頭像（GitHub > X > 個人網站）轉成 192x192 PNG | 否 |
| `wiki-worker/public/docs.css`、`demo.js` | 每次生成從範本整檔覆蓋（`demo.js` 僅前端套件） | 否 |
| `wiki-worker/build.js`、`sync-tags.js`、`sync-nanomd.js`、`indexnow.js`、`worker.js`、`package.json`、`wrangler.toml`、`.gitignore` | 從範本複製 | 之後只更新 NAV 等頁面資料；範本版號落後時整份對齊 |

### npm 指令（`wiki-worker/package.json`）

| 指令 | 行為 |
|------|------|
| `npm run build` | `node build.js` |
| `npm run sync-tags` | `node sync-tags.js` |
| `npm run sync-nanomd` | `node sync-nanomd.js`：記錄 NanoMD 最新版、下載該版 `parser.css`、安裝同版本 |
| `npm run dev` | 編譯後 `wrangler dev` |
| `npm run deploy` | 編譯、產生 IndexNow key、`wrangler deploy`，再送出有變動的 URL |

### 範本版號與 CHANGELOG

| 項目 | 規則 |
|------|------|
| `TEMPLATE_VERSION`（`references/templates/build.js`） | 判斷專案範本是否落後；專案版號較低或缺少時重新複製範本，再放回 NAV 頁面資料與 `reminders.md` 的客製 |
| `references/templates/CHANGELOG.md` | 只記錄需要專案端處理的破壞性變更；每次非首次生成都逐項比對，版號相同也比對（`SKILL.md` 的規範變更不升版號） |
| 維護 | 改到 `references/templates/` 升版號；改 `SKILL.md`、`scripts/` 或 `references/` 任一處都要更新 CHANGELOG 日期，需專案端處理者寫入「破壞性變更」 |

### SEO／AEO（Step 8）

| 狀態 | 行為 |
|------|------|
| 已安裝 `seo-optimize` | 編譯後推出舊網址清單，執行 `/seo-optimize <project_root>`（`wiki-worker/` 只列入規劃、不修改） |
| 未安裝 | 自動 `git clone --depth 1` 後執行 |
| clone 失敗 | 停止並回報 `[Unavailable] seo-optimize: ...`；沒有 SEO 產物的站不可部署 |

`/seo-optimize` 完成後，依 `references/seo_contract.md` 的「套用位置」寫入：SEO 值進 `seo.json`、內容修正進 `pages/*.md`、範本層級的新規格進 `references/templates/` 並升版，再重新編譯並跑「套用後檢查」。

範本內建輸出：title 固定為 `{章節名稱} | {site_name}`／`{章節名稱}｜{site_name}`、canonical 與 `en`／`zh-Hant-TW` hreflang、OG／Twitter、每頁恰一個 h1、JSON-LD（Person、WebSite、選用 Organization；首頁 `SoftwareSourceCode`、其餘 `TechArticle`）、內容雜湊決定的日期、robots.txt、sitemap、`_headers`、llms.txt（含 `## Symbols`）與每頁 Markdown 版、可見署名列。
