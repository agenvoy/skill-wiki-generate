최종 업데이트: 2026-12-07

> [!NOTE]
> 이 README는 [SKILL](https://github.com/agenvoy/skill-readme-generate)로 생성되었습니다.<br>
> 이 skill의 구현은 모두 agent가 생성했으며, 개발자는 입출력만 조정했습니다.

***

<p align="center">
<strong>MULTI-LANGUAGE DOCS SITES AUTO-GENERATED FROM YOUR SOURCE!</strong>
</p>

<p align="center">
<a href="../LICENSE"><img src="https://img.shields.io/github/license/agenvoy/skill-wiki-generate?include_prereleases&style=for-the-badge" alt="License"></a>
</p>

<p align="center">
<a href="../README.md">English</a> · <a href="./README.zh.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <strong>한국어</strong>
</p>

***

> 이중 언어 페이지, API 커버리지 추적, llms.txt 출력을 지원하는 Python 및 Node.js 기반 Agent Skill 문서 사이트 생성기

## 목차

- [기능](#기능)
- [아키텍처](#아키텍처)
- [라이선스](#라이선스)
- [Author](#author)

## 기능

> `/wiki-generate` · [문서](./doc.ko.md)

- **배포 가능한 다국어 문서 사이트** — 각 주제를 `LANGS`에 따라 영어·중국어·일본어·한국어 Markdown으로 생성하고, `build.js`로 사이드바 검색, 언어 선택기, `Updates` 페이지, 404 페이지가 포함된 정적 HTML로 컴파일해 Cloudflare Workers에 배포합니다.
- **/seo-optimize 기반 SEO 값 관리** — 리서치와 키워드는 `/seo-optimize`(미설치 시 자동 clone)가 담당하며, 결과를 `seo.json`(질문형 `titles` 포함)에 기록해 메타 태그, JSON-LD, sitemap, llms.txt를 출력합니다.
- **API 커버리지 및 제거 이력 추적** — `check_coverage.py`가 문서에 누락된 공개 심볼을 찾고 태그를 순회해 제거된 심볼이 사라진 버전을 기록합니다.
- **작성 전 전체 파일 읽기** — 분석기는 읽을 파일 목록의 색인으로만 사용하며, 각 페이지의 소스와 `CLAUDE.md`를 전체 읽어 시그니처뿐 아니라 분기와 경계 조건까지 문서화합니다.
- **템플릿 버전 관리 및 자가 복구** — 실행마다 `TEMPLATE_VERSION`과 CHANGELOG의 호환성 변경 사항에 맞춰 기존 사이트를 정렬하며, 프로젝트별 커스터마이징은 `reminders.md`에 보존됩니다.

## 아키텍처

> [전체 아키텍처](./architecture.ko.md)

```mermaid
graph TB
    User[사용자] -->|/wiki-generate| SKILL[SKILL.md<br/>오케스트레이션]
    SKILL --> Analyze[analyze_project.py<br/>심볼 색인]
    SKILL --> Source[소스 / CLAUDE.md / README<br/>전체 읽기]
    SKILL --> Coverage[check_coverage.py<br/>API 커버리지]
    Analyze --> Pages[pages/slug.md + slug.lang.md]
    Source --> Pages
    Coverage --> Pages
    Pages --> Build[build.js 템플릿]
    SEO["/seo-optimize<br/>리서치 및 계획"] --> SeoJson[seo.json]
    SeoJson --> Build
    Build --> Site[wiki-worker/public<br/>HTML / sitemap / llms.txt / search.json]
```

## 라이선스

이 프로젝트는 [MIT LICENSE](../LICENSE) 라이선스를 따릅니다.

## Author

Just [open an issue](https://github.com/agenvoy/skill-wiki-generate/issues/new) to share an idea.

<a href="https://github.com/agenvoy/skill-wiki-generate/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=agenvoy/skill-wiki-generate&cache_bust=2026-12-07" alt="skill-wiki-generate contributors" />
</a>

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
