# wiki-generate - Documentation

Last updated: 2026-12-07

> Back to [README](../README.md)

## Prerequisites

- An agent harness that loads `SKILL.md` skills and runs shell commands
- Python 3.10 or higher (runs `setup_config.py`, `analyze_project.py`, `check_coverage.py`)
- Node.js and npm (build the docs site, sync release history and NanoMD, submit IndexNow in the target project)
- Git; the target project root must contain `README.md`
- Go toolchain (for Go targets, `check_coverage.py` reads public symbols with `go doc -all`)
- The `seo-optimize` skill (required; cloned automatically from `https://github.com/agenvoy/skill-seo-optimize` when missing, and the run stops if the clone fails)
- macOS `sips` (converts the author avatar into a 192x192 favicon)
- A Cloudflare account (for deployment)
- `GITHUB_TOKEN` or an authenticated `gh` CLI (optional; raises the GitHub API rate limit, required for private repos)

## Installation

`<skills-dir>` is the skill directory your harness scans.

### Clone from GitHub

```bash
git clone https://github.com/agenvoy/skill-wiki-generate.git \
    <skills-dir>/wiki-generate
```

### Verify the Installation

```bash
ls <skills-dir>/wiki-generate/SKILL.md
ls <skills-dir>/wiki-generate/references/templates/build.js
```

Once installed, invoke it in the harness with `/wiki-generate`.

## Configuration

### Author Config (Shared with readme-generate)

Author details live in `~/.skill-readme-generate.json`. If readme-generate is already configured, the same file is reused; otherwise the agent asks for the four required fields and writes them.

```bash
python3 <skills-dir>/wiki-generate/scripts/setup_config.py check
```

| Field | Purpose |
|-------|---------|
| `author_name` | Byline and `meta author` on English and Korean pages (English name first, Chinese name in parentheses, e.g. `Jane Doe (王小明)`) |
| `author_name_zh` | Byline and `meta author` on Chinese and Japanese pages (Chinese name first); falls back to `author_name` when absent |
| `author_email` | Contact information |
| `author_url` | Platform profile; used as the byline author link only when `same_as` has no personal website |
| `github_owner` | Default `{owner}`, byline author handle, and favicon avatar source |
| `same_as` | Required entries for Person `sameAs`; the personal website among them becomes the byline author link |

### Site Config (First Generation per Project)

Stored at the skill level, in a folder named after the first 16 characters of the sha256 of the project root's absolute path, never inside the project:

```bash
PROJECT_HASH=$(printf %s "$(cd <project_root> && pwd -P)" | shasum -a 256 | cut -c1-16)
<skills-dir>/wiki-generate/.doc/$PROJECT_HASH/config.json
```

| Field | Purpose | Default |
|-------|---------|---------|
| `site_name` | Site name (title suffix, byline, `og:site_name`, llms.txt heading); project name only, no `{owner}/` | `{repo}` |
| `domain` | Production domain (canonical, sitemap, llms.txt), no trailing slash | Derived from `wrangler.toml` or the repo homepage; asked when neither works |
| `gtag_id` | Google Analytics ID | Empty string (not injected) |
| `langs` | Site language array (written into `LANGS` in `build.js`, supporting `en`, `zh`, `ja`, `ko`) | Legacy `zh_only: true` → `["zh"]`; otherwise `["en", "zh"]` |
| `project_path` / `repo` | Map a hash back to its project; after a move, the old folder is found by `repo` | Written automatically |
| `relations` | User-specified relations to other projects, written into the designated page | Unset |

`reminders.md` in the same folder records per-project customizations (purpose, `seo.json` fields, and the code to add); they are re-applied after every template copy. A legacy `wiki-worker/.doc/seo/config.json` inside the project is migrated on the first run and then deleted.

### SEO Values (`wiki-worker/seo.json`)

`home_title`, `titles`, `descriptions`, `keywords`, Person/Organization (with per-language `name_<lang>`), OG image, favicon, `x-default`, and AI usage preferences are not part of the site config. Step 8 writes them into `seo.json` from the current `/seo-optimize` results (fields and rules in `references/seo_contract.md`). Without `seo.json`, the build outputs content pages only, with no meta tags, JSON-LD, sitemap, robots.txt, or llms.txt, and the site is not deployable.

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GITHUB_TOKEN` | No | `sync-tags.js` sends `Authorization: Bearer`; falls back to `gh auth token` when unset, or anonymous requests (60 req/h limit; private repos require authentication) |

## Usage

### Basic

```bash
/wiki-generate
```

Run from the target project root:

1. Load the author config; ask for site config on first generation
2. Run `check_coverage.py` to find missing and removed public symbols
3. Build a symbol index with `analyze_project.py`, then read each page's source and `CLAUDE.md` in full
4. Derive the page set (one topic per page, no page cap); copy the templates on first generation, otherwise align them by version and check the CHANGELOG
5. Write `pages/home.md` (mirroring the README without LLM notes or language bars) and every topic page across `LANGS` (ZH first, EN translated, JA/KO translated from EN)
6. Sync GitHub Releases and the NanoMD version, fetch the author avatar favicon, and compile HTML
7. Run `/seo-optimize`, write its results into `seo.json`, then recompile and run the contract checks

### Deploy After the First Generation

```bash
cd wiki-worker
npm install
npm run dev
npm run deploy
```

`npm run deploy` runs `node sync-tags.js` before building, creates the IndexNow key file before deploying, and submits only URLs whose content changed afterward.

### Refresh Specific Pages

```bash
/wiki-generate --only home,configuration
```

Unlisted pages are neither read nor written, and release history is not synced; new pages or pages whose topic changed still go through `/seo-optimize` to fill their `titles`, description, and keywords.

### Custom Page Set

```bash
/wiki-generate --pages getting-started,api-reference,faq
```

### Override the Repository Path

```bash
/wiki-generate github.com/foo/bar
```

### Run the Target Project's Docs Site Manually

```bash
python3 <skills-dir>/wiki-generate/scripts/check_coverage.py . \
    --write-symbols wiki-worker/public/docs/symbols.json
