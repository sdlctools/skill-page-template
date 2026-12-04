# A landing page for your Claude Code skill

Show people what your skill does: **a real conversation where Claude uses it plays on the page**, next to what it
does, the `SKILL.md` itself, and a one-line install. You add three files; GitHub publishes the page.

**[Use this template](https://github.com/new?template_name=skill-page-template&template_owner=sdlctools)** ·
the example: [`release-notes`](https://sdlctools.github.io/skill-page-template/)

Plain HTML and CSS, nothing to install or build. The conversation is played by
[conversationjs](https://conversationjs.dev)'s `<conversation-player>`.

## With your agent

Open your copy of this repository in Claude Code (or another coding agent) and say:

> Set up this page for my skill `<path to the skill>`, with the conversation where I used it.

[`AGENTS.md`](AGENTS.md) tells it the steps below. It asks you which conversation to use before it reads any.

## By hand

1. **Make your copy.** [Use this template](https://github.com/new?template_name=skill-page-template&template_owner=sdlctools),
   name the repository (it becomes the address: `https://<you>.github.io/<repository>/`), keep it public, then clone it.
2. **Add your skill.** Replace `skill/` with your skill's folder: its `SKILL.md`, and any files beside it.
3. **Add the conversation, masked.** Claude Code keeps each session as a `.jsonl` file under
   `~/.claude/projects/<the project's path, every character but letters and digits as ->/`. Pick the one where you used the skill and **write a masked
   copy**; never commit the original:

    ```sh
    npx --yes -p @conversationjs/redact@0.1 conversationjs-redact ~/.claude/projects/<project>/<session>.jsonl \
        -o conversation/session.jsonl --mask "$HOME" --viewable-only --drop thinking
    ```

    It masks keys, tokens and passwords (`--mask` adds your own patterns: here your home folder). A log also holds
    what the conversation never shows: your account and organisation ids, the raw API requests, backups of edited
    files. `--viewable-only` keeps only what the player shows, and `--drop thinking` empties Claude's thinking.
    **Read the result before you push:** masking is best effort, and the conversation is public once it is on the
    page.

4. **Say what it does** in [`page.json`](page.json): the headline, three promises, three features, a prompt to try.
   Every field is optional; [`page.schema.json`](page.schema.json) lists them. Without it, the page uses your
   skill's `name` and `description`.
5. **Preview:** `npm run preview` (Node, no install) and open http://localhost:8000/. Then `npm run check`.
6. **Publish:** in your repository's **Settings → Pages**, set **Source** to **GitHub Actions**, once. Then push to
   `main`. The workflow checks the conversation is masked, and refuses to publish it if not, then publishes the page.

## What the page shows

| Section       | From                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------- |
| The hero      | `page.json`'s `eyebrow` (`""` leaves it out), `title` and `accent` (each kept on one line: the font fits them), `text` (else the skill's `name` and `description`), and the conversation |
| What it does  | `page.json`'s `features` (left out without them)                                                  |
| The skill     | `SKILL.md`, as a file, with Copy and Download                                                     |
| Install       | `npx skills add <owner>/<repo> -g -a claude-code` (Claude Code), `npx skills add <owner>/<repo>` (it asks which agents), and by hand; or `page.json`'s `install` |

**How it installs:** the [`skills`](https://www.npmjs.com/package/skills) CLI (Node 22.20 or later) installs your
`skill/` folder from this repository, every file in it; the Pages workflow writes the repository's name into the
published `page.json` (`repository`). Its home is elsewhere? Set `installFrom` to what `npx skills add` takes: a
website that lists the skill in `/.well-known/agent-skills/index.json` (`example.com`), another repository
(`owner/repo`), or a `SKILL.md` address. Your own steps instead (a plugin marketplace's `/plugin install`, say): set
`install` in `page.json`.

**Make it yours:** the colours are at the top of [`assets/style.css`](assets/style.css) (`--primary`); the layout is
[`index.html`](index.html). The workflow publishes whatever is in the repository except `scripts/`, the docs and
`package.json`, so images you add are published too.

**A custom domain:** Settings → Pages → Custom domain.

## License

The template: MIT ([`LICENSE`](LICENSE)). Your skill and your page are yours: replace `LICENSE` with your own.
