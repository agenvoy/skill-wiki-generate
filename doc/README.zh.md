最後更新：2026-12-07

> [!NOTE]
> 此 README 由 [SKILL](https://github.com/agenvoy/skill-readme-generate) 生成。<br>
> 此 skill 的實作內容全由 agent 生成，開發者僅針對 input / output 進行調整。

***

<p align="center">
<strong>MULTI-LANGUAGE DOCS SITES AUTO-GENERATED FROM YOUR SOURCE!</strong>
</p>

<p align="center">
<a href="../LICENSE"><img src="https://img.shields.io/github/license/agenvoy/skill-wiki-generate?include_prereleases&style=for-the-badge" alt="License"></a>
</p>

<p align="center">
<a href="../README.md">English</a> · <strong>繁體中文</strong> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a>
</p>

***

> Python 與 Node.js Agent Skill 文件網站產生器，具備雙語頁面、API 覆蓋率追蹤與 llms.txt 輸出

## 目錄

- [功能特點](#功能特點)
- [架構](#架構)
- [授權](#授權)
- [Author](#author)

## 功能特點

> `/wiki-generate` · [完整文件](./doc.zh.md)

- **可部署的多語文件站** — 每個主題依 `LANGS` 產出英／中／日／韓 markdown，由 `build.js` 編譯為含側欄搜尋、語言選單、`Updates` 頁與 404 頁的靜態 HTML，可部署到 Cloudflare Workers。
- **SEO 值交給 /seo-optimize** — 研究與關鍵字由 `/seo-optimize` 負責（未安裝自動 clone），本 skill 依其結果寫入 `seo.json`（含問句式 `titles`），build 據此輸出 meta、JSON-LD、sitemap 與 llms.txt。
- **API 覆蓋率與移除紀錄** — `check_coverage.py` 找出文件漏寫的公開符號，並沿 tag 標出每個已移除符號的移除版本。
- **完整讀檔才下筆** — analyzer 只當作「該讀哪些檔」的索引，每頁都要讀完對應原始碼與 `CLAUDE.md`，文件寫得出分支與邊界而不只是簽章。
- **範本版號與自動修復** — 每次執行依 `TEMPLATE_VERSION` 與 CHANGELOG「破壞性變更」對齊既有站台，專案專屬客製記在 `reminders.md`，重新複製範本也不會遺失。

## 架構

> [完整架構](./architecture.zh.md)

```mermaid
graph TB
    User[使用者] -->|/wiki-generate| SKILL[SKILL.md<br/>流程協調]
    SKILL --> Analyze[analyze_project.py<br/>符號索引]
    SKILL --> Source[原始碼 / CLAUDE.md / README<br/>完整讀取]
    SKILL --> Coverage[check_coverage.py<br/>API 覆蓋率]
    Analyze --> Pages[pages/slug.md + slug.lang.md]
    Source --> Pages
    Coverage --> Pages
    Pages --> Build[build.js 範本]
    SEO["/seo-optimize<br/>研究與規劃"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[wiki-worker/public<br/>HTML / sitemap / llms.txt / search.json]
```

## 授權

本專案採用 [MIT LICENSE](../LICENSE)。

## Author

Just [open an issue](https://github.com/agenvoy/skill-wiki-generate/issues/new) to share an idea.

<a href="https://github.com/agenvoy/skill-wiki-generate/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=agenvoy/skill-wiki-generate&cache_bust=2026-12-07" alt="skill-wiki-generate contributors" />
</a>

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