cd wiki-worker
node sync-tags.js
node sync-nanomd.js
node build.js
```

`check_coverage.py` exits 1 and prints `missing`/`removed`/`undocumented_removals` when gaps exist. `build.js` prints `OK: ...` per output; `SKIP: <slug>.md not found` means a NAV entry has no markdown file.

### Migrate SEO Values and Date Hashes from Old Templates

```bash
# Templates < 7.0.0: move SEO constants from build.js into seo.json
node <skills-dir>/wiki-generate/scripts/migrate_seo_json.js wiki-worker/build.js wiki-worker/seo.json

# Templates < 9.0.0: rehash dates.json to markdown-only SHA-256 (add --live to restore unchanged dates from live sitemap)
node <skills-dir>/wiki-generate/scripts/rehash_dates.js wiki-worker --live
```

## Configuration Reference

### Command Arguments

| Argument | Format | Description |
|----------|--------|-------------|
| `REPO_PATH` | `github.com/{owner}/{repo}` | Override the default owner/repo |
| `--only <pages>` | Comma-separated slugs | Regenerate only the listed pages |
| `--pages <list>` | Comma-separated slugs | Override the derived page set |

Argument order does not matter.

### Default Page Set

| Page | slug | Trigger |
|------|------|---------|
| Home | `home` | Always (mirrors `README.md`) |
| Updates | `updates` | Always (generated by `build.js` from `dates.json`, placed in the fixed `Start` group) |
| Getting Started | `getting-started` | Always |
| Architecture | `architecture` | `doc/architecture.md` exists or `CLAUDE.md` describes module relationships; one overview diagram only |
| Core Concepts | `core-concepts` | Non-trivial projects |
| Configuration | `configuration` | `.env.example` exists or environment variables are read in several places |
| CLI Reference | `cli-reference` | Command dispatch or runnable make targets |
| API Reference | `api-reference` | Library projects |

`CLAUDE.md` subsystem sections of 50+ lines become dedicated pages. A page is split into subpages only when its English source exceeds about 6 KB and its sections describe different features; on later runs, splits are confirmed with the user first. Slugs are always lowercase-kebab-case, and non-root language files add a `.<lang>` infix (`.zh`, `.ja`, `.ko`).

### Splitting, Renaming, and Removing Published Pages

Pages recorded in `public/docs/dates.json` are already live, so every change is confirmed with the user first:

| Decision | Written to | Live behavior |
|----------|------------|---------------|
| Split, rename, or merge | `redirects.json` gets `"/old": "/new"` (one entry per live language) | `worker.js` returns 301 and preserves query strings |
| Remove | `removed.json` gets `"/slug"` and `"/<lang>/slug"` for each live language | Returns that language's 404 page (status 404) |

When a live URL is missing from the current pages, `redirects.json`, and `removed.json`, `build.js` aborts with `[Conflict]` and lists the URLs.

### API Coverage (`check_coverage.py`)

| Output Field | Meaning |
|--------------|---------|
| `missing` | Public symbols present in code but absent from the docs |
| `removed` | Identifiers the docs mention that no longer exist in code, with `removed_in` |
| `undocumented_removals` | Historical removals found by walking tags that the docs have not recorded (Go only) |

Go projects get symbols from `go doc -all`; other languages use `analyze_project.py`. The script scans only root-language `<slug>.md` files (no `.` infix in stem), and removal records are marked `Removed in`/`移除於`.

### Built-in Page Behavior

| Behavior | Description |
|----------|-------------|
| Sidebar search | Input at the top of the sidebar (except release pages); loads that language's `search.json` on focus and matches page names, groups, descriptions, keywords, and `##`/`###` headings, requiring every space-separated term; Esc clears, Enter opens the first result |
| Previous/next | Follows NAV order and links only pages that have a markdown file in that language, shown above the byline (except 404 and release pages) |
| Sidebar positioning | Scrolls the current page to the middle of the sidebar on load without scrolling the whole page |
| Language toggle | `.lang-picker` `<select>` dropdown in the header; hidden on single-language sites and release pages |
| Last updated date | Below the h1, taken from the date the markdown-only content hash last changed, matching JSON-LD and sitemap `lastmod` |
| Live examples | Front-end packages' ` ```demo ` fences render an iframe preview with console logs below the code |
| Release history | `/released/` groups tags by minor version; all `/released/*` pages (index and individual releases) are `noindex, follow` and excluded from the sitemap |
| 404 page | Includes the project introduction and docs navigation, `noindex`, served per language prefix |

