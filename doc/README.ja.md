最終更新: 2026-12-07

> [!NOTE]
> この README は [SKILL](https://github.com/agenvoy/skill-readme-generate) によって生成されました。<br>
> この skill の実装はすべて agent によって生成され、開発者は入出力の調整のみを行っています。

***

<p align="center">
<strong>MULTI-LANGUAGE DOCS SITES AUTO-GENERATED FROM YOUR SOURCE!</strong>
</p>

<p align="center">
<a href="../LICENSE"><img src="https://img.shields.io/github/license/agenvoy/skill-wiki-generate?include_prereleases&style=for-the-badge" alt="License"></a>
</p>

<p align="center">
<a href="../README.md">English</a> · <a href="./README.zh.md">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md">한국어</a>
</p>

***

> バイリンガルページ、API カバレッジ追跡、llms.txt 出力を備えた Python と Node.js 製の Agent Skill ドキュメントサイトジェネレーター

## 目次

- [機能](#機能)
- [アーキテクチャ](#アーキテクチャ)
- [ライセンス](#ライセンス)
- [Author](#author)

## 機能

> `/wiki-generate` · [ドキュメント](./doc.ja.md)

- **デプロイ可能な多言語ドキュメントサイト** — 各トピックを `LANGS` に応じて英語・中国語・日本語・韓国語の Markdown として生成し、`build.js` でサイドバー検索・言語ピッカー・`Updates` ページ・404 ページ付きの静的 HTML にコンパイルして Cloudflare Workers へデプロイできます。
- **/seo-optimize による SEO 値管理** — リサーチとキーワード選定は `/seo-optimize`（未導入時は自動 clone）が担当し、その結果を `seo.json`（質問形式の `titles` を含む）に書き込んでメタタグ、JSON-LD、sitemap、llms.txt を生成します。
- **API カバレッジと削除履歴の追跡** — `check_coverage.py` がドキュメント未記載の公開シンボルを検出し、タグを辿って削除されたシンボルが消えたバージョンを記録します。
- **執筆前のファイル全体読み込み** — アナライザーは読むべきファイルの索引としてのみ使い、各ページで対象ソースと `CLAUDE.md` を全文読み込むため、シグネチャだけでなく分岐や境界条件まで記述できます。
- **テンプレートバージョニングと自動修復** — 実行ごとに `TEMPLATE_VERSION` と CHANGELOG の破壊的変更に沿って既存サイトを整合させ、プロジェクト固有のカスタマイズは `reminders.md` に保持します。

## アーキテクチャ

> [完全なアーキテクチャ](./architecture.ja.md)

```mermaid
graph TB
    User[ユーザー] -->|/wiki-generate| SKILL[SKILL.md<br/>オーケストレーション]
    SKILL --> Analyze[analyze_project.py<br/>シンボル索引]
    SKILL --> Source[ソース / CLAUDE.md / README<br/>全文読み込み]
    SKILL --> Coverage[check_coverage.py<br/>API カバレッジ]
    Analyze --> Pages[pages/slug.md + slug.lang.md]
    Source --> Pages
    Coverage --> Pages
    Pages --> Build[build.js テンプレート]
    SEO["/seo-optimize<br/>調査と計画"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[wiki-worker/public<br/>HTML / sitemap / llms.txt / search.json]
```

## ライセンス

本プロジェクトは [MIT LICENSE](../LICENSE) の下でライセンスされています。

## Author

Just [open an issue](https://github.com/agenvoy/skill-wiki-generate/issues/new) to share an idea.

<a href="https://github.com/agenvoy/skill-wiki-generate/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=agenvoy/skill-wiki-generate&cache_bust=2026-12-07" alt="skill-wiki-generate contributors" />
</a>

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
