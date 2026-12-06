# wiki-generate - 架構

最後更新：2026-12-07

> 返回 [README](./README.zh.md)

## 概覽

```mermaid
graph TB
    User[使用者呼叫 /wiki-generate] --> Skill[SKILL.md<br/>流程協調]
    Skill --> Config[setup_config.py<br/>作者設定]
    Config --> Author[~/.skill-readme-generate.json]
    Skill --> SiteCfg[.doc/專案路徑 hash/<br/>config.json + reminders.md]
    Skill --> Coverage[check_coverage.py<br/>覆蓋率與移除紀錄]
    Skill --> Analyze[analyze_project.py<br/>符號索引]
    Skill --> Read[完整讀取<br/>原始碼 / CLAUDE.md / README]
    Coverage --> Derive[推導頁面集合]
    Analyze --> Derive
    Read --> Derive
    Derive --> Pages[public/docs/pages<br/>slug.md + slug.lang.md]
    Templates[references/templates<br/>build.js / worker.js / docs.css / demo.js] --> Worker[wiki-worker/]
    Pages --> Build[node build.js]
    Worker --> Build
    Sync[sync-tags.js / sync-nanomd.js] --> Build
    SEO["/seo-optimize<br/>研究與規劃"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[public/*.html / lang / released / updates / 404<br/>sitemap / robots / llms.txt / search.json]
    Site --> Check[套用後檢查]
```

## Module: SKILL.md（流程協調）

定義參數、各步驟規則、驗證清單與禁止行為；腳本與範本路徑以 `{skill_dir}` 表示，依實際載入位置代入。

```mermaid
graph TB
    subgraph Workflow[SKILL.md 工作流程]
        W0[0 作者與站台設定] --> W05[0.5 覆蓋率檢查]
        W05 --> W1[1 解析參數]
        W1 --> W2[2 符號索引]
        W2 --> W3[3 完整讀檔]
        W3 --> W4[4 推導頁面]
        W4 --> W5[5 複製或對齊範本<br/>比對 CHANGELOG]
        W5 --> W6[6 Home 鏡像 README]
        W6 --> W7[7 主題頁多語生成]
        W7 --> W8[8 靜默修正]
        W8 --> W9[9 同步版本與 NanoMD]
        W9 --> W95[9.5 作者頭像 favicon]
        W95 --> W10[10 編譯]
        W10 --> W11[11 /seo-optimize → seo.json]
        W11 --> W12[12 檢查清單]
    end
```

## Module: 設定（Step 0）

```mermaid
graph TB
    subgraph Setup[Step 0]
        A1[setup_config.py check] -->|exit 0| A2[載入作者設定]
        A1 -->|exit 1| A3[詢問四欄位]
        A3 --> A4[setup_config.py write]
        A4 --> A2
        A2 --> H[計算專案路徑 sha256 前 16 碼]
        H --> B1{.doc/hash/config.json?}
        B1 -->|存在且完整| B2[載入並複述]
        B1 -->|有舊檔 wiki-worker/.doc/seo/config.json| B3[搬遷後刪除舊檔]
        B1 -->|以 repo 找到舊 hash 資料夾| B4[改名為新 hash]
        B1 -->|缺檔或缺欄位| B5[詢問 site_name / domain / gtag_id / langs]
        B3 --> B2
        B4 --> B2
        B5 --> B2
    end
```

## Module: 覆蓋率（Step 1.4）

```mermaid
graph TB
    subgraph Coverage[check_coverage.py]
        V1[git fetch --tags] --> V2{go.mod?}
        V2 -->|是| V3[go doc -all<br/>公開符號]
        V2 -->|否| V4[analyze_project.py<br/>公開符號]
        V3 --> V5[比對根語言 pages/*.md]
        V4 --> V5
        V5 --> V6[missing<br/>程式碼有、文件沒寫]
        V5 --> V7[removed<br/>文件有、程式碼沒有 + removed_in]
        V3 --> V8[沿 tag 逐版比對<br/>undocumented_removals]
        V5 --> V9[--write-symbols<br/>symbols.json]
    end
    V6 --> Fix[補功能說明到主題頁]
    V7 --> Removed[移到已移除 API 頁<br/>標 Removed in／移除於]
    V8 --> Removed
```

## Module: 內容生成（Step 1、2、4、5）

```mermaid
graph TB
    subgraph Content[內容生成]
        C1[analyze_project.py] --> C2[決定每頁必讀檔]
        C2 --> C3[完整讀取原始碼<br/>CLAUDE.md / doc / .env.example]
        C3 --> C4[預設頁面集<br/>+ CLAUDE.md 子系統段落]
        C4 --> C5{--pages?}
        C5 -->|是| C6[使用指定頁面集]
        C5 -->|否| C7[自動推導<br/>一頁一主題]
        C7 --> C71{已上線頁要拆分／改名／移除?}
        C71 -->|是| C72[詢問使用者<br/>redirects.json / removed.json]
        C71 -->|否| C8
        C72 --> C8
        C6 --> C8[Home：鏡像 README 並去通知與語言列<br/>本地圖片複製至 assets/]
        C8 --> C9[主題頁：ZH 先寫、EN 翻譯、JA／KO 譯自 EN<br/>版本敘述集中頁尾；前端套件寫 demo fence]
        C9 --> C10[對照 code 靜默修正]
    end
```

## Module: 範本與編譯（Step 3）