Every page loads NanoMD (version set by `nanomd/version.json`) and QuickUI 1.0.0.

### Output Structure

| Path | Source | Hand-editable |
|------|--------|---------------|
| `wiki-worker/public/docs/pages/*.md` | Generated by the skill | Yes (the only source) |
| `wiki-worker/seo.json` | Written in Step 8 from `/seo-optimize` results | Maintained by the skill |
| `wiki-worker/redirects.json`, `removed.json` | Written after user approval | Maintained by the skill |
| `wiki-worker/public/docs/tags/*.md`, `manifest.json` | `sync-tags.js` | No |
| `wiki-worker/public/docs/symbols.json` | `check_coverage.py --write-symbols` | No |
| `wiki-worker/public/docs/dates.json` | `build.js` (per-page content hash and dates) | No; deleting it resets every date |
| `wiki-worker/nanomd/version.json`, `parser.css` | `sync-nanomd.js` | No |
| `wiki-worker/public/*.html`, `<lang>/*.html`, `released/*.html`, `404.html` | `build.js` | No |
| `wiki-worker/public/sitemap.xml`, `robots.txt`, `_headers`, `llms.txt`, `llms-full.txt` | `build.js` (requires `seo.json`) | No |
| `wiki-worker/public/search.json`, `<lang>/search.json` | `build.js` | No |
| `wiki-worker/public/favicon.png` | Author avatar (GitHub > X > personal website) converted to a 192x192 PNG | No |
| `wiki-worker/public/docs.css`, `demo.js` | Overwritten from the template on every run (`demo.js` for front-end packages only) | No |
| `wiki-worker/build.js`, `sync-tags.js`, `sync-nanomd.js`, `indexnow.js`, `worker.js`, `package.json`, `wrangler.toml`, `.gitignore` | Copied from the template | Afterward only NAV page data changes; fully realigned when the template version is behind |

### npm Scripts (`wiki-worker/package.json`)

| Script | Behavior |
|--------|----------|
| `npm run build` | `node build.js` |
| `npm run sync-tags` | `node sync-tags.js` |
| `npm run sync-nanomd` | `node sync-nanomd.js`: record the latest NanoMD version, download that version's `parser.css`, and install it |
| `npm run dev` | Build, then `wrangler dev` |
| `npm run deploy` | Sync tags, build, create the IndexNow key, `wrangler deploy`, then submit changed URLs |

### Template Version and CHANGELOG

| Item | Rule |
|------|------|
| `TEMPLATE_VERSION` (`references/templates/build.js`) | Decides whether a project's template is behind; a lower or missing version triggers a re-copy, after which NAV page data and `reminders.md` customizations are restored |
| `references/templates/CHANGELOG.md` | Records only breaking changes that projects must act on; checked item by item on every non-first run, even when versions match (`SKILL.md` rule changes do not bump the version) |
| Maintenance | Changes under `references/templates/` bump the version; any change to `SKILL.md`, `scripts/`, or `references/` updates the CHANGELOG date, and changes projects must act on go under breaking changes |

### SEO/AEO (Step 8)

| State | Behavior |
|-------|----------|
| `seo-optimize` installed | After compiling, derive the legacy URL list and run `/seo-optimize <project_root>` (`wiki-worker/` is planned only, never modified) |
| Not installed | `git clone --depth 1` automatically, then run it |
| Clone fails | Stop and report `[Unavailable] seo-optimize: ...`; a site without SEO output is not deployable |

After `/seo-optimize` finishes, results are applied per "Apply locations" in `references/seo_contract.md`: SEO values go into `seo.json`, content fixes into `pages/*.md`, and template-level specs into `references/templates/` with a version bump, followed by a rebuild and the post-apply checks.

Built-in template output: question-style `titles` from `seo.json` on non-home NAV pages (suffixed with ` | {site_name}`/`｜{site_name}`), canonical and `en`/`zh-Hant-TW`/`ja`/`ko` hreflang, OG/Twitter, exactly one h1 per page, JSON-LD (Person, WebSite, optional Organization; `SoftwareSourceCode` on the home page, `TechArticle` elsewhere), markdown-only content-hash dates, robots.txt, sitemap, `_headers`, llms.txt (with `## Symbols`, `## Release Notes`, and per-language sections) and a Markdown version of every page, and a visible byline.

***

©️ 2026 [Pardn Chiu (邱敬幃)](https://www.linkedin.com/in/pardnchiu)
