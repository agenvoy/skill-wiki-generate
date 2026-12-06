# wiki-generate - 문서

최종 업데이트: 2026-12-07

> [README](./README.ko.md)로 돌아가기

## 사전 요구 사항

- `SKILL.md` 스킬을 로드하고 셸 명령을 실행할 수 있는 에이전트 하네스
- Python 3.10 이상 (`setup_config.py`, `analyze_project.py`, `check_coverage.py` 실행용)
- Node.js 및 npm (대상 프로젝트에서 문서 사이트 빌드, 릴리스 이력 및 NanoMD 동기화, IndexNow 제출)
- Git (대상 프로젝트 루트에 `README.md` 필수)
- Go 툴체인 (Go 프로젝트의 경우 `check_coverage.py`가 `go doc -all`로 공개 심볼 조회)
- `seo-optimize` 스킬 (필수. 미설치 시 `https://github.com/agenvoy/skill-seo-optimize`에서 자동 clone하며 실패 시 중단)
- macOS `sips` (작성자 아바타를 192x192 favicon으로 변환)
- Cloudflare 계정 (배포 시 필요)
- `GITHUB_TOKEN` 또는 인증된 `gh` CLI (선택 사항. GitHub API 속도 제한 완화용, 비공개 저장소는 인증 필수)

## 설치

`<skills-dir>`은 하네스가 스캔하는 스킬 디렉터리입니다.

### GitHub에서 클론

```bash
git clone https://github.com/agenvoy/skill-wiki-generate.git \
    <skills-dir>/wiki-generate
```

### 설치 확인

```bash
ls <skills-dir>/wiki-generate/SKILL.md
ls <skills-dir>/wiki-generate/references/templates/build.js
```

설치 후 하네스에서 `/wiki-generate`로 호출할 수 있습니다.

## 설정

### 작성자 설정 (readme-generate와 공유)

작성자 정보는 `~/.skill-readme-generate.json`에 저장됩니다. readme-generate가 이미 설정되어 있으면 동일 파일을 재사용하고, 없으면 에이전트가 4개의 필수 필드를 질문해 기록합니다.

```bash
python3 <skills-dir>/wiki-generate/scripts/setup_config.py check
```

| 필드 | 용도 |
|------|------|
| `author_name` | 영어·한국어 페이지 바이라인 및 `meta author` (영문 이름 우선, 괄호 안에 중문 이름, 예: `Jane Doe (王小明)`) |
| `author_name_zh` | 중국어·일본어 페이지 바이라인 및 `meta author` (중문 이름 우선). 미설정 시 `author_name` 사용 |
| `author_email` | 연락처 이메일 |
| `author_url` | 플랫폼 프로필 URL. `same_as`에 개인 웹사이트가 없을 때만 바이라인 링크로 사용 |
| `github_owner` | 기본 `{owner}`, 바이라인 계정 핸들, favicon 아바타 출처 |
| `same_as` | Person `sameAs` 필수 목록. 포함된 개인 웹사이트가 바이라인 작성자 링크가 됩니다 |

### 사이트 설정 (프로젝트 최초 생성 시)

프로젝트 내부가 아니라 스킬 계층에 저장되며, 프로젝트 루트 절대 경로의 sha256 앞 16자리 폴더로 관리됩니다.

```bash
PROJECT_HASH=$(printf %s "$(cd <project_root> && pwd -P)" | shasum -a 256 | cut -c1-16)
<skills-dir>/wiki-generate/.doc/$PROJECT_HASH/config.json
```

