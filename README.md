# bpdeepak.github.io

The source of https://bpdeepak.github.io. One page, no build step, no dependencies.

- `index.html` — the page: work, publication, skills, education, contact
- `styles.css` — tokens for light and dark, layout, type
- `main.js` — the theme toggle (the choice is remembered; with no stored choice it follows the OS)
- `instrument-serif-latin.woff2`, `inter-latin.woff2` — the two typefaces, self-hosted so the page makes no third-party request
- `og.png` — the 1200×630 preview card for link shares
- `apple-touch-icon.png`, `favicon-32.png` — the 180×180 home-screen icon and a PNG fallback for the SVG favicon
- `resume.pdf` — the PDF behind the résumé link
- `check.mjs` — the project's only test: metadata, local files, anchors, placeholders, external links

## Checks

```
node check.mjs           # structure, metadata, local files, anchors
node check.mjs --links   # also request every external link
```

No packages to install. It exits non-zero on a problem, so it can gate a publish.

## Editing

To change a project, edit the matching `<article>` in `index.html`. Everything factual there is taken from the public repositories; when a repository's status changes, change the status line with it.

Deployment is GitHub Pages from the repository root on the default branch. There is no workflow and no build; a push to `main` is the deploy.
