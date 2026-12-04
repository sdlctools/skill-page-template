// Fills the page from page.json and the skill's SKILL.md, and plays the conversation. Nothing to build: edit those
// files and reload. A file that can't be read shows a notice naming it at the top of the page.
import { parseFrontMatter } from './frontmatter.js';
import { DEFAULT_CONVERSATION, DEFAULT_SKILL, describe } from './meta.js';

const slot = (name) => document.querySelector(`[data-slot="${name}"]`);
const problems = [];
const copies = new Map(); // what each copy button copies

const CHECK =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>';
const COPY =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>';

const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const fetchText = async (path) => {
    try {
        const response = await fetch(path, { cache: 'no-cache' });
        return response.ok ? await response.text() : undefined;
    } catch {
        return undefined;
    }
};

const showProblems = () => {
    const notice = slot('notice');
    if (problems.length === 0) return;
    notice.innerHTML = `<p><strong>This page isn't set up yet.</strong> See README.md:</p><ul>${problems.map((p) => `<li>${p}</li>`).join('')}</ul>`;
    notice.hidden = false;
};

const toast = (message) => {
    const element = slot('toast');
    element.textContent = message;
    element.classList.add('shown');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => element.classList.remove('shown'), 1800);
};

/** page.json: optional; every field has a default. */
const readPage = async () => {
    const text = await fetchText('page.json');
    if (text === undefined) return {};
    try {
        return JSON.parse(text);
    } catch (error) {
        problems.push(`<code>page.json</code> isn't valid JSON: ${escape(error.message)}`);
        return {};
    }
};

