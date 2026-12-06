# wiki-generate - 아키텍처

최종 업데이트: 2026-12-07

> [README](./README.ko.md)로 돌아가기

## 개요

```mermaid
graph TB
    User[사용자가 /wiki-generate 호출] --> Skill[SKILL.md<br/>오케스트레이션]
    Skill --> Config[setup_config.py<br/>작성자 설정]
    Config --> Author[~/.skill-readme-generate.json]
    Skill --> SiteCfg[.doc/프로젝트 경로 hash/<br/>config.json + reminders.md]
    Skill --> Coverage[check_coverage.py<br/>커버리지 및 제거 이력]
    Skill --> Analyze[analyze_project.py<br/>심볼 색인]
    Skill --> Read[전체 읽기<br/>소스 / CLAUDE.md / README]
    Coverage --> Derive[페이지 집합 도출]
    Analyze --> Derive
    Read --> Derive
    Derive --> Pages[public/docs/pages<br/>slug.md + slug.lang.md]
    Templates[references/templates<br/>build.js / worker.js / docs.css / demo.js] --> Worker[wiki-worker/]
    Pages --> Build[node build.js]
    Worker --> Build
    Sync[sync-tags.js / sync-nanomd.js] --> Build
    SEO["/seo-optimize<br/>리서치 및 계획"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[public/*.html / lang / released / updates / 404<br/>sitemap / robots / llms.txt / search.json]
    Site --> Check[적용 후 검사]
```

## Module: SKILL.md (오케스트레이션)

인수, 각 단계 규칙, 검증 체크리스트, 금지 사항을 정의합니다. 스크립트와 템플릿 경로는 `{skill_dir}`로 표기하며 실제 로드 위치로 치환됩니다.

```mermaid
graph TB
    subgraph Workflow[SKILL.md 워크플로]
        W0[0 작성자 및 사이트 설정] --> W05[0.5 커버리지 검사]
        W05 --> W1[1 인수 파싱]
        W1 --> W2[2 심볼 색인]
        W2 --> W3[3 전체 읽기]
        W3 --> W4[4 페이지 도출]
        W4 --> W5[5 템플릿 복사·정렬<br/>CHANGELOG 대조]
        W5 --> W6[6 Home에서 README 미러링]
        W6 --> W7[7 다국어 주제 페이지 작성]
        W7 --> W8[8 자동 수정]
        W8 --> W9[9 릴리스 및 NanoMD 동기화]
        W9 --> W95[9.5 작성자 아바타 favicon]
        W95 --> W10[10 컴파일]
        W10 --> W11[11 /seo-optimize → seo.json]
        W11 --> W12[12 체크리스트]
    end
```

## Module: 설정 (Step 0)

```mermaid
graph TB
    subgraph Setup[Step 0]
        A1[setup_config.py check] -->|exit 0| A2[작성자 설정 로드]
        A1 -->|exit 1| A3[4개 필드 질문]
        A3 --> A4[setup_config.py write]
        A4 --> A2
        A2 --> H[프로젝트 경로 sha256 앞 16자리]
        H --> B1{.doc/hash/config.json?}
        B1 -->|존재하고 완전함| B2[로드 후 요약 출력]
        B1 -->|구버전 wiki-worker/.doc/seo/config.json| B3[마이그레이션 후 구파일 삭제]
        B1 -->|repo로 이전 hash 폴더 발견| B4[새 hash로 이름 변경]
        B1 -->|파일 또는 필드 누락| B5[site_name / domain / gtag_id / langs 질문]
        B3 --> B2
        B4 --> B2
        B5 --> B2
    end
```

## Module: 커버리지 (Step 1.4)

