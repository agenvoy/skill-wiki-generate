# wiki-generate - ドキュメント

最終更新: 2026-12-07

> [README](./README.ja.md) に戻る

## 前提条件

- `SKILL.md` スキルを読み込みシェルコマンドを実行できるエージェントハーネス
- Python 3.10 以上（`setup_config.py`、`analyze_project.py`、`check_coverage.py` の実行用）
- Node.js および npm（対象プロジェクトでのドキュメントサイトビルド、リリース履歴と NanoMD の同期、IndexNow 送信）
- Git（対象プロジェクトのルートに `README.md` が必須）
- Go ツールチェーン（Go プロジェクトの場合、`check_coverage.py` が `go doc -all` で公開シンボルを取得）
- `seo-optimize` スキル（必須。未導入時は `https://github.com/agenvoy/skill-seo-optimize` から自動 clone し、失敗した場合は停止）
- macOS `sips`（著者アバターを 192x192 の favicon に変換）
- Cloudflare アカウント（デプロイ用）
- `GITHUB_TOKEN` またはログイン済み `gh` CLI（任意。GitHub API レート制限の緩和用、プライベートリポジトリでは必須）

## インストール

`<skills-dir>` はハーネスがスキャンするスキルディレクトリです。

### GitHub からクローン

```bash
git clone https://github.com/agenvoy/skill-wiki-generate.git \
    <skills-dir>/wiki-generate
```

### インストールの確認

```bash
ls <skills-dir>/wiki-generate/SKILL.md
ls <skills-dir>/wiki-generate/references/templates/build.js
```

インストール後、ハーネス上で `/wiki-generate` から呼び出せます。

## 設定

### 著者設定（readme-generate と共有）

著者情報は `~/.skill-readme-generate.json` に保存されます。readme-generate が設定済みであればそのまま再利用され、未設定の場合はエージェントが 4 つの必須項目を質問して書き込みます。

```bash
python3 <skills-dir>/wiki-generate/scripts/setup_config.py check
```

| フィールド | 用途 |
|------------|------|
| `author_name` | 英語・韓国語ページの署名欄と `meta author`（英語名先、括弧内に中国語名、例: `Jane Doe (王小明)`） |
| `author_name_zh` | 中国語・日本語ページの署名欄と `meta author`（中国語名先）。未設定時は `author_name` を使用 |
| `author_email` | 連絡先メールアドレス |
| `author_url` | プラットフォームのプロフィール URL。`same_as` に個人サイトがない場合のみ署名リンクに使用 |
| `github_owner` | デフォルトの `{owner}`、署名欄のアカウント名、favicon アバターの取得元 |
| `same_as` | Person `sameAs` の必須リスト。含まれる個人サイトが署名欄の著者リンクになります |

### サイト設定（プロジェクト初回生成時）

プロジェクト内ではなくスキル層に保存され、プロジェクトルートの絶対パスの sha256 先頭 16 文字のフォルダで管理されます。

```bash
PROJECT_HASH=$(printf %s "$(cd <project_root> && pwd -P)" | shasum -a 256 | cut -c1-16)
<skills-dir>/wiki-generate/.doc/$PROJECT_HASH/config.json
```

| フィールド | 用途 | デフォルト |
|------------|------|------------|
| `site_name` | サイト名（タイトル接尾辞、署名欄、`og:site_name`、llms.txt 見出し）。`{owner}/` を含まないプロジェクト名のみ | `{repo}` |
| `domain` | 本番ドメイン（canonical、sitemap、llms.txt 用、末尾スラッシュなし） | `wrangler.toml` またはリポジトリの homepage から推定。推定できない場合は質問 |
| `gtag_id` | Google Analytics 測定 ID | 空文字列（未挿入） |
| `langs` | サイト言語配列（`build.js` の `LANGS` に設定、`en`、`zh`、`ja`、`ko` に対応） | 旧 `zh_only: true` → `["zh"]`、それ以外は `["en", "zh"]` |
| `project_path` / `repo` | ハッシュからプロジェクトを逆引き。移動後は `repo` で旧フォルダを検索 | 自動記録 |
| `relations` | ユーザー指定の他プロジェクトとの関連情報（指定ページの本文に出力） | 未設定 |

同フォルダの `reminders.md` にはプロジェクト固有のカスタマイズ（目的、`seo.json` フィールド、追加コード）が記録され、テンプレート再コピーのたびに復元されます。プロジェクト内の旧 `wiki-worker/.doc/seo/config.json` は初回実行時に移行後に削除されます。

