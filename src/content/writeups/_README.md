Writeups go here as markdown files with frontmatter: `title`, `date`, `tags`, `summary` (and optional `draft: true`).

Writeups are switched off for now (`features.writeups` in `src/data/site.ts`). While it's off, or while this
folder has no non-draft post, there is no nav link, homepage section, `/writeups` route, sitemap entry or
Ctrl+K entry. To launch: add a post, set `features.writeups` to `true`, restart the dev server.
Files starting with an underscore (like this one) are ignored by the collection.