```mermaid
graph TB
    subgraph Scaffold[Step 3.1 範本]
        S1{build.js 存在?} -->|否| S2[複製範本<br/>替換站台 placeholder]
        S1 -->|是| S3{TEMPLATE_VERSION 相同?}
        S3 -->|是| S4[只更新 NAV 頁面資料]
        S3 -->|否| S5[重新複製範本<br/>放回 NAV 與站台值<br/>套回 reminders.md 客製]
        S4 --> S7[逐項比對 CHANGELOG<br/>破壞性變更]
        S5 --> S7
        S2 --> S6[docs.css／demo.js 整檔覆蓋]
        S7 --> S6
    end
    subgraph Release[Step 3.2 版本與相依]
        R1[sync-tags.js] --> R2[GitHub Releases API<br/>GITHUB_TOKEN 或 gh auth token]
        R2 --> R3[public/docs/tags/*.md<br/>+ manifest.json]
        N1[sync-nanomd.js] --> N2[nanomd/version.json<br/>+ parser.css]
        F1[作者頭像<br/>GitHub > X > 個人網站] --> F2[favicon.png 192x192]
    end
    subgraph Compile[Step 3.3 編譯]
        B1[build.js] --> B2[依 LANGS 輸出各語言 HTML<br/>+ 每頁 Markdown 版 + updates]
        B1 --> B3[released/ 版本頁 noindex<br/>各語言 404 頁]
        B1 --> B6[各語言 search.json]
        B1 --> B5[dates.json<br/>純 Markdown 雜湊決定日期]
        B1 --> B7{seo.json?}
        B7 -->|有| B4[meta / 問句 titles / JSON-LD<br/>sitemap / robots / _headers / llms.txt]
        B7 -->|無| B8[只輸出內容頁]
    end
    S6 --> B1
    R3 --> B1
    N2 --> B1
    F2 --> B1
```

## Module: 頁面執行期（範本內建）

```mermaid
graph TB
    subgraph Page[每個文件頁]
        P1[側欄搜尋框] -->|focus| P2[fetch 該語言 search.json]
        P2 --> P3[多詞全部命中才顯示<br/>整組無結果時隱藏分組]
        P4[revealNav<br/>當前頁捲到側欄中央]
        P5[上一篇／下一篇<br/>依 NAV 與該語言 md 檔]
        P9[header .lang-picker<br/>切換多語頁面或首頁]
        P6[NanoMD parser.js<br/>Init + Refresh]
        P7[demo.js<br/>iframe 即時預覽]
        P8[QuickUI 1.0.0]
    end
    subgraph Worker[worker.js]
        K1{redirects.json 命中?} -->|是| K2[301 並保留 query string]
        K1 -->|否| K3[ASSETS]
        K3 -->|307／308| K4[改為 301]
        K3 -->|404| K5[依語言前綴回 404 頁<br/>狀態碼 404]
    end
```

## Module: SEO／AEO（Step 8）

```mermaid
graph TB
    subgraph SEO[Step 8]
        E1[編譯一次] --> E2[git log 推舊網址<br/>legacy 清單]
        E2 --> E3{seo-optimize 存在?}
        E3 -->|否| E4[git clone --depth 1]
        E4 -->|失敗| E9[停止<br/>Unavailable]
        E4 -->|成功| E5
        E3 -->|是| E5["/seo-optimize project_root<br/>wiki-worker/ 只列規劃"]
        E5 --> E6[依 seo_contract.md 套用<br/>seo.json / pages / redirects / 範本]
        E6 --> E7[重新編譯]
        E7 --> E8[套用後檢查]
    end
```

## 資料流

```mermaid
sequenceDiagram
    participant User as 使用者
    participant Agent as Agent Harness
    participant Skill as SKILL.md
    participant Src as 目標專案
    participant Worker as wiki-worker/
    participant SEO as /seo-optimize

    User->>Agent: /wiki-generate [args]
    Agent->>Skill: 載入 skill 定義
    Skill->>Skill: setup_config.py check / .doc/hash/config.json
    Skill->>Src: check_coverage.py
    Skill->>Src: analyze_project.py
    Skill->>Src: 完整讀取每頁必讀檔
    Skill->>Worker: 複製或對齊範本、比對 CHANGELOG
    Skill->>Worker: 寫入 pages/*.md 與譯本
    opt 完整生成
        Worker->>Worker: sync-tags.js 抓 GitHub Releases
    end
    Worker->>Worker: sync-nanomd.js（版本落後時）
    Skill->>Worker: node build.js
    Skill->>SEO: /seo-optimize project_root
    SEO-->>Skill: config / plan / applied
    Skill->>Worker: 寫入 seo.json 與修正項
    Skill->>Worker: node build.js
    Skill->>Worker: 套用後檢查
    Skill-->>User: 頁面清單、覆蓋率結果、待辦
```

## `--only` 狀態機

```mermaid
stateDiagram-v2
    [*] --> Parse
    Parse --> Full: 無 --only
    Parse --> Partial: 有 --only
    Full --> WriteAll: 寫入全部頁面
    WriteAll --> SyncTags
    SyncTags --> Compile
    Compile --> SeoOptimize
    SeoOptimize --> Recompile
    Recompile --> Verify
    Partial --> WriteSome: 只寫指定頁，其他不讀不寫
    WriteSome --> CompilePartial: 跳過版本同步
    CompilePartial --> SeoOptimize: 新頁或主題有變
    CompilePartial --> Verify: 其餘
    Verify --> [*]
```

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
