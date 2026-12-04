// The front matter of a SKILL.md: the YAML block between the first two `---` lines. Reads the top-level keys with a
// text value (plain, quoted, or a `|` / `>` block), which is what a skill's front matter holds (`name`,
// `description`, …); nested maps and lists are skipped. Shared by the page (assets/page.js) and scripts/*.mjs.

const unquote = (value) => {
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
        try {
            return JSON.parse(value);
        } catch {
            return value.slice(1, -1);
        }
    }
    if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
    return value;
};

/** `{ data, body, raw }`: the front matter's text values, the Markdown after it, and the front matter's own text. */
export const parseFrontMatter = (text) => {
    const source = text.replace(/^﻿/, '').replaceAll('\r\n', '\n');
    const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(source);
    if (!match) return { data: {}, body: source, raw: '' };
    const lines = match[1].split('\n');
    const data = {};
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const key = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/.exec(line);
        if (!key) continue;
        const value = (key[2] ?? '').replace(/\s+#.*$/, '').trim();
        const block = /^([|>])[+-]?$/.exec(value);
        if (block) {
            const parts = [];
            while (i + 1 < lines.length && (lines[i + 1].trim() === '' || /^\s/.test(lines[i + 1]))) {
                i += 1;
                parts.push(lines[i].trim());
            }
            data[key[1]] =
                block[1] === '|'
                    ? parts.join('\n').trim()
                    : parts
                          .join('\n')
                          .trim()
                          .replace(/([^\n])\n(?=[^\n])/g, '$1 ');
        } else if (value !== '') {
            let full = value;
            while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) {
                i += 1;
                full += ` ${lines[i].trim()}`; // a plain value folded over several lines
            }
            data[key[1]] = unquote(full);
        } else {
            while (i + 1 < lines.length && /^\s/.test(lines[i + 1])) i += 1; // a nested map or list: skipped
        }
    }
    return { data, body: source.slice(match[0].length), raw: match[0] };
};
