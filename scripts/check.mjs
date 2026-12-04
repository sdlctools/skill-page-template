#!/usr/bin/env node
// Checks the page is ready to publish: page.json parses, SKILL.md has a name and a description, and the conversation
// is a session log that is already redacted. The last is the one that matters: this repository is public, so a log
// with a secret, or the account ids and API requests a raw log holds, is public the moment it is pushed. The check
// runs the redactor again over the committed log, with --viewable-only, and fails if it would change anything.
//   node scripts/check.mjs          (the workflow runs it before every deploy)
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseFrontMatter } from '../assets/frontmatter.js';
import { DEFAULT_CONVERSATION, DEFAULT_SKILL } from '../assets/meta.js';

const REDACT = ['--yes', '-p', '@conversationjs/redact@0.1', 'conversationjs-redact'];
/** What writes the conversation (README.md, AGENTS.md): masked, only what the player reads, no thinking. */
const WRITE = `npx ${REDACT.join(' ')} <your-log.jsonl> -o CONVERSATION --mask "$HOME" --viewable-only --drop thinking`;
const failures = [];
const warnings = [];

let page = {};
if (existsSync('page.json')) {
    try {
        page = JSON.parse(readFileSync('page.json', 'utf8'));
    } catch (error) {
        failures.push(`page.json isn't valid JSON: ${error.message}`);
    }
}

const skill = page.skill ?? DEFAULT_SKILL;
if (!existsSync(skill)) failures.push(`The skill is missing: add it as ${skill}.`);
else {
    const { data } = parseFrontMatter(readFileSync(skill, 'utf8'));
    if (!data.name || !data.description) failures.push(`${skill} needs a front matter with a name and a description.`);
}

const conversation = page.conversation ?? DEFAULT_CONVERSATION;
if (!existsSync(conversation)) failures.push(`The conversation is missing: add a redacted session log as ${conversation}.`);
else {
    const text = readFileSync(conversation, 'utf8');
    const lines = text.replaceAll('\r\n', '\n').split('\n').filter((line) => line.trim() !== '');
    const bad = lines.findIndex((line) => {
        try {
            JSON.parse(line);
            return false;
        } catch {
            return true;
        }
    });
    if (lines.length === 0) failures.push(`${conversation} is empty.`);
    else if (bad !== -1) failures.push(`${conversation} isn't a session log: line ${bad + 1} isn't JSON.`);
    else {
        const run = spawnSync(process.env.REDACT_COMMAND ?? 'npx', [...(process.env.REDACT_COMMAND ? [] : REDACT), conversation, '--viewable-only'], {
            encoding: 'utf8',
            maxBuffer: 1 << 30,
        });
        if (run.status !== 0) failures.push(`The redactor didn't run (exit ${run.status ?? run.error?.message}):\n${run.stderr}`);
        else {
            const redacted = run.stdout.split('\n').filter((line) => line.trim() !== '');
            const changed = redacted.length !== lines.length || redacted.some((line, i) => line !== lines[i]);
            if (changed)
                failures.push(
                    `${conversation} isn't redacted: the redactor would still take things out of it or mask them.\n` +
                        `${run.stderr.trim()}\n` +
                        `Write the masked copy over it and read it before you push:\n` +
                        `  ${WRITE.replace('CONVERSATION', conversation)}\n` +
                        `If you already pushed the unmasked log, it is in the repository's history: rotate the secrets it held.`,
                );
            const homes = new Set(text.match(/\/(?:home|Users)\/[\w.-]+/g) ?? []);
            if (homes.size > 0)
                warnings.push(
                    `${conversation} shows your home directory (${[...homes].join(', ')}). It isn't a secret, but you can hide it: ` +
                        `add --mask '${[...homes][0]}' to the redact command.`,
                );
        }
    }
}

for (const warning of warnings) console.warn(`warning: ${warning}`);
if (failures.length > 0) {
    for (const failure of failures) console.error(`✗ ${failure}`);
    process.exit(1);
}
console.log(`✓ Ready to publish: ${skill}, ${conversation} (redacted)${existsSync('page.json') ? ', page.json' : ''}.`);
