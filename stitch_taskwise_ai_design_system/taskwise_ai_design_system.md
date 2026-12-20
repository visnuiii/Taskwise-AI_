---
name: "TaskWise AI — Obsidian Precision"
description: "A refined dark academic productivity design system combining Linear-grade structural precision, crisp typographic hierarchy, and restrained crimson and violet accents."
---

## Overview

TaskWise AI is an academic task prioritization and productivity SaaS for university students managing multiple courses, deadlines, and complex assignments using the SMART multi-criteria method and Google Gemini AI.

The design system embodies **Obsidian Precision**: a calm, high-trust dark interface inspired by Linear, Raycast, Height, and Notion. Visual hierarchy relies on deliberate tonal surface stepping, tabular numerical clarity, and generous breathing room rather than heavy borders, neon glows, or decorative gradients. Crimson red (`#E53945`) serves as the disciplined primary brand accent for key actions and active navigation, while violet (`#8B5CF6`) is reserved strictly for AI-powered analysis and subtask breakdown workflows.

## Colors

The palette is built on deep slate-navy dark surfaces (`#090D16` to `#17243A`) that prevent halation and maintain crisp readability. Semantic priority and status colors are paired with deep tinted containers for badges and indicators.

- **Backgrounds & Surfaces:** Deep obsidian navy (`#090D16`) anchors the viewport, stepping upward to sidebar (`#0B1120`), secondary (`#0E1422`), card (`#121C2E`), and elevated (`#17243A`) surfaces.
- **Primary Brand Accent:** Crimson (`#E53945`) is used sparingly for primary CTAs, active navigation highlights, and key brand moments—never as a full-card background.
- **AI Accent:** Violet (`#8B5CF6`) signals Gemini AI capabilities, analysis triggers, and generated insight containers.
- **Priority & Status:** Critical (`#F43F5E`), High (`#F59E0B`), Medium (`#38BDF8`), Low (`#94A3B8`), and Success (`#10B981`) communicate urgency and completion state unambiguously.

```yaml
colors:
  background: "#090D16"
  background-secondary: "#0E1422"
  sidebar: "#0B1120"
  surface: "#121C2E"
  surface-elevated: "#17243A"
  border: "#26354B"
  on-surface: "#F1F5F9"
  on-surface-secondary: "#94A3B8"
  on-surface-muted: "#77859A"
  crimson: "#E53945"
  crimson-hover: "#BB152B"
  crimson-tint: "#2B1615"
  crimson-text: "#FF8887"
  ai-violet: "#8B5CF6"
  ai-violet-tint: "#23005C"
  ai-violet-text: "#B89BFF"
  critical: "#F43F5E"
  critical-tint: "#3B0A18"
  high: "#F59E0B"
  high-tint: "#2E1E04"
  medium: "#38BDF8"
  medium-tint: "#0B2538"
  low: "#94A3B8"
  low-tint: "#1E293B"
  success: "#10B981"
  success-tint: "#062B20"
  white: "#FFFFFF"
```

## Typography

**Plus Jakarta Sans** drives page titles and section headings with geometric confidence, **Inter** handles body copy, table cells, and form controls for maximum legibility, and **JetBrains Mono** renders SMART scores, course codes, and numerical statistics with `tabular-nums` alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "JetBrains Mono"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop views (`1280px`–`1440px`) pair a compact `240px` collapsible left sidebar with a fluid main content area capped at `1280px` max-width and `24px`–`32px` page padding. A strict `4px`/`8px` spacing scale aligns every grid track, card padding, and form row. On tablet (`768px`) and mobile (`390px`), the sidebar collapses into a toggleable drawer, multi-column grids stack cleanly to single-column, and data tables adapt into compact task cards with zero horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established primarily through **tonal surface stepping** (`#090D16` background -> `#121C2E` card -> `#17243A` elevated) paired with crisp `1px` low-contrast borders (`#26354B`). Drop shadows are subtle and reserved for floating modals, dropdowns, and elevated popovers. Glassmorphism, backdrop-blur, and neon outer glows are strictly avoided.

## Shapes

Consistent, restrained corner radii give the interface a precise engineering feel. Cards and containers use `12px` (`md`), interactive buttons and inputs use `8px` (`DEFAULT`), compact badges and tags use `6px` (`sm`), and circular avatars use `full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion in TaskWise AI is crisp, GPU-friendly, and purposeful—inspired by Linear, Raycast, and Framer. Page entrances use a subtle fade and `10px` upward translation (`240ms`), interactive state changes resolve within `150ms`, and progress or chart bars fill smoothly (`650ms`) via `transform: scaleX/scaleY` to avoid layout recalculations. Continuous decorative loops, bouncing, and neon glows are avoided, and `prefers-reduced-motion: reduce` disables all non-essential motion.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  page-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
  bar-fill:
    duration: 650ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, encouraging, and objective—like a sharp academic mentor. Avoid hype or buzzwords.
- **Language:** Natural, professional Indonesian for all UI copy, labels, headings, and realistic academic sample data (e.g., *Basis Data Lanjut*, *Kecerdasan Buatan*, *Rekayasa Perangkat Lunak*).
- **Capitalisation:** Sentence case for descriptions, table headers, and form labels; concise title case for navigation items and page titles.
- **Action Labels:** Specific verb-noun phrases (*Tambah Tugas*, *Analisis Prioritas Sekarang*, *Buat Breakdown Subtugas*), never generic *OK* or *Submit*.
- **Numbers & Dates:** Indonesian date formatting (`18 Des 2026`) and `tabular-nums` for all SMART scores (e.g., `89.4`), percentages, and counts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