### SEO 値（`wiki-worker/seo.json`）

`home_title`、`titles`、`descriptions`、`keywords`、Person / Organization（言語別 `name_<lang>` 含む）、OG 画像、favicon、`x-default`、AI 利用設定はサイト設定には含まれません。Step 8 で `/seo-optimize` の結果に基づき `seo.json` へ書き込まれます（仕様は `references/seo_contract.md` を参照）。`seo.json` がない場合、ビルドはコンテンツページのみを出力し、メタタグ、JSON-LD、sitemap、robots.txt、llms.txt は生成されずデプロイできません。

### 環境変数

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `GITHUB_TOKEN` | いいえ | `sync-tags.js` が `Authorization: Bearer` として送信。未設定時は `gh auth token` にフォールバックし、いずれもない場合は匿名リクエスト（60 req/h 上限、プライベートリポジトリは認証必須） |

## 使い方

### 基本

```bash
/wiki-generate
```

対象プロジェクトのルートで実行すると以下の流れで処理されます。

1. 著者設定を読み込み、初回生成時はサイト設定を質問
2. `check_coverage.py` を実行し、未記載および削除済みの公開シンボルを検出
3. `analyze_project.py` でシンボル索引を作成し、各ページに対応するソースコードと `CLAUDE.md` を全文読み込み
4. ページ構成を導出（1 トピック 1 ページ、ページ数上限なし）。初回はテンプレートをコピーし、2 回目以降はバージョン整合と CHANGELOG 確認を実施
5. `pages/home.md`（LLM 通知と言語バーを除いた README ミラー）および `LANGS` 各言語のトピックページを作成（ZH 先行、EN 翻訳、JA/KO は EN から翻訳）
6. GitHub Releases と NanoMD バージョンを同期し、著者アバターの favicon を取得して HTML をコンパイル
7. `/seo-optimize` を実行し、結果を `seo.json` に書き込んで再コンパイルおよびコントラクトチェックを実行

### 初回生成後のデプロイ

```bash
cd wiki-worker
npm install
npm run dev
npm run deploy
```

`npm run deploy` はビルド前に `node sync-tags.js` を実行し、デプロイ前に IndexNow キーファイルを生成して、デプロイ後は内容が変更された URL のみを送信します。

### 一部ページのみ再生成

```bash
/wiki-generate --only home,configuration
```

指定外のページは読み書きされず、リリース履歴の同期もスキップされます。新規ページやトピック変更時は `/seo-optimize` を実行して `titles`、description、keywords を補完します。

### カスタムページ構成

```bash
/wiki-generate --pages getting-started,api-reference,faq
```

### リポジトリパスを上書き

```bash
/wiki-generate github.com/foo/bar
```

### 対象プロジェクトのドキュメントサイトを手動操作

```bash
python3 <skills-dir>/wiki-generate/scripts/check_coverage.py . \
    --write-symbols wiki-worker/public/docs/symbols.json
cd wiki-worker
node sync-tags.js
node sync-nanomd.js
node build.js
```

`check_coverage.py` は不足があると exit 1 で終了し、`missing` / `removed` / `undocumented_removals` を出力します。`build.js` は各出力で `OK: ...` を表示し、`SKIP: <slug>.md not found` は NAV エントリに対応する Markdown がないことを示します。

### 旧テンプレートからの SEO 値と日付ハッシュの移行

```bash
# テンプレート < 7.0.0: build.js 内の SEO 定数を seo.json に移行
node <skills-dir>/wiki-generate/scripts/migrate_seo_json.js wiki-worker/build.js wiki-worker/seo.json

# テンプレート < 9.0.0: dates.json を Markdown 本文のみの SHA-256 に再ハッシュ（--live で公開サイトから未変更日付を復元）
node <skills-dir>/wiki-generate/scripts/rehash_dates.js wiki-worker --live
```

## 設定リファレンス

### コマンド引数

| 引数 | 形式 | 説明 |
|------|------|------|
| `REPO_PATH` | `github.com/{owner}/{repo}` | デフォルトの owner/repo を上書き |
| `--only <pages>` | カンマ区切り slug | 指定したページのみ再生成 |
| `--pages <list>` | カンマ区切り slug | 自動導出のページ構成を上書き |

引数の順序は問いません。

### デフォルトページ構成

