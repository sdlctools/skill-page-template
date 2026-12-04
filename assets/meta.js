// What the page says about the skill, from page.json and the skill's front matter: shared by the page
// (assets/page.js) and the publish step (scripts/build.mjs), so a link preview reads like the page.

export const DEFAULT_SKILL = 'skill/SKILL.md';
export const DEFAULT_CONVERSATION = 'conversation/session.jsonl';

/** The page's words: every field of page.json falls back to the skill's front matter, then to a default. */
export const describe = (page, front) => {
    const name = String(front.name ?? '').trim() || 'skill';
    const title = page.title ?? name;
    const accent = page.accent ?? '';
    const text = page.text ?? String(front.description ?? '');
    const heading = accent ? `${title} ${accent}` : title;
    return {
        name,
        eyebrow: page.eyebrow ?? 'A Claude Code skill',
        title,
        accent,
        text,
        documentTitle: `${heading} · a Claude Code skill`,
        description: text.length > 300 ? `${text.slice(0, 297).trimEnd()}…` : text,
    };
};
