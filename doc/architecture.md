# wiki-generate - Architecture

Last updated: 2026-12-07

> Back to [README](../README.md)

## Overview

```mermaid
graph TB
    User[User invokes /wiki-generate] --> Skill[SKILL.md<br/>Orchestration]
    Skill --> Config[setup_config.py<br/>Author Config]
    Config --> Author[~/.skill-readme-generate.json]
    Skill --> SiteCfg[.doc/project-path hash/<br/>config.json + reminders.md]
    Skill --> Coverage[check_coverage.py<br/>Coverage and Removals]
    Skill --> Analyze[analyze_project.py<br/>Symbol Index]
    Skill --> Read[Full Reads<br/>Source / CLAUDE.md / README]
    Coverage --> Derive[Derive Page Set]
    Analyze --> Derive
    Read --> Derive
    Derive --> Pages[public/docs/pages<br/>slug.md + slug.lang.md]
    Templates[references/templates<br/>build.js / worker.js / docs.css / demo.js] --> Worker[wiki-worker/]
    Pages --> Build[node build.js]
    Worker --> Build
    Sync[sync-tags.js / sync-nanomd.js] --> Build
    SEO["/seo-optimize<br/>Research and Planning"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[public/*.html / lang / released / updates / 404<br/>sitemap / robots / llms.txt / search.json]
    Site --> Check[Post-apply Checks]
```

## Module: SKILL.md (Orchestration)

Defines arguments, step rules, the verification checklist, and prohibited actions; script and template paths use `{skill_dir}`, resolved to the actual load location.

```mermaid
graph TB
    subgraph Workflow[SKILL.md Workflow]
        W0[0 Author and Site Config] --> W05[0.5 Coverage Check]
        W05 --> W1[1 Parse Arguments]
        W1 --> W2[2 Symbol Index]
        W2 --> W3[3 Full Reads]
        W3 --> W4[4 Derive Pages]
        W4 --> W5[5 Copy or Align Templates<br/>Check CHANGELOG]
        W5 --> W6[6 Home Mirrors README]
        W6 --> W7[7 Multi-Language Topic Pages]
        W7 --> W8[8 Silent Fixes]
        W8 --> W9[9 Sync Releases and NanoMD]
        W9 --> W95[9.5 Author Avatar Favicon]
        W95 --> W10[10 Compile]
        W10 --> W11[11 /seo-optimize → seo.json]
        W11 --> W12[12 Checklist]
    end
```

## Module: Configuration (Step 0)

```mermaid
graph TB
    subgraph Setup[Step 0]
        A1[setup_config.py check] -->|exit 0| A2[Load Author Config]
        A1 -->|exit 1| A3[Ask Four Fields]
        A3 --> A4[setup_config.py write]
        A4 --> A2
        A2 --> H[First 16 chars of sha256<br/>of the project path]
        H --> B1{.doc/hash/config.json?}
        B1 -->|Present and complete| B2[Load and Restate]
        B1 -->|Legacy wiki-worker/.doc/seo/config.json| B3[Migrate, Then Delete Legacy File]
        B1 -->|Old hash folder found by repo| B4[Rename to New Hash]
        B1 -->|Missing file or fields| B5[Ask site_name / domain / gtag_id / langs]
        B3 --> B2
        B4 --> B2
        B5 --> B2
    end
```

## Module: Coverage (Step 1.4)

```mermaid
graph TB
    subgraph Coverage[check_coverage.py]
        V1[git fetch --tags] --> V2{go.mod?}
        V2 -->|Yes| V3[go doc -all<br/>Public Symbols]
        V2 -->|No| V4[analyze_project.py<br/>Public Symbols]
        V3 --> V5[Compare with root pages/*.md]
        V4 --> V5
        V5 --> V6[missing<br/>In code, not in docs]
        V5 --> V7[removed<br/>In docs, not in code + removed_in]
        V3 --> V8[Walk tags version by version<br/>undocumented_removals]
        V5 --> V9[--write-symbols<br/>symbols.json]
    end
    V6 --> Fix[Document the feature on a topic page]
    V7 --> Removed[Move to the Removed API page<br/>Mark Removed in]
    V8 --> Removed
```

## Module: Content Generation (Steps 1, 2, 4, 5)

```mermaid
graph TB
    subgraph Content[Content Generation]
        C1[analyze_project.py] --> C2[Pick required files per page]
        C2 --> C3[Read source in full<br/>CLAUDE.md / doc / .env.example]
        C3 --> C4[Default page set<br/>+ CLAUDE.md subsystem sections]
        C4 --> C5{--pages?}
        C5 -->|Yes| C6[Use the given page set]
        C5 -->|No| C7[Derive automatically<br/>one topic per page]
        C7 --> C71{Split, rename, or remove a live page?}
        C71 -->|Yes| C72[Ask the user<br/>redirects.json / removed.json]
        C71 -->|No| C8
        C72 --> C8
        C6 --> C8[Home: mirror README without LLM note or lang bar<br/>Local images copied to assets/]
        C8 --> C9[Topic pages: ZH first, EN translated, JA/KO from EN<br/>Version history at bottom; demo fences for front-end]
        C9 --> C10[Silent fixes against code]
    end
```

