# 02 – Design system

Every interface decision follows this file. To change the "vibe", change it here and in the tokens — never component by component.

## 1. Five keywords

**Modern · deep · cute · technical · uncluttered.**

- Modern, deep: a dark background with gradients and a soft glow, subtle frosted-glass cards, layered shadows, isometric (2.5D) illustration.
- Cute: soft rounded corners, rounded forms, bright colours, small delightful details (e.g. the chip has a "face", an LED blinks on completion).
- Technical: a clear code font, accurate diagrams, real figures, consistent memory-region colours.
- Uncluttered: plenty of whitespace, one idea per block, nothing crammed in.

Aim for the feel of well-crafted tech product sites, without copying anyone's interface, artwork or branding.

## 2. Colour (starting values, adjustable)

Declared as tokens in `src/styles/global.css` (Tailwind v4 `@theme`) and in shadcn's CSS variables. Components use tokens only and never write a colour code directly.

**Dark mode (default)**

| Token | Suggestion | Used for |
|---|---|---|
| `background` | very deep blue-black (around `#0A0F1E`) | page background |
| `surface` | lighter blue-black, slightly translucent (around `#121A2E` with opacity) | cards, blocks |
| `border` | very faint white (around 8–12%) | card borders |
| `foreground` | near-white (around `#E8ECF6`) | body text |
| `muted` | blue-grey (around `#8A94AD`) | secondary text |
| `primary` | bright teal (around `#3EE6C1`) | primary buttons, accents |
| `secondary` | purple (around `#8B7CFF`) | secondary accents, gradients |
| `warm` | coral pink (around `#FF7AA8`) | cute details, "misconception" |
| `success` / `warning` / `danger` | soft green / yellow / red | statuses |

**Light mode**: the same hues but on an off-white background, white cards, blue-black text; accents a little deeper so contrast still holds.

**Technical colours (identical across every lesson and every diagram)**

| Concept | Colour |
|---|---|
| Flash | blue |
| SRAM | teal |
| `.text` | deep blue |
| `.data` | orange |
| `.bss` | light purple |
| stack | pink |
| Stages `.c` / `.i` / `.s` / `.o` / `.elf` / `.bin` | a ramp running from purple to teal |

**Study statuses**: `done` = teal with a checkmark; `learning` = purple with a soft glowing border; `todo` = grey, dimmed but still readable.

Contrast: body text ≥ 4.5:1, large text ≥ 3:1, in both modes, including text on frosted glass.

## 3. Type

- Body: **Be Vietnam Pro** (good Vietnamese support). Code: **JetBrains Mono**. Both OFL-licensed, self-hosted in `public/fonts/` with their license files, only the weights actually used (e.g. 400, 500, 700), `font-display: swap`.
- Size scale (rem, phone → wide screen): caption 0.8125 · body 1 → 1.0625 · h3 1.25 → 1.5 · h2 1.75 → 2.25 · h1 2.25 → 3.5 · hero 2.75 → 4.5. Use `clamp()` so it scales smoothly.
- Body line length at most about 70 characters. Line height 1.6 for body, 1.15 for large headings.
- Always check that Vietnamese diacritics (ạ, ặ, ữ, ỗ, …) are never clipped or overlapping at any size.

## 4. Spacing, radii, shadows

- Spacing on a 4 px step (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).
- Radii: small 8 px (small buttons, labels), medium 14 px (cards), large 24 px (large blocks, hero).
- Shadows: 3 levels (low, medium, raised), each a soft multi-layer shadow; in dark mode add a thin bright top edge for depth.
- Frosted glass: moderate `backdrop-filter: blur()`, always with a solid fallback colour for browsers without support.
- Layout: a 12-column grid on wide screens, 4 columns on a phone; content container max around 1200 px.

## 5. Components

The base is shadcn/ui, adapted to the tokens. The site's own components (in `src/components/`):

| Component | Short description |
|---|---|
| `LessonCard` | a lesson card in the roadmap: number, title, group, status, percentage |
| `ProgressRing` | a progress ring that draws itself |
| `SectionDots` | the row of progress dots for a lesson's sections |
| `PipelineDiagram` | the clickable isometric build chain |
| `MemoryMap` | a to-scale Flash/SRAM map |
| `RememberCard` | a key-takeaway card |
| `MisconceptionCard` | the "I used to get this wrong" flip card |
| `TerminalBlock` | a command + output block, highlighted, with a copy button and an "output thật" label |
| `Quiz` | a scored quiz |
| `PredictReveal` | "predict first, then reveal" |
| `EmptyState` | the cute "Chưa học" placeholder |
| `ThemeToggle`, `MotionToggle` | light/dark and motion on/off buttons |

Every interactive component has all of its states: default, hover, pressed, keyboard focus, disabled, loading, empty. All of them are shown on `/styleguide`.

## 6. Illustration

- Isometric 2.5D style, drawn as SVG (light, sharp, recolourable from tokens). Real 3D is only used in the hero and only once approved (see `04-TECH.md`).
- Drawn by us, clean strokes, rounded forms, the same isometric angle everywhere.
- An original mascot is allowed (e.g. a Blue Pill chip with eyes), but only added once I agree.
- Icons: Lucide, at a consistent stroke weight.
- No stock photography, no photographs of ST documentation, no copyrighted characters.

## 7. Do and do not

Do: one strongest accent per screen; generous whitespace; short text; real figures given prominence; make the "Chưa học" state beautiful too.

Do not: rainbow gradients everywhere; too much glow; text over a noisy background; cards nested several layers deep; three different button styles for the same job; faint unreadable text just because it "looks nice".
