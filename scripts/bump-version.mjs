import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const filePath = resolve(import.meta.dirname, "../src/ytsongx/buildInfo.json");

let major = 1;
let minor = 0;
let patch = 0;

if (existsSync(filePath)) {
  try {
    const raw = JSON.parse(readFileSync(filePath, "utf-8"));
    const parts = String(raw?.version || "1.0.0")
      .replace(/^v/i, "")
      .split(".")
      .map((n) => parseInt(n, 10));
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
      [major, minor, patch] = parts;
    }
  } catch {
    // Fall back to 1.0.0 if file is unreadable
  }
}

patch += 1;

const nowIso = new Date().toISOString();
const today = nowIso.slice(0, 10);

const next = {
  version: `${major}.${minor}.${patch}`,
  updatedAt: nowIso,
};

writeFileSync(filePath, JSON.stringify(next, null, 2) + "\n", "utf-8");

const sitemapFiles = [
  resolve(import.meta.dirname, "../public/sitemap.xml"),
  resolve(import.meta.dirname, "../public/sitemap-index.xml"),
];
for (const sitemapPath of sitemapFiles) {
  if (existsSync(sitemapPath)) {
    const xml = readFileSync(sitemapPath, "utf-8").replace(
      /<lastmod>[^<]*<\/lastmod>/g,
      `<lastmod>${today}</lastmod>`,
    );
    writeFileSync(sitemapPath, xml, "utf-8");
  }
}

const humansPath = resolve(import.meta.dirname, "../public/humans.txt");
if (existsSync(humansPath)) {
  const txt = readFileSync(humansPath, "utf-8").replace(
    /^Last update:\s*.*$/m,
    `Last update: ${today}`,
  );
  writeFileSync(humansPath, txt, "utf-8");
}

console.log(`🏷️  YTSongX version bumped to v${next.version} (${next.updatedAt})`);

