#!/usr/bin/env node
// Writes the site to publish into a folder (default _site): this repository's files, without the ones that are only
// for its maintainers, and with the page's title and description written into index.html's <head>, so link previews
// (which don't run the page's script) show them too.
//   node scripts/build.mjs [_site]
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontMatter } from '../assets/frontmatter.js';
import { DEFAULT_SKILL, describe } from '../assets/meta.js';

const out = process.argv[2] ?? '_site';
const LEFT_OUT = new Set(['.git', '.github', '.gitignore', 'node_modules', 'scripts', 'README.md', 'AGENTS.md', 'CLAUDE.md', 'LICENSE', 'package.json', out]);

rmSync(out, { recursive: true, force: true });
for (const entry of readdirSync('.')) if (!LEFT_OUT.has(entry)) cpSync(entry, join(out, entry), { recursive: true });

const page = existsSync('page.json') ? JSON.parse(readFileSync('page.json', 'utf8')) : {};
const skill = page.skill ?? DEFAULT_SKILL;
const { data } = parseFrontMatter(existsSync(skill) ? readFileSync(skill, 'utf8') : '');
const words = describe(page, data);

const attr = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const html = readFileSync(join(out, 'index.html'), 'utf8')
    .replace(/<title>[^<]*<\/title>/, `<title>${attr(words.documentTitle)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${attr(words.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${attr(words.documentTitle)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${attr(words.description)}" />`);
writeFileSync(join(out, 'index.html'), html);

// The repository, so the install command is `npx skills add <owner>/<repo>`: GitHub Actions knows it, the page
// itself doesn't (on a custom domain its address doesn't say). page.json's own `repository` wins.
const repository = page.repository ?? process.env.GITHUB_REPOSITORY;
if (repository && !page.repository) writeFileSync(join(out, 'page.json'), `${JSON.stringify({ ...page, repository }, null, 4)}\n`);

const from = page.installFrom ?? repository;
console.log(`✓ ${out}/: "${words.documentTitle}"${from ? `, installed from ${from}` : ''}`);
