# 02 – Design system

Every interface decision follows this file. To change the "vibe", change it here and in the tokens — never component by component.

## 1. Five keywords

**Modern · deep · cute · technical · uncluttered.**

- Modern, deep: a dark background with gradients and a soft glow, subtle frosted-glass cards, layered shadows, isometric (2.5D) illustration.
- Cute: soft rounded corners, rounded forms, bright colours, small delightful details (e.g. the chip has a "face", an LED blinks on completion).
- Technical: a clear code font, accurate diagrams, real figures, consistent memory-region colours.
- Uncluttered: plenty of whitespace, one idea per block, nothing crammed in.

Aim for the feel of well-crafted tech product sites, without copying anyone's interface, artwork or branding.

## 2. Colour

The chosen direction is **"Mạch đêm"**: a deep blue-black ground with teal and purple accents. Values are declared once in `src/styles/global.css` — `:root` for light mode, `.dark` for dark mode — and mapped to shadcn's variable names in the `@theme inline` block. Components use token names only and never write a colour code directly.

Two other directions ("Lò hàn", warm orange and pink, and "Giấy pastel", light pastel) were built and compared on `/styleguide` and then dropped; see `memory/DECISIONS.md`.

**Dark mode**

| Token | Value | Used for |
|---|---|---|
| `background` | `#0A0F1E` | page background |
| `surface` | `#121A2E` | frosted-glass cards, raised blocks |
| `card` | `#111A2C` | cards |
| `popover` | `#16203A` | popovers, menus |
| `muted` | `#1A2440` | secondary background |
| `accent` | `#1E2A4A` | hover background |
| `border` / `input` | white at 10% / 14% | borders, field edges |
| `foreground` | `#E8ECF6` | body text |
| `muted-foreground` | `#8F9AB3` | secondary text |
| `primary` | `#3EE6C1` teal | primary buttons, accents |
| `secondary` | `#8B7CFF` purple | secondary accents, gradients |
| `warm` | `#FF7AA8` coral pink | cute details, "common mistake" cards |
| `success` / `warning` / `danger` | `#45D99B` / `#FFC861` / `#FF6F85` | states |

**Light mode** — the same hues on an off-white ground, accents deepened so contrast still holds.

| Token | Value | Token | Value |
|---|---|---|---|
| `background` | `#F5F8FD` | `foreground` | `#0E1428` |
| `surface` / `card` / `popover` | `#FFFFFF` | `muted-foreground` | `#525E7D` |
| `muted` | `#EBF0F9` | `primary` | `#0B7E6B` |
| `accent` | `#E4EBF7` | `secondary` | `#5B48E8` |
| `border` / `input` | `#DBE3F1` / `#CFDAEC` | `warm` | `#C23E76` |
| `success` / `warning` / `danger` | `#15825A` / `#8A5B00` / `#C32B44` | | |

**Technical colours (identical across every chapter and every diagram)**

| Concept | Token | Dark | Light |
|---|---|---|---|
| Flash | `mem-flash` | `#5AA9FF` | `#2563C7` |
| SRAM | `mem-sram` | `#3EE6C1` | `#0B7E6B` |
| `.text` | `seg-text` | `#6E92FF` | `#2A49C0` |
| `.data` | `seg-data` | `#FFA052` | `#B45309` |
| `.bss` | `seg-bss` | `#B79CFF` | `#6D4AD6` |
| stack | `seg-stack` | `#FF7AA8` | `#BE3A72` |

Build stages `.c` / `.i` / `.s` / `.o` / `.elf` / `.bin` use `stage-1` … `stage-6`, a ramp running from purple to teal.

**Statuses**: a chapter is `done` = teal with a checkmark (its guide is written) or `todo` = grey, dimmed but still readable. A lesson card can also be part-written, which uses `status-partial` (purple). Tokens `status-done`, `status-partial`, `status-todo`.

A written chapter also opens with the label of its file's `status`: `studied` → "Đã học" (teal, `status-done`), `ai-draft` → "Chưa kiểm duyệt" (amber, `warning`). In the sidebar, a chapter with no guide file is dimmed and carries a grey "Chưa có" badge.

**Syntax highlighting** uses the `--code-*` variables, which point at the technical colours, so code follows the theme instead of being frozen to one palette. The Shiki theme that emits them is `src/lib/code-theme.ts`.

Contrast: every text pair is at or above 4.5:1 and every technical colour at or above 3:1, in both modes, including text on frosted glass. Re-check with a script after changing any colour.

## 3. Type

- Body: **Be Vietnam Pro** (good Vietnamese support). Code: **JetBrains Mono**. Both OFL-licensed and self-hosted in `public/fonts/` with their licence files; `@font-face` lives in `src/styles/fonts.css`. Only the latin and vietnamese subsets, and only the weights used: 400 / 500 / 700 for the body face and 400 for the code face — 140 KB in total, `font-display: swap`.
- Size scale (rem, phone → wide screen): caption 0.8125 · body 1 → 1.0625 · h3 1.25 → 1.5 · h2 1.75 → 2.25 · h1 2.25 → 3.5 · hero 2.75 → 4.5. Use `clamp()` so it scales smoothly.
- Body line length at most about 70 characters. Line height 1.6 for body, 1.15 for large headings.
- Always check that Vietnamese diacritics (ạ, ặ, ữ, ỗ, …) are never clipped or overlapping at any size.