```mermaid
graph TB
    subgraph Coverage[check_coverage.py]
        V1[git fetch --tags] --> V2{go.mod?}
        V2 -->|예| V3[go doc -all<br/>공개 심볼]
        V2 -->|아니요| V4[analyze_project.py<br/>공개 심볼]
        V3 --> V5[루트 언어 pages/*.md와 비교]
        V4 --> V5
        V5 --> V6[missing<br/>코드에 있으나 문서에 없음]
        V5 --> V7[removed<br/>문서에 있으나 코드에 없음 + removed_in]
        V3 --> V8[태그별 순회 비교<br/>undocumented_removals]
        V5 --> V9[--write-symbols<br/>symbols.json]
    end
    V6 --> Fix[주제 페이지에 기능 설명 보완]
    V7 --> Removed[Removed API 페이지로 이동<br/>Removed in 표기]
    V8 --> Removed
```

## Module: 콘텐츠 생성 (Step 1, 2, 4, 5)

```mermaid
graph TB
    subgraph Content[콘텐츠 생성]
        C1[analyze_project.py] --> C2[페이지별 필수 파일 선택]
        C2 --> C3[소스 전체 읽기<br/>CLAUDE.md / doc / .env.example]
        C3 --> C4[기본 페이지 집합<br/>+ CLAUDE.md 하위 시스템 섹션]
        C4 --> C5{--pages?}
        C5 -->|예| C6[지정된 페이지 집합 사용]
        C5 -->|아니요| C7[자동 도출<br/>주제당 1페이지]
        C7 --> C71{게시된 페이지 분할·이름 변경·삭제?}
        C71 -->|예| C72[사용자 확인<br/>redirects.json / removed.json]
        C71 -->|아니요| C8
        C72 --> C8
        C6 --> C8[Home: LLM 안내·언어 바 제외 README 미러링<br/>로컬 이미지를 assets/로 복사]
        C8 --> C9[주제 페이지: ZH 우선, EN 번역, JA/KO는 EN에서 번역<br/>버전 이력은 하단 집중, 프론트엔드는 demo 펜스]
        C9 --> C10[코드 대조 후 자동 수정]
    end
```

## Module: 템플릿 및 컴파일 (Step 3)

```mermaid
graph TB
    subgraph Scaffold[Step 3.1 템플릿]
        S1{build.js 존재?} -->|아니요| S2[템플릿 복사<br/>사이트 플레이스홀더 치환]
        S1 -->|예| S3{TEMPLATE_VERSION 동일?}
        S3 -->|예| S4[NAV 페이지 데이터만 갱신]
        S3 -->|아니요| S5[템플릿 다시 복사<br/>NAV 및 사이트 값 복원<br/>reminders.md 재적용]
        S4 --> S7[CHANGELOG 호환성 변경<br/>항목별 대조]
        S5 --> S7
        S2 --> S6[docs.css / demo.js 덮어쓰기]
        S7 --> S6
    end
    subgraph Release[Step 3.2 릴리스 및 의존성]
        R1[sync-tags.js] --> R2[GitHub Releases API<br/>GITHUB_TOKEN 또는 gh auth token]
        R2 --> R3[public/docs/tags/*.md<br/>+ manifest.json]
        N1[sync-nanomd.js] --> N2[nanomd/version.json<br/>+ parser.css]
        F1[작성자 아바타<br/>GitHub > X > 개인 사이트] --> F2[favicon.png 192x192]
    end
    subgraph Compile[Step 3.3 컴파일]
        B1[build.js] --> B2[LANGS별 HTML 출력<br/>+ 페이지별 Markdown + updates]
        B1 --> B3[released/ 페이지 noindex<br/>언어별 404 페이지]
        B1 --> B6[언어별 search.json]
        B1 --> B5[dates.json<br/>순수 Markdown 해시로 날짜 결정]
        B1 --> B7{seo.json?}
        B7 -->|있음| B4[meta / 질문형 titles / JSON-LD<br/>sitemap / robots / _headers / llms.txt]
        B7 -->|없음| B8[콘텐츠 페이지만 출력]
    end
    S6 --> B1
    R3 --> B1
    N2 --> B1
    F2 --> B1
```

