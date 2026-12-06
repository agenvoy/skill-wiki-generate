#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith("--"));
const useLive = args.includes("--live");
if (!dir) {
  console.error("[Invalid] rehash_dates: usage: node rehash_dates.js <wiki-worker dir> [--live]");
  process.exit(1);
}

const buildPath = path.join(dir, "build.js");
const datesPath = path.join(dir, "public/docs/dates.json");
const publicDir = path.join(dir, "public");
for (const p of [buildPath, datesPath, publicDir]) {
  if (!fs.existsSync(p)) {
    console.error(`[Not found] rehash_dates: ${p}`);
    process.exit(1);
  }
}

const buildSrc = fs.readFileSync(buildPath, "utf-8");
const domain = (buildSrc.match(/const DOMAIN = "([^"]+)"/) || [])[1] || "";
const zhOnly = /const ZH_ONLY = true/.test(buildSrc);
const langs = JSON.parse((buildSrc.match(/const LANGS = (\[[^\]]*\]);/) || [])[1] || "null") || (zhOnly ? ["zh"] : ["en", "zh"]);
const dates = JSON.parse(fs.readFileSync(datesPath, "utf-8"));
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

function prefixOf(lang) {
  return lang !== "en" && langs.slice(1).includes(lang) ? `/${lang}` : "";
}

function mirrorPath(key) {
  const [lang, slug] = key.split(":");
  return `${prefixOf(lang)}${slug === "home" ? "/index" : `/${slug}`}.md`;
}

function sourceOf(key) {
  const [, slug] = key.split(":");
  if (!slug || slug === "updates" || slug === "404") return null;
  const p = path.join(publicDir, mirrorPath(key));
  return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : null;
}

function urlsOf(key) {
  const [lang, slug] = key.split(":");
  const base = `${domain}${prefixOf(lang)}`;
  return {
    page: slug === "home" ? `${base}/` : `${base}/${slug}`,
    md: `${domain}${mirrorPath(key)}`,
  };
}

async function fetchText(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

(async () => {
  let lastmod = {};
  if (useLive) {
    if (!domain) {
      console.error("[Invalid] rehash_dates: DOMAIN not found in build.js");
      process.exit(1);
    }
    const sitemap = await fetchText(`${domain}/sitemap.xml`);
    if (!sitemap) {
      console.error(`[Unavailable] rehash_dates: ${domain}/sitemap.xml`);
      process.exit(1);
    }
    for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)) lastmod[m[1]] = m[2];
  }

  let rehashed = 0;
  const restored = [];
  const changed = [];
  for (const key of Object.keys(dates)) {
    const md = sourceOf(key);
    if (md === null) continue;
    const entry = dates[key];
    entry.hash = crypto.createHash("sha256").update(md).digest("hex");
    rehashed++;
    if (!useLive || entry.modified !== today) continue;
    const { page, md: mdUrl } = urlsOf(key);
    const live = lastmod[page];
    if (!live || live >= today) continue;
    const liveMd = await fetchText(mdUrl);
    if (liveMd === md) {
      entry.modified = live < entry.published ? entry.published : live;
      restored.push(key);
    } else {
      changed.push(key);
    }
  }

  fs.writeFileSync(datesPath, JSON.stringify(dates, null, 2) + "\n");
  console.log(`rehashed: ${rehashed}`);
  if (useLive) {
    console.log(`restored: ${restored.length}`);
    console.log(`content changed since deploy: ${changed.join(", ") || "none"}`);
  }
})();