| ページ | slug | トリガー条件 |
|--------|------|--------------|
| Home | `home` | 常時（`README.md` のミラー） |
| Updates | `updates` | 常時（`build.js` が `dates.json` から自動生成、固定 `Start` グループに配置） |
| Getting Started | `getting-started` | 常時 |
| Architecture | `architecture` | `doc/architecture.md` が存在、または `CLAUDE.md` にモジュール関係の記述あり（概要図 1 枚のみ） |
| Core Concepts | `core-concepts` | 非自明なプロジェクト |
| Configuration | `configuration` | `.env.example` が存在、または複数箇所で環境変数を参照 |
| CLI Reference | `cli-reference` | コマンドディスパッチまたは実行可能な make ターゲットが存在 |
| API Reference | `api-reference` | ライブラリプロジェクト |

`CLAUDE.md` の 50 行以上のサブシステムセクションは専用ページになります。英語ソースが約 6 KB を超え、セクションが異なる機能を説明している場合のみサブページに分割し、2 回目以降は事前にユーザーへ確認します。slug は常に lowercase-kebab-case とし、ルート言語以外には `.<lang>` 中置子（`.zh`、`.ja`、`.ko`）を付けます。

### 公開済みページの分割・リネーム・削除

`public/docs/dates.json` に記録されたページはすでに公開済みのため、変更前に必ずユーザーへ確認します。

| 判断 | 書き込み先 | 本番挙動 |
|------|------------|----------|
| 分割・リネーム・統合 | `redirects.json` に `"/旧": "/新"` を追加（公開済み各言語分） | `worker.js` がクエリ文字列を保持したまま 301 を返却 |
| 削除 | `removed.json` に `"/slug"` と公開済み各言語の `"/<lang>/slug"` を追加 | 各言語の 404 ページを返却（ステータス 404） |

公開済み URL が現在のページ、`redirects.json`、`removed.json` のいずれにもない場合、`build.js` は `[Conflict]` で停止し該当 URL を一覧表示します。

### API カバレッジ（`check_coverage.py`）

| 出力フィールド | 意味 |
|----------------|------|
| `missing` | コードに存在するがドキュメントに未記載の公開シンボル |
| `removed` | ドキュメントに記載があるがコードから消えた識別子（`removed_in` 付き） |
| `undocumented_removals` | タグ履歴から検出された未記録の削除済みシンボル（Go のみ） |

Go プロジェクトは `go doc -all` からシンボルを取得し、他言語は `analyze_project.py` を使用します。スクリプトはルート言語の `<slug>.md`（拡張子前に `.` を含まないもの）のみを走査し、削除記録は `Removed in` / `移除於` で識別します。

### テンプレート組み込みのページ動作