## Module: Templates and Compilation (Step 3)

```mermaid
graph TB
    subgraph Scaffold[Step 3.1 Templates]
        S1{build.js exists?} -->|No| S2[Copy templates<br/>Replace site placeholders]
        S1 -->|Yes| S3{Same TEMPLATE_VERSION?}
        S3 -->|Yes| S4[Update NAV page data only]
        S3 -->|No| S5[Re-copy templates<br/>Restore NAV and site values<br/>Re-apply reminders.md]
        S4 --> S7[Check CHANGELOG<br/>breaking changes item by item]
        S5 --> S7
        S2 --> S6[Overwrite docs.css / demo.js]
        S7 --> S6
    end
    subgraph Release[Step 3.2 Releases and Dependencies]
        R1[sync-tags.js] --> R2[GitHub Releases API<br/>GITHUB_TOKEN or gh auth token]
        R2 --> R3[public/docs/tags/*.md<br/>+ manifest.json]
        N1[sync-nanomd.js] --> N2[nanomd/version.json<br/>+ parser.css]
        F1[Author avatar<br/>GitHub > X > website] --> F2[favicon.png 192x192]
    end
    subgraph Compile[Step 3.3 Compile]
        B1[build.js] --> B2[HTML per LANGS<br/>+ Markdown per page + updates]
        B1 --> B3[released/ pages noindex<br/>404 page per language]
        B1 --> B6[search.json per language]
        B1 --> B5[dates.json<br/>Markdown-only hash sets dates]
        B1 --> B7{seo.json?}
        B7 -->|Yes| B4[meta / question titles / JSON-LD<br/>sitemap / robots / _headers / llms.txt]
        B7 -->|No| B8[Content pages only]
    end
    S6 --> B1
    R3 --> B1
    N2 --> B1
    F2 --> B1
```

## Module: Page Runtime (Built into the Template)

```mermaid
graph TB
    subgraph Page[Every Docs Page]
        P1[Sidebar search box] -->|focus| P2[fetch that language's search.json]
        P2 --> P3[Show only items matching every term<br/>Hide groups with no results]
        P4[revealNav<br/>Center the current page in the sidebar]
        P5[Previous / next<br/>NAV order, existing md in that language]
        P9[Header .lang-picker<br/>Switch language page or home]
        P6[NanoMD parser.js<br/>Init + Refresh]
        P7[demo.js<br/>Live iframe preview]
        P8[QuickUI 1.0.0]
    end
    subgraph Worker[worker.js]
        K1{Matches redirects.json?} -->|Yes| K2[301 preserving query string]
        K1 -->|No| K3[ASSETS]
        K3 -->|307 / 308| K4[Rewrite as 301]
        K3 -->|404| K5[Serve language 404 page<br/>status 404]
    end
```

## Module: SEO/AEO (Step 8)

```mermaid
graph TB
    subgraph SEO[Step 8]
        E1[Compile once] --> E2[Derive legacy URLs<br/>from git log]
        E2 --> E3{seo-optimize present?}
        E3 -->|No| E4[git clone --depth 1]
        E4 -->|Fails| E9[Stop<br/>Unavailable]
        E4 -->|Succeeds| E5
        E3 -->|Yes| E5["/seo-optimize project_root<br/>wiki-worker/ planned only"]
        E5 --> E6[Apply per seo_contract.md<br/>seo.json / pages / redirects / templates]
        E6 --> E7[Recompile]
        E7 --> E8[Post-apply checks]
    end
```

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Agent as Agent Harness
    participant Skill as SKILL.md
    participant Src as Target Project
    participant Worker as wiki-worker/
    participant SEO as /seo-optimize

    User->>Agent: /wiki-generate [args]
    Agent->>Skill: Load the skill definition
    Skill->>Skill: setup_config.py check / .doc/hash/config.json
    Skill->>Src: check_coverage.py
    Skill->>Src: analyze_project.py
    Skill->>Src: Read every required file in full
    Skill->>Worker: Copy or align templates, check CHANGELOG
    Skill->>Worker: Write pages/*.md and translations
    opt Full generation
        Worker->>Worker: sync-tags.js fetches GitHub Releases
    end
    Worker->>Worker: sync-nanomd.js (when behind)
    Skill->>Worker: node build.js
    Skill->>SEO: /seo-optimize project_root
    SEO-->>Skill: config / plan / applied
    Skill->>Worker: Write seo.json and fixes
    Skill->>Worker: node build.js
    Skill->>Worker: Post-apply checks
    Skill-->>User: Page list, coverage results, follow-ups
```

## `--only` State Machine

```mermaid
stateDiagram-v2
    [*] --> Parse
    Parse --> Full: No --only
    Parse --> Partial: --only given
    Full --> WriteAll: Write every page
    WriteAll --> SyncTags
    SyncTags --> Compile
    Compile --> SeoOptimize
    SeoOptimize --> Recompile
    Recompile --> Verify
    Partial --> WriteSome: Write listed pages only, leave the rest untouched
    WriteSome --> CompilePartial: Skip release sync
    CompilePartial --> SeoOptimize: New page or changed topic
    CompilePartial --> Verify: Otherwise
    Verify --> [*]
```

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