| 필드 | 용도 | 기본값 |
|------|------|--------|
| `site_name` | 사이트 이름 (제목 접미사, 바이라인, `og:site_name`, llms.txt 제목). `{owner}/`를 제외한 프로젝트명만 입력 | `{repo}` |
| `domain` | 프로덕션 도메인 (canonical, sitemap, llms.txt용, 끝 슬래시 제외) | `wrangler.toml` 또는 저장소 homepage에서 추론. 추론 불가 시 질문 |
| `gtag_id` | Google Analytics 측정 ID | 빈 문자열 (미삽입) |
| `langs` | 사이트 언어 배열 (`build.js`의 `LANGS`에 기록, `en`, `zh`, `ja`, `ko` 지원) | 기존 `zh_only: true` → `["zh"]`, 그 외 `["en", "zh"]` |
| `project_path` / `repo` | 해시로 프로젝트 역추적. 이동 후에는 `repo`로 기존 폴더 검색 | 자동 기록 |
| `relations` | 사용자가 지정한 타 프로젝트와의 연관 정보 (지정 페이지 본문에 기록) | 미설정 |

같은 폴더의 `reminders.md`에는 프로젝트별 커스터마이징(목적, `seo.json` 필드, 추가 코드)이 기록되며 템플릿을 다시 복사할 때마다 재적용됩니다. 프로젝트 내부의 기존 `wiki-worker/.doc/seo/config.json`은 최초 실행 시 마이그레이션 후 삭제됩니다.

### SEO 값 (`wiki-worker/seo.json`)

`home_title`, `titles`, `descriptions`, `keywords`, Person / Organization (언어별 `name_<lang>` 포함), OG 이미지, favicon, `x-default`, AI 사용 선호도는 사이트 설정에 포함되지 않습니다. Step 8에서 `/seo-optimize` 결과에 따라 `seo.json`에 기록됩니다(규칙은 `references/seo_contract.md` 참고). `seo.json`이 없으면 빌드는 콘텐츠 페이지만 출력하며 메타 태그, JSON-LD, sitemap, robots.txt, llms.txt를 생성하지 않아 배포할 수 없습니다.

### 환경 변수

| 변수 | 필수 | 설명 |
|------|------|------|
| `GITHUB_TOKEN` | 아니요 | `sync-tags.js`가 `Authorization: Bearer`로 전송. 미설정 시 `gh auth token`으로 대체되며 둘 다 없으면 익명 요청 (시간당 60회 제한, 비공개 저장소는 인증 필수) |

## 사용법

### 기본 실행

```bash
/wiki-generate
```

대상 프로젝트 루트에서 실행하면 다음 순서로 진행됩니다.

1. 작성자 설정 로드 및 최초 생성 시 사이트 설정 질문
2. `check_coverage.py`를 실행해 문서에 누락되거나 삭제된 공개 심볼 탐색
3. `analyze_project.py`로 심볼 색인을 만들고 각 페이지의 소스와 `CLAUDE.md`를 전체 읽기
4. 페이지 집합 도출(주제당 1페이지, 페이지 수 제한 없음). 최초 실행 시 템플릿 복사, 이후 실행 시 버전 정렬 및 CHANGELOG 대조
5. `pages/home.md`(LLM 안내 및 언어 바를 제외한 README 미러)와 `LANGS` 각 언어의 주제 페이지 작성(ZH 우선, EN 번역, JA/KO는 EN에서 번역)
6. GitHub Releases 및 NanoMD 버전 동기화, 작성자 아바타 favicon 생성, HTML 컴파일
7. `/seo-optimize` 실행 후 결과를 `seo.json`에 반영하고 재컴파일 및 계약 검사 수행

### 최초 생성 후 배포

```bash
cd wiki-worker
npm install
npm run dev
npm run deploy
```

`npm run deploy`는 빌드 전에 `node sync-tags.js`를 실행하고, 배포 전 IndexNow 키 파일을 생성하며, 배포 후 내용이 변경된 URL만 제출합니다.

### 특정 페이지만 갱신

```bash
/wiki-generate --only home,configuration
```

지정하지 않은 페이지는 읽거나 쓰지 않으며 릴리스 이력 동기화도 건너뜁니다. 새 페이지나 주제가 변경된 페이지는 `/seo-optimize`를 통해 `titles`, description, keywords를 채웁니다.

### 사용자 지정 페이지 집합

```bash
/wiki-generate --pages getting-started,api-reference,faq
```

### 저장소 경로 재정의