| 動作 | 説明 |
|------|------|
| サイドバー検索 | サイドバー最上部の検索欄（リリースページ除く）。フォーカス時にその言語の `search.json` を読み込み、ページ名・グループ・description・keywords・`##`/`###` 見出しを対象にスペース区切りの全語一致で絞り込み。Esc でクリア、Enter で先頭結果を開く |
| 前後ページナビ | NAV 順にその言語の Markdown が存在するページのみを署名欄の上にリンク（404 とリリースページ除く） |
| サイドバー位置調整 | 読み込み時にページ全体をスクロールせず、現在のページをサイドバー中央に配置 |
| 言語切り替え | ヘッダー右側の `.lang-picker` `<select>` ドロップダウン。単言語サイトとリリースページでは非表示 |
| 最終更新日 | h1 の下に表示。Markdown 本文のみのハッシュが最後に変化した日付で、JSON-LD と sitemap の `lastmod` と一致 |
| ライブプレビュー | フロントエンドパッケージの ` ```demo ` フェンスはコード直下にコンソールログ付き iframe プレビューを描画 |
| リリース履歴 | `/released/` でマイナーバージョンごとにグループ化。すべての `/released/*`（一覧および個別リリース）は `noindex, follow` で sitemap から除外 |
| 404 ページ | プロジェクト紹介とドキュメントナビを含む `noindex` ページ。言語プレフィックスごとに提供 |

すべてのページは NanoMD（バージョンは `nanomd/version.json` で指定）と QuickUI 1.0.0 を読み込みます。

### 出力構造

| パス | 生成元 | 手動編集 |
|------|--------|----------|
| `wiki-worker/public/docs/pages/*.md` | スキルが生成 | 可（唯一の編集元） |
| `wiki-worker/seo.json` | Step 8 で `/seo-optimize` 結果から書き込み | スキルが管理 |
| `wiki-worker/redirects.json`、`removed.json` | ユーザー承認後に書き込み | スキルが管理 |
| `wiki-worker/public/docs/tags/*.md`、`manifest.json` | `sync-tags.js` | 不可 |
| `wiki-worker/public/docs/symbols.json` | `check_coverage.py --write-symbols` | 不可 |
| `wiki-worker/public/docs/dates.json` | `build.js`（ページごとの内容ハッシュと日付） | 不可（削除すると全日付がリセット） |
| `wiki-worker/nanomd/version.json`、`parser.css` | `sync-nanomd.js` | 不可 |
| `wiki-worker/public/*.html`、`<lang>/*.html`、`released/*.html`、`404.html` | `build.js` | 不可 |
| `wiki-worker/public/sitemap.xml`、`robots.txt`、`_headers`、`llms.txt`、`llms-full.txt` | `build.js`（`seo.json` 必須） | 不可 |
| `wiki-worker/public/search.json`、`<lang>/search.json` | `build.js` | 不可 |
| `wiki-worker/public/favicon.png` | 著者アバター（GitHub > X > 個人サイト）を 192x192 PNG に変換 | 不可 |
| `wiki-worker/public/docs.css`、`demo.js` | 実行ごとにテンプレートから全ファイル上書き（`demo.js` はフロントエンドパッケージのみ） | 不可 |
| `wiki-worker/build.js`、`sync-tags.js`、`sync-nanomd.js`、`indexnow.js`、`worker.js`、`package.json`、`wrangler.toml`、`.gitignore` | テンプレートからコピー | 以降は NAV 等のページデータのみ更新。テンプレート版が古い場合は全体を再整合 |

### npm スクリプト（`wiki-worker/package.json`）

| スクリプト | 動作 |
|------------|------|
| `npm run build` | `node build.js` |
| `npm run sync-tags` | `node sync-tags.js` |
| `npm run sync-nanomd` | `node sync-nanomd.js`: NanoMD 最新版を記録し、その版の `parser.css` をダウンロードしてインストール |
| `npm run dev` | ビルド後に `wrangler dev` を起動 |
| `npm run deploy` | タグ同期、ビルド、IndexNow キー生成、`wrangler deploy` の順に実行し、変更 URL を送信 |

### テンプレートバージョンと CHANGELOG

| 項目 | ルール |
|------|--------|
| `TEMPLATE_VERSION`（`references/templates/build.js`） | プロジェクト側テンプレートの古さを判定。バージョンが低いまたは欠落している場合は再コピーし、NAV データと `reminders.md` のカスタマイズを復元 |
| `references/templates/CHANGELOG.md` | プロジェクト側で対応が必要な破壊的変更のみを記録。バージョンが一致していても初回以外の実行ごとに全項目を照合（`SKILL.md` のルール変更ではバージョンを上げない） |
| メンテナンス | `references/templates/` を変更したらバージョンを更新。`SKILL.md`、`scripts/`、`references/` の変更時は CHANGELOG の日付を更新し、既存プロジェクトで対応が必要なものだけ破壊的変更に追記 |

### SEO / AEO（Step 8）

| 状態 | 動作 |
|------|------|
| `seo-optimize` 導入済み | コンパイル後に旧 URL 一覧を導出し、`/seo-optimize <project_root>` を実行（`wiki-worker/` は計画のみ対象とし変更しない） |
| 未導入 | 自動で `git clone --depth 1` を実行してから起動 |
| クローン失敗 | 停止して `[Unavailable] seo-optimize: ...` を報告。SEO 出力なしのサイトはデプロイ不可 |

`/seo-optimize` 完了後、`references/seo_contract.md` の適用先ルールに従い、SEO 値は `seo.json`、コンテンツ修正は `pages/*.md`、テンプレート仕様変更は `references/templates/`（バージョン更新付き）に反映し、再ビルドと適用後チェックを実行します。

テンプレート組み込み出力: ホーム以外の NAV ページには `seo.json` の質問形式 `titles`（接尾辞 ` | {site_name}` / `｜{site_name}`）、canonical と `en` / `zh-Hant-TW` / `ja` / `ko` hreflang、OG / Twitter、1 ページ 1 つの h1、JSON-LD（Person、WebSite、任意で Organization。ホームは `SoftwareSourceCode`、他は `TechArticle`）、Markdown 本文ハッシュによる日付、robots.txt、sitemap、`_headers`、llms.txt（`## Symbols`、`## Release Notes`、各言語セクション含む）および各ページ Markdown 版、可視署名欄。

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