/** The SKILL.md source, its front matter tinted and its headings marked. */
const renderSource = (text, raw) => {
    const body = escape(text.slice(raw.length).replace(/^\n+/, '')).replace(/^(#{1,6} .*)$/gm, '<span class="heading">$1</span>');
    return (raw ? `<span class="front-matter">${escape(raw.trimEnd())}</span>` : '') + body;
};

/**
 * The install: the steps, the hero's one command, and the other ways (another agent, by hand). page.json's own
 * `install` replaces all three. By default the skills CLI (npmjs.com/package/skills) installs from `installFrom` if
 * set (a website that lists the skill, say), else from the repository (`repository`, written by the Pages build):
 * the whole skill folder. Without either (a local preview), from the
 * SKILL.md this page serves.
 */
const installPlan = (page, words, skillUrl) => {
    if (Array.isArray(page.install) && page.install.length > 0) {
        const steps = page.install.map((step, index) =>
            typeof step === 'string' ? { title: index === 0 ? 'Add it to Claude Code' : `Step ${index + 1}`, code: step } : step,
        );
        return { steps, quick: steps[0].code };
    }
    const isRepository = (value) => typeof value === 'string' && /^[\w.-]+\/[\w.-]+$/.test(value);
    // Anything `npx skills add` takes, one word: owner/repo, a website (example.com), an address
    const installFrom = typeof page.installFrom === 'string' && /^[^\s'"`<>;&|$]+$/.test(page.installFrom) ? page.installFrom : undefined;
    const repository = installFrom ? (isRepository(installFrom) ? installFrom : undefined) : isRepository(page.repository) ? page.repository : undefined;
    const source = installFrom ?? repository ?? skillUrl;
    const target = `<code>~/.claude/skills/${escape(/^[\w.-]+$/.test(words.name) ? words.name : '<name>')}/</code>`;
    const folder = (page.skill ?? DEFAULT_SKILL).replace(/\/?SKILL\.md$/, '');
    const byHand = repository
        ? `By hand: copy the repository's <a href="https://github.com/${repository}/tree/HEAD/${escape(folder)}"><code>${escape(folder)}/</code></a> folder to ${target}.`
        : `By hand: save the skill's file (Download, above) in ${target}.`;
    return {
        steps: [
            { title: 'Add it to Claude Code', code: `npx skills add ${source} -g -a claude-code` },
            { title: 'Start Claude Code', code: 'claude' },
        ],
        quick: `npx skills add ${source}`,
        other: {
            code: `npx skills add ${source}`,
            text: 'Another agent, or only this project? Without the flags, the command asks which agents and where:',
            byHand,
        },
    };
};

/** A command for display: each word kept whole (a line breaks between words, not at a word's hyphen or slash). */
const commandHtml = (code) => code.replace(/\S+/g, (word) => `<span class="word">${escape(word)}</span>`);

const codeBlock = (code, key, label) => {
    copies.set(key, code);
    return `<div class="code"><pre><code>${commandHtml(code)}</code></pre><button class="icon-button small" type="button" data-copy="${key}" aria-label="${escape(label)}">${COPY}</button></div>`;
};

/**
 * The headline's two lines (the title, the accent) each on one line: the font shrinks until the longer fits the
 * column. Below 28 px (a long headline on a phone) it wraps at the stylesheet's size instead.
 */
const MIN_HEADLINE_PX = 28;
const fitHeadline = () => {
    const h1 = document.querySelector('#hero-heading');
    h1.style.fontSize = '';
    h1.classList.add('one-line');
    const ratio = h1.clientWidth / h1.scrollWidth;
    if (ratio >= 1) return;
    const size = Math.floor(parseFloat(getComputedStyle(h1).fontSize) * ratio);
    if (size >= MIN_HEADLINE_PX) h1.style.fontSize = `${size}px`;
    else h1.classList.remove('one-line');
};

const setTheme = (theme) => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('conversation-player')?.setAttribute('theme', theme);
    document.querySelector('[data-action="theme"]').setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
};

const fill = async () => {
    const page = await readPage();
    const skillPath = page.skill ?? DEFAULT_SKILL;
    const skillText = await fetchText(skillPath);
    if (skillText === undefined) problems.push(`The skill isn't there: add it as <code>${escape(skillPath)}</code>.`);
    const { data: front, raw } = parseFrontMatter(skillText ?? '');
    if (skillText !== undefined && (!front.name || !front.description))
        problems.push(`<code>${escape(skillPath)}</code> needs a front matter with a <code>name</code> and a <code>description</code>.`);
    const words = describe(page, front);

    document.title = words.documentTitle;
    document.querySelector('meta[name="description"]').content = words.description;
    slot('name').textContent = words.name;
    slot('eyebrow').textContent = words.eyebrow;
    slot('eyebrow').hidden = words.eyebrow === '';
    slot('title').textContent = words.title;
    slot('accent').textContent = words.accent;
    fitHeadline();
    slot('text').textContent = words.text;

    const promises = (page.promises ?? []).slice(0, 3);
    slot('promises').innerHTML = promises.map((p) => `<li>${CHECK}<span>${escape(p)}</span></li>`).join('');

    const features = (page.features ?? []).slice(0, 3);
    for (const element of document.querySelectorAll('[data-when="features"]')) element.hidden = features.length === 0;
    slot('features').innerHTML = features
        .map((f, i) => `<li><span class="number">0${i + 1}</span><h3>${escape(f.title)}</h3><p>${escape(f.text)}</p></li>`)
        .join('');

    if (page.links?.source) {
        slot('source').href = page.links.source;
        slot('source').hidden = false;
        slot('source').setAttribute('aria-label', 'View source');
        // The GitHub mark only for a repository on GitHub
        // (an <svg> has no hidden property: the attribute itself)
        slot('source').querySelector('.github').toggleAttribute('hidden', !/^https:\/\/(www\.)?github\.com\//.test(page.links.source));
    }
    if (page.links?.authorName) {
        slot('author').innerHTML = page.links.author
            ? `By <a href="${escape(page.links.author)}">${escape(page.links.authorName)}</a>`
            : `By ${escape(page.links.authorName)}`;
    }

    // The skill, as a file
    const skillUrl = new URL(skillPath, location.href).href;
    slot('skill-path').textContent = skillPath;
    slot('skill-download').href = skillPath;
    slot('skill-source').innerHTML = skillText === undefined ? '' : renderSource(skillText.replace(/^﻿/, '').replaceAll('\r\n', '\n'), raw);
    copies.set('skill-source', skillText ?? '');
    const source = slot('skill-source');
    const more = document.querySelector('[data-action="expand"]');
    more.hidden = source.scrollHeight <= source.clientHeight + 4;

    // Install
    const { steps, quick, other } = installPlan(page, words, skillUrl);
    copies.set('quick-install', quick);
    slot('quick-install').innerHTML = commandHtml(quick.split('\n')[0]);
    slot('quick-install').title = quick;
    slot('install').innerHTML = steps
        .map((step, i) => `<li><h3>${escape(step.title ?? `Step ${i + 1}`)}</h3>${codeBlock(step.code, `install-${i}`, `Copy step ${i + 1}`)}</li>`)
        .join('');
    slot('install-other').hidden = !other;
    if (other) slot('install-other').innerHTML = `<p>${other.text}</p>${codeBlock(other.code, 'install-other', 'Copy the command')}<p>${other.byHand}</p>`;
    document.querySelector('[data-when="try"]').hidden = !page.try;
    slot('try').textContent = page.try ?? '';

    // The conversation
    const options = page.player ?? {};
    const player = document.createElement('conversation-player');
    player.setAttribute('src', page.conversation ?? DEFAULT_CONVERSATION);
    player.setAttribute('theme', document.documentElement.dataset.theme);
    player.setAttribute('rows', String(options.rows ?? 18));
    player.setAttribute('speed', String(options.speed ?? 1));
    player.setAttribute('window-title', options.windowTitle ?? `${words.name} — claude`);
    player.setAttribute('label', `A Claude Code session using the ${words.name} skill`);
    if (options.loop !== false) player.setAttribute('loop', '');
    if (options.showThinking) player.setAttribute('show-thinking', '');
    player.addEventListener('error', () => {
        problems.push(
            `The conversation can't be played: add a redacted session log as <code>${escape(page.conversation ?? DEFAULT_CONVERSATION)}</code>.`,
        );
        showProblems();
    });
    slot('player').replaceChildren(player);

    showProblems();
};

document.addEventListener('click', async (event) => {
    const target = event.target.closest('[data-copy], [data-action]');
    if (!target) return;
    if (target.dataset.copy) {
        try {
            await navigator.clipboard.writeText(copies.get(target.dataset.copy) ?? '');
            toast('Copied');
        } catch {
            toast("Couldn't copy: select the text instead");
        }
    } else if (target.dataset.action === 'theme') {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('skill-page-theme', next);
        setTheme(next);
    } else if (target.dataset.action === 'expand') {
        target.closest('.window').classList.add('open');
        target.hidden = true;
    }
});

setTheme(document.documentElement.dataset.theme);
new ResizeObserver(fitHeadline).observe(document.querySelector('.hero-words'));
fill();