## 4. Spacing, radii, shadows

- Spacing on a 4 px step (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).
- Radii: small 8 px (`rounded-sm`: labels, chips), medium 14 px (`rounded-lg`: buttons, cards), large 24 px (`rounded-2xl`: large blocks, hero). Three in-between steps (10, 18, 32 px) exist because shadcn components reference the whole `--radius-*` ladder.
- Shadows: 3 levels (`shadow-low`, `shadow-mid`, `shadow-raised`), each a soft multi-layer shadow; in dark mode each carries a thin bright top edge for depth.
- Frosted glass: the `.glass` class — a solid `surface` colour, with `backdrop-filter: blur(14px)` added only where the browser supports it.
- Layout: a 12-column grid on wide screens, 4 columns on a phone; content container `max-w-(--container-page)`, 1200 px.

## 5. Components

The base is shadcn/ui, adapted to the tokens. The site's own components (in `src/components/`):

| Component | Short description |
|---|---|
| `LessonCard` | a lesson card in the roadmap: number, title, group, and how many chapters have a guide |
| `CoverageRing` | a ring that draws itself, showing how many chapters have a guide |
| `ChapterNav` | a lesson's table of contents: every chapter, written or not, each linking to its page |
| `ChapterStatusBadge` | "Đã học" / "Chưa kiểm duyệt" at the top of a written chapter, from its `status` |
| `.chapter-prose` (CSS, `tokens.css`) | the look of a guide file's Markdown: headings, lists, tables, inline code, the intro quote, code blocks with a language label and a copy button, and the callouts for "Kết quả mong đợi" (primary) and "Tự kiểm tra" (warm) |
| `PipelineDiagram` | the clickable isometric build chain |
| `MemoryMap` | a to-scale Flash/SRAM map |
| `CommonMistakeCard` | the "Lỗi hiểu thường gặp" flip card: "Hiểu sai" on the front, "Thực tế" on the back, word for word from the guide |
| `Quiz` | the "Tự kiểm tra" quiz: the guide's question, its "Đáp án" behind a reveal, and self-marking (Đúng / Chưa đúng) with a running score |
| `PredictReveal` | "predict first, then reveal" |
| `EmptyState` | the cute "Chưa có hướng dẫn" placeholder |
| `SampleBanner` | the "Đây là dữ liệu mẫu" notice, shown while `course.json` has `sample: true` |
| `ThemeToggle`, `MotionToggle` | light/dark and motion on/off buttons |

**Lesson and chapter pages use Starlight's layout** (see `04-TECH.md`): its header with search, the left sidebar (four groups → lessons → chapters), the "Trên trang này" table of contents on the right and its previous/next links. The home page, `/styleguide` and 404 keep their own layout. To make both look like one site:

- `src/styles/starlight.css` points Starlight's variables (`--sl-color-*`, `--sl-font`, `--sl-font-mono`, `--sl-shadow-*`, `--sl-text-h1`) at the tokens above, so colour, fonts and shadows follow light and dark like everywhere else; badges, the current sidebar item and the search box use the `radius-*` tokens; the header is frosted glass and the main area carries the same soft glow as the home page.
- Five Starlight parts are replaced by ours (`src/components/starlight/`): the site title becomes `SiteBrand` (the "F1" mark and name, as in the home page header), the theme menu becomes `ThemeToggle` + `MotionToggle`, the theme start-up script is the site's own (one setting for every page), the content wrapper drops Starlight's Markdown styles (`.chapter-prose` styles the guide text instead), and the page title shows `ChapterStatusBadge`.
- Starlight's own UI words are its built-in Vietnamese ("Tìm kiếm", "Trên trang này", "Tổng quan", "Trước", "Tiếp").

Every interactive component has all of its states: default, hover, pressed, keyboard focus, disabled, loading, empty. All of them are shown on `/styleguide`.

## 6. Illustration

- Isometric 2.5D style, drawn as SVG (light, sharp, recolourable from tokens). Real 3D is only used in the hero and only once approved (see `04-TECH.md`).
- Drawn by us, clean strokes, rounded forms, the same isometric angle everywhere.
- An original mascot is allowed (e.g. a Blue Pill chip with eyes), but only added once I agree.
- Icons: Lucide, at a consistent stroke weight.
- No stock photography, no photographs of ST documentation, no copyrighted characters.

## 7. Do and do not

Do: one strongest accent per screen; generous whitespace; short text; real figures given prominence; make the "Chưa có hướng dẫn" state beautiful too.

Do not: rainbow gradients everywhere; too much glow; text over a noisy background; cards nested several layers deep; three different button styles for the same job; faint unreadable text just because it "looks nice".