## Module: 페이지 런타임 (템플릿 내장)

```mermaid
graph TB
    subgraph Page[모든 문서 페이지]
        P1[사이드바 검색창] -->|focus| P2[해당 언어 search.json fetch]
        P2 --> P3[모든 검색어 일치 항목만 표시<br/>결과 없는 그룹 숨김]
        P4[revealNav<br/>현재 페이지를 사이드바 중앙에 배치]
        P5[이전 / 다음<br/>NAV 순서, 해당 언어 md 존재 페이지]
        P9[헤더 .lang-picker<br/>다국어 페이지 또는 홈 전환]
        P6[NanoMD parser.js<br/>Init + Refresh]
        P7[demo.js<br/>iframe 라이브 미리보기]
        P8[QuickUI 1.0.0]
    end
    subgraph Worker[worker.js]
        K1{redirects.json 일치?} -->|예| K2[쿼리 유지하며 301]
        K1 -->|아니요| K3[ASSETS]
        K3 -->|307 / 308| K4[301로 재작성]
        K3 -->|404| K5[언어 접두사별 404 페이지<br/>상태 코드 404]
    end
```

## Module: SEO / AEO (Step 8)

```mermaid
graph TB
    subgraph SEO[Step 8]
        E1[1회 컴파일] --> E2[git log로 레거시 URL 도출]
        E2 --> E3{seo-optimize 존재?}
        E3 -->|아니요| E4[git clone --depth 1]
        E4 -->|실패| E9[중단<br/>Unavailable]
        E4 -->|성공| E5
        E3 -->|예| E5["/seo-optimize project_root<br/>wiki-worker/는 계획만 수립"]
        E5 --> E6[seo_contract.md에 따라 적용<br/>seo.json / pages / redirects / templates]
        E6 --> E7[재컴파일]
        E7 --> E8[적용 후 검사]
    end
```

## 데이터 흐름

```mermaid
sequenceDiagram
    participant User as 사용자
    participant Agent as Agent Harness
    participant Skill as SKILL.md
    participant Src as 대상 프로젝트
    participant Worker as wiki-worker/
    participant SEO as /seo-optimize

    User->>Agent: /wiki-generate [args]
    Agent->>Skill: 스킬 정의 로드
    Skill->>Skill: setup_config.py check / .doc/hash/config.json
    Skill->>Src: check_coverage.py
    Skill->>Src: analyze_project.py
    Skill->>Src: 필수 파일 전체 읽기
    Skill->>Worker: 템플릿 복사·정렬, CHANGELOG 대조
    Skill->>Worker: pages/*.md 및 번역본 작성
    opt 전체 생성
        Worker->>Worker: sync-tags.js로 GitHub Releases 수집
    end
    Worker->>Worker: sync-nanomd.js (구버전일 때)
    Skill->>Worker: node build.js
    Skill->>SEO: /seo-optimize project_root
    SEO-->>Skill: config / plan / applied
    Skill->>Worker: seo.json 및 수정 사항 기록
    Skill->>Worker: node build.js
    Skill->>Worker: 적용 후 검사
    Skill-->>User: 페이지 목록, 커버리지 결과, 후속 작업
```

## `--only` 상태 머신

```mermaid
stateDiagram-v2
    [*] --> Parse
    Parse --> Full: --only 없음
    Parse --> Partial: --only 있음
    Full --> WriteAll: 전체 페이지 작성
    WriteAll --> SyncTags
    SyncTags --> Compile
    Compile --> SeoOptimize
    SeoOptimize --> Recompile
    Recompile --> Verify
    Partial --> WriteSome: 지정 페이지만 작성, 나머지 미접촉
    WriteSome --> CompilePartial: 릴리스 동기화 건너뜀
    CompilePartial --> SeoOptimize: 새 페이지 또는 주제 변경
    CompilePartial --> Verify: 그 외
    Verify --> [*]
```

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
