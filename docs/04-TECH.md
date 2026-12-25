# 04 – Technology and coding conventions

## 1. The settled stack

| Thing | Used for |
|---|---|
| **Astro** (latest stable), `output: "static"` | the site framework, static page generation, content collections |
| **React** (Astro islands) | interactive parts only |
| **TypeScript** strict | all code |
| **Tailwind CSS v4** | styling, tokens in `@theme` |
| **shadcn/ui** | base components (added with the shadcn CLI) |
| **Motion** (`motion`, imported from `motion/react`) | motion inside React |
| **Lucide** (`lucide-react`) | icons |
| **Shiki** (bundled with Astro) | code highlighting at build time |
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
│   │   ├── lessons/         ← bai01.json … bai24.json
│   │   └── course.json
│   ├── content.config.ts    ← the zod schema
│   ├── components/
│   │   ├── ui/              ← shadcn
│   │   ├── landing/
│   │   ├── lesson/
│   │   ├── widgets/
│   │   └── three/
│   ├── layouts/
│   ├── pages/               ← index.astro, bai/[id].astro, styleguide.astro, 404.astro
│   ├── lib/                 ← motion.ts, shared helpers
│   └── styles/global.css
├── tests/                   ← Playwright scripts (screenshots, basic checks)
├── screenshots/             ← screenshots for me to approve (not committed; in .gitignore)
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
| `npm run qa` | runs `check`, `build`, `shots` in sequence |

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
