# Setting up this page: instructions for a coding agent

This repository is a landing page for one Claude Code skill. The user wants it to show **their** skill and **a
conversation where they used it**, then publish it on GitHub Pages. Do the steps below in order. The page is plain
HTML (`index.html`, `assets/`); you shouldn't need to change it.

## Rules

- **Ask before you read any conversation log.** Logs under `~/.claude/projects/` hold everything the user did in
  those sessions. Don't list, open or search them until the user has said which project or session to use; then
  read only that one.
- **Never commit or push an unmasked log.** This repository is public: a pushed file stays in its history even after
  it is deleted. Only `conversation/session.jsonl`, written by the redactor, goes into the repository. Keep any other
  copy outside it, or name it `*.raw.jsonl` (ignored).
- **Show the user the masked conversation's prompts and anything that looks personal before you commit it**
  (names, emails, customer or company names, internal URLs, file contents). Mask more on request with `--mask`.
- Don't push, and don't change the repository's settings, unless the user asks.

## Steps

1. **The skill.** Ask where the skill is if they haven't said (often `~/.claude/skills/<name>/` or
   `<project>/.claude/skills/<name>/`). Replace the example in `skill/` with that folder's files. `SKILL.md` must
   have a front matter with `name` and `description`.

2. **The conversation.** Ask which session used the skill. Claude Code writes each session to
   `~/.claude/projects/<project path, every character but letters and digits as ->/<session id>.jsonl`; the user can give the path, the
   session id (`/status` shows it), or the project and roughly when. With their go-ahead you may list that one
   project folder's files by date and show each one's first prompt so they can pick. Then write the masked copy:

    ```sh
    npx --yes -p @conversationjs/redact@0.1 conversationjs-redact <the session's .jsonl> \
        -o conversation/session.jsonl --mask "$HOME" --viewable-only --drop thinking
    ```

    `--viewable-only` keeps only what the player shows: a raw log also holds the user's account and organisation
    ids, the raw API requests and backups of edited files. `--drop thinking` empties Claude's thinking, which the page
    doesn't show; leave it out only if the user asks. Read the summary it prints (what it took out, then what it
    masked). Check the result for what masking can't know is private (see Rules), and add
    `--mask '<pattern>'` (a JavaScript regex, repeatable) for anything the user wants hidden.

3. **The words.** Fill `page.json` from the skill (see `page.schema.json`): `title` (a few words) and `accent`
   (its end, shown in colour) as one short headline, `text` (two sentences: what it does, for whom), three
   `promises` (four words or so each), three `features` (`title` and `text`), `try` (a prompt that triggers the skill,
   ideally the one from the conversation), `links.source` (the skill's repository, if it has one), and
   `player.windowTitle` (for example `~/<project> — claude`). Write like the skill's author would; show the user
   the headline and promises. Leave `install` out: the page installs the whole `skill/` folder from this repository
   with `npx skills add <owner>/<repo>` (the Pages workflow fills in the repository). If the skill is published
   elsewhere (a website that lists it, another repository), set `installFrom` to that instead.

4. **Check it.** `npm run check` must print `✓ Ready to publish`. `npm run preview` serves the page at
   http://localhost:8000/; open it (or ask the user to) and confirm the conversation plays and nothing says the page
   isn't set up.

5. **Commit** the changes (`skill/`, `conversation/session.jsonl`, `page.json`) with a short message.

6. **Publish, when the user asks.** Pages must be on, with GitHub Actions as its source, once per repository:

    ```sh
    gh api -X POST "repos/{owner}/{repo}/pages" -f build_type=workflow
    ```

    (or Settings → Pages → Source: GitHub Actions). Then `git push`. The **Publish the page** workflow runs the same
    check and fails rather than publish an unmasked log; when it passes, the page is at
    `https://<owner>.github.io/<repo>/` (`gh api "repos/{owner}/{repo}/pages" --jq .html_url`).

## If something fails

- `✗ … isn't redacted`: the committed log has something the redactor would mask or take out. Write the masked copy
  again from the original (step 2). If the unmasked log was already pushed, tell the user: the secrets it held must be rotated.
- The page shows "This page isn't set up yet": it lists the missing file.
- The workflow fails at `configure-pages`: Pages isn't on (step 6).
