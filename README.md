# Portfolio

Personal portfolio of Aaftab Ahmad Khan, built with Angular 22 and published to
GitHub Pages at <https://aaftabk-gt.github.io/>.

## Updating the content

All text lives in JSON files in [`src/content/`](src/content/). Edit them and rebuild; nothing
else needs to change. The build fails if a file doesn't match the types in
[`src/app/core/models.ts`](src/app/core/models.ts).

| File | What it holds |
| --- | --- |
| `site.json` | Name, initials, roles, headline, location, time zone (for the contact card clock), email, `photo`, social links, hero `impact` stats, SEO |
| `about.json` | Résumé `summary`, About paragraphs and the three `pillars` (icon `server`/`shield`/`code`, text, tools) |
| `skills.json` | Skill groups; `icon` is optional |
| `experience.json` | Jobs. Dates are `YYYY-MM`; `"end": null` means current. Durations and the "years in production IT" figure are calculated. |
| `education.json` | Degrees and schools |
| `courses.json` | Training and courses |
| `projects.json` | Projects. Each gets a page at `/projects/<slug>` (slug defaults to the title). `category` drives the organisation filter and links the project to the matching job; `"featured": true` makes a case-study card; `metric`, `ongoing` and `details` (extra paragraphs for the project page) are optional. |

## Content editor (/admin)

<https://aaftabk-gt.github.io/admin> edits the same JSON files in the browser and saves them to
GitHub as one commit, which republishes the site in about 3 minutes. It isn't linked from the
site and is hidden from search engines.

- **Sign in** with a fine-grained GitHub token: *Only select repositories* →
  `aaftabk-gt.github.io`, permission **Contents: Read and write** (plus **Actions: Read-only**
  to see when the site is live). The token stays in that browser; revoke it on GitHub if the
  device is lost.
- Every field is checked before saving (required fields, `YYYY-MM` dates, links, unique project
  pages). If a file changed on GitHub after the editor loaded it, saving is refused rather
  than overwriting it.
- It can't rebuild the **CV PDF**. Sections that also appear in the CV say so; keep
  `cv/resume.tex` in step and run `npm run cv`.
- Edits are commits on GitHub: run `git pull` before changing files on your PC.
- Fields are described in [`src/app/admin/schema.ts`](src/app/admin/schema.ts). When you add a
  field to `models.ts`, add it there too.

## Pages

- `/`: the portfolio. "Discuss a similar project" on a project page links to
  `/?about=<title>#contact`, which prefills the contact form's message.
- `/projects/<slug>`: one case-study page per project
- `/resume`: the CV as a web page, generated from the same JSON
- `/admin`: the content editor (browser-only, not indexed)

## Contact form

GitHub Pages can't send email, so messages go through [Formspree](https://formspree.io)
(free for 50 messages a month, with spam filtering):

1. Sign up at formspree.io with the address that should receive messages, and create a form.
2. Copy its endpoint, e.g. `https://formspree.io/f/abcdwxyz`, into `contactForm` in
   `src/content/site.json`.
3. Rebuild and deploy, then send yourself a test message. Formspree asks you to confirm
   the first one by email.

While `contactForm` is empty, the form opens the visitor's own email app with the message
filled in instead. A hidden `_gotcha` field catches spam bots.

## The downloadable CV

Every "Download CV" button serves `public/cv/Aaftab-Ahmad-Khan-CV.pdf`. The master copy is
[`cv/resume.tex`](cv/resume.tex); [`cv/resume.html`](cv/resume.html) reproduces it, so the
PDF can be built without a LaTeX install:

```bash
npm run cv     # cv/resume.html → public/cv/Aaftab-Ahmad-Khan-CV.pdf (needs Edge or Chrome)
```

The page size is A4 (`a4paper` in the .tex, `@page { size: A4 }` in the .html) and the CV fits on two pages.

When you change the CV, edit both files, run `npm run cv`, and commit the PDF. The build
fails if the PDF is missing.

All of them are prerendered at build time, and `postbuild` writes `sitemap.xml`.

Images go in [`public/images/`](public/images/). `og-image.webp` (1200×630) is the link-preview
image; regenerate it if the hero changes.

## Development

```bash
npm install
npm start          # http://localhost:4200
npm test           # unit tests (Vitest)
npm run lint
npm run build      # static, prerendered output in dist/portfolio-app/browser
```

## Deployment

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which lints,
tests, builds and publishes to GitHub Pages. In the repository settings, set
**Pages → Source** to **GitHub Actions**.

The repository is `aaftabk-gt/aaftabk-gt.github.io`, so the site is served from the root of
<https://aaftabk-gt.github.io/>. `siteUrl` in `site.json` drives the canonical links, sitemap and
robots.txt. If you move the site to a project repository (served under `/<repo>/`), also set
`baseHref` to `/<repo>/` in the production configuration in `angular.json`.

## Architecture

- Standalone components, signals, zoneless change detection, `OnPush` everywhere
- Every page is prerendered to static HTML (good for SEO and link previews), then hydrated
- `src/app/core`: content, theme, SEO and scroll-spy services
- `src/app/shared`: section, icon, monogram, social links, reveal-on-scroll
- `src/app/layout`: header, footer, scroll progress, and a Ctrl/⌘ K command palette
- `src/app/features`: one component per page section
- `src/app/admin`: the content editor (lazy-loaded; schema-driven forms, GitHub API)
- No UI library: design tokens and themes are CSS custom properties in `src/styles.scss`
- Fonts: Inter and JetBrains Mono (variable, self-hosted via Fontsource)
