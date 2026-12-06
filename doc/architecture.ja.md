# wiki-generate - アーキテクチャ

最終更新: 2026-12-07

> [README](./README.ja.md) に戻る

## 概要

```mermaid
graph TB
    User[ユーザーが /wiki-generate を実行] --> Skill[SKILL.md<br/>オーケストレーション]
    Skill --> Config[setup_config.py<br/>著者設定]
    Config --> Author[~/.skill-readme-generate.json]
    Skill --> SiteCfg[.doc/プロジェクトパス hash/<br/>config.json + reminders.md]
    Skill --> Coverage[check_coverage.py<br/>カバレッジと削除履歴]
    Skill --> Analyze[analyze_project.py<br/>シンボル索引]
    Skill --> Read[全文読み込み<br/>ソース / CLAUDE.md / README]
    Coverage --> Derive[ページ集合を導出]
    Analyze --> Derive
    Read --> Derive
    Derive --> Pages[public/docs/pages<br/>slug.md + slug.lang.md]
    Templates[references/templates<br/>build.js / worker.js / docs.css / demo.js] --> Worker[wiki-worker/]
    Pages --> Build[node build.js]
    Worker --> Build
    Sync[sync-tags.js / sync-nanomd.js] --> Build
    SEO["/seo-optimize<br/>調査と計画"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[public/*.html / lang / released / updates / 404<br/>sitemap / robots / llms.txt / search.json]
    Site --> Check[適用後チェック]
```

## Module: SKILL.md（オーケストレーション）

引数、各ステップのルール、検証チェックリスト、禁止事項を定義します。スクリプトとテンプレートのパスは `{skill_dir}` で表記し、実際の読み込み位置に解決されます。

```mermaid
graph TB
    subgraph Workflow[SKILL.md ワークフロー]
        W0[0 著者・サイト設定] --> W05[0.5 カバレッジ検査]
        W05 --> W1[1 引数解析]
        W1 --> W2[2 シンボル索引]
        W2 --> W3[3 全文読み込み]
        W3 --> W4[4 ページ導出]
        W4 --> W5[5 テンプレート複製・整合<br/>CHANGELOG 照合]
        W5 --> W6[6 Home で README をミラー]
        W6 --> W7[7 多言語トピックページ作成]
        W7 --> W8[8 サイレント修正]
        W8 --> W9[9 リリースと NanoMD 同期]
        W9 --> W95[9.5 著者アバター favicon]
        W95 --> W10[10 コンパイル]
        W10 --> W11[11 /seo-optimize → seo.json]
        W11 --> W12[12 チェックリスト]
    end
```

## Module: 設定（Step 0）

```mermaid
graph TB
    subgraph Setup[Step 0]
        A1[setup_config.py check] -->|exit 0| A2[著者設定を読み込む]
        A1 -->|exit 1| A3[4 フィールドを質問]
        A3 --> A4[setup_config.py write]
        A4 --> A2
        A2 --> H[プロジェクトパスの sha256 先頭 16 文字]
        H --> B1{.doc/hash/config.json?}
        B1 -->|存在し完全| B2[読み込んで復唱]
        B1 -->|旧 wiki-worker/.doc/seo/config.json| B3[移行後に旧ファイル削除]
        B1 -->|repo で旧 hash フォルダ検出| B4[新 hash にリネーム]
        B1 -->|ファイルまたは項目不足| B5[site_name / domain / gtag_id / langs を質問]
        B3 --> B2
        B4 --> B2
        B5 --> B2
    end
```

## Module: カバレッジ（Step 1.4）

```mermaid
graph TB
    subgraph Coverage[check_coverage.py]
        V1[git fetch --tags] --> V2{go.mod?}
        V2 -->|はい| V3[go doc -all<br/>公開シンボル]
        V2 -->|いいえ| V4[analyze_project.py<br/>公開シンボル]
        V3 --> V5[ルート言語 pages/*.md と比較]
        V4 --> V5
        V5 --> V6[missing<br/>コードにあり、文書にない]
        V5 --> V7[removed<br/>文書にあり、コードにない + removed_in]
        V3 --> V8[タグを順に辿る<br/>undocumented_removals]
        V5 --> V9[--write-symbols<br/>symbols.json]
    end
    V6 --> Fix[トピックページに機能説明を追記]
    V7 --> Removed[Removed API ページへ移動<br/>Removed in を記載]
    V8 --> Removed
```

## Module: コンテンツ生成（Step 1、2、4、5）

```mermaid
graph TB
    subgraph Content[コンテンツ生成]
        C1[analyze_project.py] --> C2[各ページの必須ファイルを特定]
        C2 --> C3[ソースを全文読み込み<br/>CLAUDE.md / doc / .env.example]
        C3 --> C4[デフォルトページ群<br/>+ CLAUDE.md サブシステム節]
        C4 --> C5{--pages?}
        C5 -->|はい| C6[指定されたページ集合を使用]
        C5 -->|いいえ| C7[自動導出<br/>1 トピック 1 ページ]
        C7 --> C71{公開済みページの分割・改名・削除?}
        C71 -->|はい| C72[ユーザーへ確認<br/>redirects.json / removed.json]
        C71 -->|いいえ| C8
        C72 --> C8
        C6 --> C8[Home: LLM 通知と言語バーを除き README をミラー<br/>ローカル画像を assets/ へコピー]
        C8 --> C9[トピックページ: ZH 先行、EN 翻訳、JA/KO は EN から翻訳<br/>履歴は末尾へ集約、フロントエンドは demo フェンス]
        C9 --> C10[コードと照合しサイレント修正]
    end
```

## Module: テンプレートとコンパイル（Step 3）

