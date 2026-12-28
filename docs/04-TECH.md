# 04 – Technology and coding conventions

## 1. The settled stack

| Thing | Used for |
|---|---|
| **Astro** (latest stable), `output: "static"` | the site framework, static page generation, content collections |
| **Starlight** (`@astrojs/starlight`, latest stable) | the layout of the lesson and chapter pages only: sidebar, header, search, table of contents, previous/next |
| `@astrojs/starlight-tailwind` | Starlight's official bridge so Tailwind v4 classes and Starlight's styles work together |
| **Pagefind** (bundled with Starlight) | full-text search, built at `npm run build` into `dist/pagefind/` |
| **React** (Astro islands) | interactive parts only |
| **TypeScript** strict | all code |
| **Tailwind CSS v4** | styling, tokens in `@theme` |
| **shadcn/ui** | base components (added with the shadcn CLI) |
| **Motion** (`motion`, imported from `motion/react`) | motion inside React |
| **Lucide** (`lucide-react`) | icons |
| **Shiki** (bundled with Astro) | code highlighting at build time |
| Astro's Markdown processor (built in) | renders the guide files; driven by `src/lib/chapter-loader.ts` with smart punctuation off |
| **zod** (via `astro:content`) | data schema validation |
| **Playwright** (devDependency only) | screenshots, automated checks |
| Optional, only once the 3D milestone is approved: `three`, `@react-three/fiber`, `@react-three/drei` | the 3D hero scene |

To add any other library: stop, state its name, what it is for, how many extra KB (gzip), and whether there is a way to do without it; wait for my agreement; then record it in `memory/DECISIONS.md`.

Versions: use `npm`; record the required Node version in `.nvmrc` and in `package.json` `engines`; lock with `package-lock.json`. Never take a major version bump without asking.

## 2. Directory layout

```text
.
├── AGENTS.md, CLAUDE.md, GUIDE.md, CHANGELOG.md
├── docs/                    ← the rules (this file and its siblings)
│   └── workflows/           ← the procedures behind the / commands
├── memory/                  ← project memory: PLAN, ACTIVE, DECISIONS
├── .opencode/commands/      ← / commands for OpenCode (they only point at docs/workflows)
├── .claude/commands/        ← / commands for Claude Code (they only point at docs/workflows)
├── inbox/                   ← I drop progress .md files here
│   └── processed/
├── public/                  ← fonts, favicon, static images, 3D fallback images
├── src/
│   ├── content/
│   │   ├── chapters/        ← baiXX/chuong-YY.md: the guide files, word for word
│   │   ├── lessons/         ← baiXX.json: per-lesson extras (widgets, facts)
│   │   ├── syllabus.json    ← every lesson's chapter numbers and names
│   │   └── course.json
│   ├── content.config.ts    ← the zod schema
│   ├── components/
│   │   ├── ui/              ← shadcn
│   │   ├── starlight/       ← our replacements for five Starlight parts (section 10)
│   │   ├── landing/
│   │   ├── lesson/
│   │   ├── widgets/
│   │   └── three/
│   ├── layouts/
│   ├── pages/               ← index.astro, bai/[id].astro, bai/[id]/[chapter].astro, styleguide.astro, 404.astro
│   ├── lib/                 ← motion.ts, shared helpers
│   └── styles/            ← tokens.css (shared), global.css (home, styleguide, 404), starlight.css (lesson pages)
├── scripts/                 ← one-off helpers (build-syllabus.mjs)
├── tests/                   ← Playwright screenshots, the verbatim check
├── screenshots/             ← screenshots for me to approve (not committed; in .gitignore)
├── opencode.json, .claude/settings.json   ← tool permissions (section 8)
├── astro.config.mjs, package.json, tsconfig.json
└── dist/                    ← build output (not committed)
```

Do not add a top-level directory outside this list without asking.

## 3. npm scripts (keep these exact names)

