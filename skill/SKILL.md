---
name: release-notes
description: Writes the changelog entry for a release from the commits since the last tag, in the style the changelog already uses. Use when the user asks for release notes, a changelog entry, or "what changed since the last release".
---

# Release notes

Write the entry for the next release at the top of `CHANGELOG.md`, from the commits since the last tag.

## Steps

1. Find the last release: `git describe --tags --abbrev=0`. If there is no tag, ask which commit to start from.
2. List the commits since it: `git log <tag>..HEAD --no-merges --format="%h %s"`.
3. Read `CHANGELOG.md` and follow its style: its headings, its tense, which kinds of change it lists and which it
   leaves out (dependency bumps, docs and chores usually stay out).
4. Group the commits by what they mean to a user, not by their prefix: **Added**, **Changed**, **Fixed**,
   **Faster**, **Removed**. Write each line for a user of the product: what they can now do, or what no longer goes
   wrong. One line per change; merge commits that are one change.
5. Insert the entry under the title, with the version and today's date. Create `CHANGELOG.md` if there is none.
6. Show the user the entry. **Don't commit, tag or push**: the release is theirs.

## If

- The version isn't given: suggest one from the changes (a feature → minor, only fixes → patch) and ask.
- A commit's subject doesn't say what changed: read its diff (`git show --stat <hash>`) before writing its line.