```bash
/wiki-generate github.com/foo/bar
```

### 대상 프로젝트의 문서 사이트 수동 실행

```bash
python3 <skills-dir>/wiki-generate/scripts/check_coverage.py . \
    --write-symbols wiki-worker/public/docs/symbols.json
cd wiki-worker
node sync-tags.js
node sync-nanomd.js
node build.js
```

`check_coverage.py`는 누락이 있으면 exit 1로 종료하고 `missing` / `removed` / `undocumented_removals`를 출력합니다. `build.js`는 각 출력마다 `OK: ...`를 표시하며 `SKIP: <slug>.md not found`는 NAV 항목에 해당하는 Markdown 파일이 없음을 의미합니다.

### 구형 템플릿에서 SEO 값 및 날짜 해시 마이그레이션

```bash
# 템플릿 < 7.0.0: build.js의 SEO 상수를 seo.json으로 이전
node <skills-dir>/wiki-generate/scripts/migrate_seo_json.js wiki-worker/build.js wiki-worker/seo.json

# 템플릿 < 9.0.0: dates.json을 순수 Markdown SHA-256으로 재해싱 (--live로 라이브 사이트에서 미변경 날짜 복원)
node <skills-dir>/wiki-generate/scripts/rehash_dates.js wiki-worker --live
```

## 설정 레퍼런스

### 명령 인수

| 인수 | 형식 | 설명 |
|------|------|------|
| `REPO_PATH` | `github.com/{owner}/{repo}` | 기본 owner/repo 재정의 |
| `--only <pages>` | 쉼표로 구분된 slug | 지정된 페이지만 재생성 |
| `--pages <list>` | 쉼표로 구분된 slug | 자동 도출된 페이지 집합 재정의 |

인수 순서는 무관합니다.

### 기본 페이지 집합

| 페이지 | slug | 트리거 조건 |
|--------|------|-------------|
| Home | `home` | 항상 (`README.md` 미러링) |
| Updates | `updates` | 항상 (`build.js`가 `dates.json`에서 생성, 고정 `Start` 그룹에 배치) |
| Getting Started | `getting-started` | 항상 |
| Architecture | `architecture` | `doc/architecture.md`가 있거나 `CLAUDE.md`에 모듈 관계 설명이 있는 경우 (개요 다이어그램 1개만 포함) |
| Core Concepts | `core-concepts` | 단순하지 않은 프로젝트 |
| Configuration | `configuration` | `.env.example`이 있거나 여러 위치에서 환경 변수를 읽는 경우 |
| CLI Reference | `cli-reference` | 명령 디스패치 또는 실행 가능한 make 타깃이 있는 경우 |
| API Reference | `api-reference` | 라이브러리 프로젝트 |

`CLAUDE.md`에서 50줄 이상의 하위 시스템 섹션은 별도 페이지가 됩니다. 영어 원본이 약 6 KB를 초과하고 섹션이 서로 다른 기능을 설명할 때만 하위 페이지로 분할하며, 최초 생성 이후 분할 시에는 사용자에게 먼저 확인합니다. slug는 항상 lowercase-kebab-case이며 루트 언어 외에는 `.<lang>` 중위자(`.zh`, `.ja`, `.ko`)를 붙입니다.

### 게시된 페이지 분할·이름 변경·삭제

`public/docs/dates.json`에 기록된 페이지는 이미 게시된 상태이므로 변경 전 반드시 사용자 확인을 받습니다.

| 결정 | 기록 대상 | 라이브 동작 |
|------|-----------|-------------|
| 분할·이름 변경·병합 | `redirects.json`에 `"/이전": "/새경로"` 추가 (게시된 각 언어별) | `worker.js`가 쿼리 문자열을 유지한 채 301 반환 |
| 삭제 | `removed.json`에 `"/slug"` 및 게시된 각 언어의 `"/<lang>/slug"` 추가 | 해당 언어 404 페이지 반환 (상태 코드 404) |