```mermaid
graph TB
    subgraph Scaffold[Step 3.1 テンプレート]
        S1{build.js 存在?} -->|いいえ| S2[テンプレートをコピー<br/>サイトプレースホルダーを置換]
        S1 -->|はい| S3{TEMPLATE_VERSION 一致?}
        S3 -->|はい| S4[NAV ページデータのみ更新]
        S3 -->|いいえ| S5[テンプレートを再コピー<br/>NAV とサイト値を復元<br/>reminders.md を再適用]
        S4 --> S7[CHANGELOG の破壊的変更を<br/>項目ごとに照合]
        S5 --> S7
        S2 --> S6[docs.css / demo.js を上書き]
        S7 --> S6
    end
    subgraph Release[Step 3.2 リリースと依存]
        R1[sync-tags.js] --> R2[GitHub Releases API<br/>GITHUB_TOKEN または gh auth token]
        R2 --> R3[public/docs/tags/*.md<br/>+ manifest.json]
        N1[sync-nanomd.js] --> N2[nanomd/version.json<br/>+ parser.css]
        F1[著者アバター<br/>GitHub > X > 個人サイト] --> F2[favicon.png 192x192]
    end
    subgraph Compile[Step 3.3 コンパイル]
        B1[build.js] --> B2[LANGS 別 HTML 出力<br/>+ 各ページ Markdown + updates]
        B1 --> B3[released/ ページ noindex<br/>言語別 404 ページ]
        B1 --> B6[言語別 search.json]
        B1 --> B5[dates.json<br/>Markdown 本文ハッシュで日付決定]
        B1 --> B7{seo.json?}
        B7 -->|あり| B4[meta / 質問形式 titles / JSON-LD<br/>sitemap / robots / _headers / llms.txt]
        B7 -->|なし| B8[コンテンツページのみ出力]
    end
    S6 --> B1
    R3 --> B1
    N2 --> B1
    F2 --> B1
```

## Module: ページランタイム（テンプレート組み込み）

```mermaid
graph TB
    subgraph Page[各ドキュメントページ]
        P1[サイドバー検索欄] -->|focus| P2[該当言語の search.json を取得]
        P2 --> P3[全語一致項目のみ表示<br/>結果なしのグループを非表示]
        P4[revealNav<br/>現在ページをサイドバー中央へ]
        P5[前へ / 次へ<br/>NAV 順・該当言語 md 存在分]
        P9[ヘッダー .lang-picker<br/>言語ページまたはホームへ切替]
        P6[NanoMD parser.js<br/>Init + Refresh]
        P7[demo.js<br/>iframe ライブプレビュー]
        P8[QuickUI 1.0.0]
    end
    subgraph Worker[worker.js]
        K1{redirects.json 一致?} -->|はい| K2[クエリ保持で 301]
        K1 -->|いいえ| K3[ASSETS]
        K3 -->|307 / 308| K4[301 に書き換え]
        K3 -->|404| K5[言語プレフィックス別 404 ページ<br/>ステータス 404]
    end
```

## Module: SEO / AEO（Step 8）

```mermaid
graph TB
    subgraph SEO[Step 8]
        E1[1 回コンパイル] --> E2[git log から旧 URL を導出]
        E2 --> E3{seo-optimize 存在?}
        E3 -->|いいえ| E4[git clone --depth 1]
        E4 -->|失敗| E9[停止<br/>Unavailable]
        E4 -->|成功| E5
        E3 -->|はい| E5["/seo-optimize project_root<br/>wiki-worker/ は計画のみ"]
        E5 --> E6[seo_contract.md に従い適用<br/>seo.json / pages / redirects / templates]
        E6 --> E7[再コンパイル]
        E7 --> E8[適用後チェック]
    end
```

## データフロー

```mermaid
sequenceDiagram
    participant User as ユーザー
    participant Agent as Agent Harness
    participant Skill as SKILL.md
    participant Src as 対象プロジェクト
    participant Worker as wiki-worker/
    participant SEO as /seo-optimize

    User->>Agent: /wiki-generate [args]
    Agent->>Skill: スキル定義を読み込む
    Skill->>Skill: setup_config.py check / .doc/hash/config.json
    Skill->>Src: check_coverage.py
    Skill->>Src: analyze_project.py
    Skill->>Src: 各ページの必須ファイルを全文読み込む
    Skill->>Worker: テンプレート複製・整合、CHANGELOG 照合
    Skill->>Worker: pages/*.md と各言語訳を書き込む
    opt フル生成
        Worker->>Worker: sync-tags.js が GitHub Releases を取得
    end
    Worker->>Worker: sync-nanomd.js（古い場合）
    Skill->>Worker: node build.js
    Skill->>SEO: /seo-optimize project_root
    SEO-->>Skill: config / plan / applied
    Skill->>Worker: seo.json と修正項目を書き込む
    Skill->>Worker: node build.js
    Skill->>Worker: 適用後チェック
    Skill-->>User: ページ一覧、カバレッジ結果、残作業
```

## `--only` 状態機械

```mermaid
stateDiagram-v2
    [*] --> Parse
    Parse --> Full: --only なし
    Parse --> Partial: --only あり
    Full --> WriteAll: 全ページ書き込み
    WriteAll --> SyncTags
    SyncTags --> Compile
    Compile --> SeoOptimize
    SeoOptimize --> Recompile
    Recompile --> Verify
    Partial --> WriteSome: 指定ページのみ書き込み、他は非接触
    WriteSome --> CompilePartial: リリース同期スキップ
    CompilePartial --> SeoOptimize: 新規ページまたはトピック変更
    CompilePartial --> Verify: それ以外
    Verify --> [*]
```

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