| Script | What it does |
|---|---|
| `npm run dev` | dev server at http://localhost:4321 |
| `npm run build` | build into `dist/` |
| `npm run preview` | serve the build |
| `npm run check` | `astro check` (type errors, schema errors) |
| `npm run shots` | Playwright screenshots the main pages at 360 px and 1440 px, light and dark, into `screenshots/` |
| `npm run verbatim` | checks every built chapter page against its guide file: code blocks character for character, every word in order |
| `npm run qa` | runs `check`, `build`, `verbatim`, `shots` in sequence |

## 4. Coding conventions

- Display-only parts are written in `.astro`, not React. React is only for parts that need interactivity, hydrated with `client:visible` (preferred) or `client:load` (the hero only, if needed).
- Data comes from content collections only. Never hard-code lesson content in a component.
- One component per file, PascalCase names. Props are explicitly typed. No dead code, no `console.log`.
- Style with Tailwind classes built on tokens; no colour codes or arbitrary px values inside components (except where a token is being defined).
- Visible UI strings are Vietnamese, with reused labels centralized (e.g. `src/lib/strings.ts`). Identifiers, file names and comments are English.
- Images carry `width`/`height` and a meaningful `alt`.
- No premature optimization, no abstraction before the second use.

## 5. 3D (only once the 3D milestone is approved)

- At most one 3D scene per page, and only in the hero.
- Lazy-loaded (dynamic import + `client:visible`). Always a static SVG/image fallback for WebGL failures, weak machines, or reduced motion.
- Models built from basic primitives or made by us; never a model downloaded under an unclear license.

## 6. Performance budget

- Initial JS per page < 200 KB (gzip); a lazy-loaded 3D scene < 400 KB (gzip).
- Fonts < 250 KB in total.
- Lighthouse mobile ≥ 90 for Performance, Accessibility and Best Practices.

## 7. Browsers

Current Firefox, Chrome and Safari. I use Firefox on Fedora, so Firefox is the reference. A feature missing from any of the three is used only as an enhancement layer; without it the site still works well.

## 8. Permissions: what the agent settles alone

Both tools are configured so I do not have to approve each command: `opencode.json` for OpenCode and `.claude/settings.json` for Claude Code. Keep the two in step — a rule added to one belongs in the other.