게시된 URL이 현재 페이지, `redirects.json`, `removed.json` 중 어디에도 없으면 `build.js`가 `[Conflict]`로 중단하고 URL 목록을 출력합니다.

### API 커버리지 (`check_coverage.py`)

| 출력 필드 | 의미 |
|-----------|------|
| `missing` | 코드에는 있으나 문서에 없는 공개 심볼 |
| `removed` | 문서에 언급되어 있으나 코드에서 사라진 식별자 (`removed_in` 포함) |
| `undocumented_removals` | 태그를 순회하며 찾은 미기록 삭제 심볼 (Go 전용) |

Go 프로젝트는 `go doc -all`에서 심볼을 추출하고, 다른 언어는 `analyze_project.py`를 사용합니다. 스크립트는 루트 언어의 `<slug>.md`(stem에 `.` 미포함)만 스캔하며 삭제 기록은 `Removed in` / `移除於`로 식별합니다.

### 템플릿 내장 페이지 동작

| 동작 | 설명 |
|------|------|
| 사이드바 검색 | 사이드바 상단 입력창(릴리스 페이지 제외). 포커스 시 해당 언어 `search.json`을 로드해 페이지명·그룹·description·keywords·`##`/`###` 제목을 공백 구분 모든 단어 일치로 필터링. Esc로 초기화, Enter로 첫 결과 열기 |
| 이전/다음 페이지 | NAV 순서를 따르며 해당 언어 Markdown이 있는 페이지만 바이라인 위에 연결 (404 및 릴리스 페이지 제외) |
| 사이드바 위치 조정 | 로드 시 전체 페이지를 스크롤하지 않고 현재 페이지를 사이드바 중앙으로 이동 |
| 언어 전환 | 헤더 우측 `.lang-picker` `<select>` 드롭다운. 단일 언어 사이트 및 릴리스 페이지에서는 숨김 |
| 최종 업데이트 날짜 | h1 아래 표시. 순수 Markdown 본문 해시가 마지막으로 변경된 날짜로 JSON-LD 및 sitemap `lastmod`와 일치 |
| 라이브 예제 | 프론트엔드 패키지의 ` ```demo ` 펜스는 코드 아래에 콘솔 로그가 포함된 iframe 미리보기를 렌더링 |
| 릴리스 이력 | `/released/`에서 마이너 버전별 그룹화. 모든 `/released/*`(인덱스 및 개별 릴리스)는 `noindex, follow`이며 sitemap에서 제외 |
| 404 페이지 | 프로젝트 소개 및 문서 내비게이션을 포함한 `noindex` 페이지. 언어 접두사별로 제공 |

모든 페이지는 NanoMD(버전은 `nanomd/version.json`으로 지정)와 QuickUI 1.0.0을 로드합니다.

### 출력 구조

| 경로 | 생성 주체 | 수동 편집 |
|------|-----------|-----------|
| `wiki-worker/public/docs/pages/*.md` | 스킬 생성 | 가능 (유일한 원본) |
| `wiki-worker/seo.json` | Step 8에서 `/seo-optimize` 결과로 기록 | 스킬이 유지 관리 |
| `wiki-worker/redirects.json`, `removed.json` | 사용자 승인 후 기록 | 스킬이 유지 관리 |
| `wiki-worker/public/docs/tags/*.md`, `manifest.json` | `sync-tags.js` | 불가 |
| `wiki-worker/public/docs/symbols.json` | `check_coverage.py --write-symbols` | 불가 |
| `wiki-worker/public/docs/dates.json` | `build.js` (페이지별 콘텐츠 해시 및 날짜) | 불가 (삭제 시 모든 날짜 초기화) |
| `wiki-worker/nanomd/version.json`, `parser.css` | `sync-nanomd.js` | 불가 |
| `wiki-worker/public/*.html`, `<lang>/*.html`, `released/*.html`, `404.html` | `build.js` | 불가 |
| `wiki-worker/public/sitemap.xml`, `robots.txt`, `_headers`, `llms.txt`, `llms-full.txt` | `build.js` (`seo.json` 필요) | 불가 |
| `wiki-worker/public/search.json`, `<lang>/search.json` | `build.js` | 불가 |
| `wiki-worker/public/favicon.png` | 작성자 아바타(GitHub > X > 개인 사이트)를 192x192 PNG로 변환 | 불가 |
| `wiki-worker/public/docs.css`, `demo.js` | 실행마다 템플릿에서 전체 덮어쓰기 (`demo.js`는 프론트엔드 패키지 전용) | 불가 |
| `wiki-worker/build.js`, `sync-tags.js`, `sync-nanomd.js`, `indexnow.js`, `worker.js`, `package.json`, `wrangler.toml`, `.gitignore` | 템플릿에서 복사 | 이후 NAV 등 페이지 데이터만 갱신. 템플릿 버전이 뒤처지면 전체 재정렬 |

### npm 스크립트 (`wiki-worker/package.json`)

| 스크립트 | 동작 |
|----------|------|
| `npm run build` | `node build.js` |
| `npm run sync-tags` | `node sync-tags.js` |
| `npm run sync-nanomd` | `node sync-nanomd.js`: 최신 NanoMD 버전을 기록하고 해당 버전의 `parser.css` 다운로드 및 설치 |
| `npm run dev` | 빌드 후 `wrangler dev` 실행 |
| `npm run deploy` | 태그 동기화, 빌드, IndexNow 키 생성, `wrangler deploy` 후 변경된 URL 제출 |

### 템플릿 버전 및 CHANGELOG

| 항목 | 규칙 |
|------|------|
| `TEMPLATE_VERSION` (`references/templates/build.js`) | 프로젝트 템플릿이 구버전인지 판별. 버전이 낮거나 없으면 템플릿을 다시 복사한 뒤 NAV 데이터와 `reminders.md` 커스터마이징 복원 |
| `references/templates/CHANGELOG.md` | 프로젝트 측 조치가 필요한 호환성 변경만 기록. 버전이 같더라도 최초 생성 이후 매 실행마다 항목별 대조 (`SKILL.md` 규칙 변경은 버전을 올리지 않음) |
| 유지 관리 | `references/templates/` 수정 시 버전 상향. `SKILL.md`, `scripts/`, `references/` 변경 시 CHANGELOG 날짜를 갱신하고 프로젝트 측 수정이 필요한 항목만 호환성 변경에 기록 |

### SEO / AEO (Step 8)

| 상태 | 동작 |
|------|------|
| `seo-optimize` 설치됨 | 컴파일 후 레거시 URL 목록을 도출하고 `/seo-optimize <project_root>` 실행 (`wiki-worker/`는 계획만 수립하고 수정하지 않음) |
| 미설치 | 자동으로 `git clone --depth 1` 수행 후 실행 |
| 클론 실패 | 중단하고 `[Unavailable] seo-optimize: ...` 보고. SEO 출력이 없는 사이트는 배포 불가 |

`/seo-optimize` 완료 후 `references/seo_contract.md`의 적용 위치 규칙에 따라 SEO 값은 `seo.json`, 콘텐츠 수정은 `pages/*.md`, 템플릿 수준 사양은 `references/templates/`(버전 상향 포함)에 반영하고 재빌드 및 적용 후 검사를 실행합니다.

템플릿 내장 출력: 홈 외 NAV 페이지에는 `seo.json`의 질문형 `titles`(접미사 ` | {site_name}` / `｜{site_name}`), canonical 및 `en` / `zh-Hant-TW` / `ja` / `ko` hreflang, OG / Twitter, 페이지당 정확히 1개의 h1, JSON-LD(Person, WebSite, 선택적 Organization. 홈은 `SoftwareSourceCode`, 나머지는 `TechArticle`), 순수 Markdown 해시 기반 날짜, robots.txt, sitemap, `_headers`, llms.txt(`## Symbols`, `## Release Notes` 및 언어별 섹션 포함)와 각 페이지 Markdown 버전, 가시적 바이라인.

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