- **Inside the project directory the agent decides for itself**: editing files, running the npm scripts, installing the packages listed in section 1, and letting Playwright download its browsers. None of that needs my approval.
- **Outside the project directory**: nothing is read or changed without asking, with two exceptions I approved on 2026-12-28 for generating lessons:
  - `~/Github_Project/learning-stm32/` (the course material): **read only**. Reading needs no approval; editing or writing there is refused.
  - `~/stm32-scratch/` (a scratch area for trying builds): read, write and run commands without approval.
  - In `opencode.json` these are rules at the end of `permissions`: `external_directory` allowed for both, then `edit` denied for `learning-stm32`. OpenCode expands a leading `~/` in `external_directory`, `read` and `edit` resources, and `*` there matches across `/`.
  - In `.claude/settings.json` both are in `permissions.additionalDirectories`, written relative to the project (`../learning-stm32/`, `../../stm32-scratch/`), the form Claude Code's documentation shows. The deny rule is `Edit(~/Github_Project/learning-stm32/**)`. There is no `Write(...)` rule on purpose: Claude Code accepts a `Write(path)` rule but never matches it, and `Edit(path)` already covers writing.
  - Neither tool can fully stop a shell command from writing into `learning-stm32` (Claude Code's `Edit` deny does catch redirections and the file commands it recognizes, such as `sed` and `tee`). The agent still never changes anything there.
- **`sudo` and `dnf`** may be proposed and run, but the tool stops and asks me first, and I type my own password. Passwordless sudo is never configured, and a password never goes into a file, a command or an environment variable.
- **Deleting**: files I own move to `_to_delete/` and the agent tells me (`AGENTS.md` section 3). `rm` is only for build output and temporary files the agent created itself; the tool asks before any `rm` anyway.
- **Always asked**: `rm`, `sudo`, `dnf`, `git push`, `git reset --hard`, `git clean`. **Always refused**: `dd`, `mkfs`, and reading `.env` files.
- OpenCode applies the **last matching rule**, so in `opencode.json` the broad `*` rules come first and the specific exceptions last. Claude Code resolves by strength instead: `deny` beats `ask`, and `ask` beats `allow`. The two files therefore look different on purpose while meaning the same thing.

## 9. Deploy

The site is deployed by **Cloudflare Workers** (static assets only, no Worker script), connected to the GitHub repo through Workers Builds. **Every push to `main` rebuilds and republishes the site by itself**: Cloudflare runs `npm run build`, then `npx wrangler deploy`.

- The configuration is `wrangler.jsonc` at the repo root: the Worker `name`, a `compatibility_date`, and `assets` pointing at `./dist` with `not_found_handling: "404-page"`, so an unknown URL gets `dist/404.html` with a 404 status. No `main` key: an assets-only Worker does not need one.
- Default `html_handling` (`auto-trailing-slash`): `/bai/bai02` redirects to `/bai/bai02/`, which serves `dist/bai/bai02/index.html`.
- Wrangler is **not** a project dependency; Cloudflare's build fetches it with `npx`. To check the configuration locally without deploying: `npm run build && npx wrangler deploy --dry-run`. Its local state folder `.wrangler/` is git-ignored.
- Because a push to `main` publishes the site, the push rule in `docs/07-GIT.md` is also the deploy rule. The agent never runs `wrangler deploy` itself (without `--dry-run`) and never touches the Cloudflare account.

## 10. Starlight (lesson and chapter pages)

Starlight 0.43 lays out `/bai/baiXX` and `/bai/baiXX/chuong-YY` only. The home page, `/styleguide` and `404` are plain Astro pages and do not change.

- **Our pages, Starlight's layout.** Both routes are still our own files in `src/pages/bai/`, wrapped in Starlight's `<StarlightPage>` component (the documented way to use its layout on custom pages). The guide files are still rendered by our loader, never by Starlight's Markdown pipeline, so `npm run verbatim` keeps its meaning and `expressiveCode` is off.
- **The `docs` collection** is required by Starlight and is empty on purpose (`loader: () => []`). Its schema is `docsSchema()` extended with the two fields our pages pass: `status` and `hideTitle`. The build prints one warning about this empty collection.
- **Sidebar** is built in `src/lib/sidebar.ts` when the config loads, from `course.json`, `syllabus.json` and the chapter files: the four groups, every lesson collapsed (the current one opens by itself), "Tổng quan bài" then every chapter. A chapter without a file gets the class `chapter-missing` and a "Chưa có" badge.
- **Language**: one root locale, `lang: "vi"`, so Starlight's built-in Vietnamese strings are used.
- **Styling**: `src/styles/starlight.css` is Starlight's `customCss`. It follows the setup in Starlight's Tailwind guide (layer order, `@astrojs/starlight-tailwind`, Tailwind theme and utilities) plus Tailwind's Preflight in the lowest layer, which our components rely on, then `tokens.css` and the mapping of Starlight's variables.
- **Overrides** (`components` in `astro.config.mjs`): `SiteTitle`, `ThemeProvider`, `ThemeSelect`, `MarkdownContent`, `PageTitle`, in `src/components/starlight/`. Theme and motion use one setting for the whole site (`stm32:theme`, `stm32:motion`); the boot script is `src/lib/boot-prefs.ts`, shared with `BaseLayout.astro`, and sets both the `dark` class (our tokens) and `data-theme` (Starlight).
- **Search**: Pagefind, Starlight's default. It ignores diacritics by default (`exactDiacritics` off), so "khoi tao" finds "khởi tạo". It treats "đ" and "d" as different letters, so "dinh" does not find "định"; Starlight exposes no option to change that. Chapters without a file are left out of the index (`pagefind: false`). The home page and styleguide are not indexed.
- **Our own 404 stays**: `disable404Route: true`.
- **`site`** in `astro.config.mjs` is the public Cloudflare Workers address; with it Starlight builds `sitemap-index.xml` (through `@astrojs/sitemap`, which comes with Starlight).
- Moving from the home page to a lesson page is now a full page load: Starlight pages carry no `ClientRouter`, so the card-to-lesson view transition no longer plays. Accepted on 2026-12-28.

