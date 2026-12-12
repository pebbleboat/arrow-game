---
name: arrows-game
description: Build the Arrows puzzle game in this React Native project. Use when creating game screens, hooks, shared UI, or SVGs in the arrows codebase.
---

# Arrows Game — Coding Conventions

## Feature structure
Every feature/screen uses exactly two files:
- `index.tsx` — UI only (layout, shared components, hook wiring)
- `useHook.ts` — logic only (state, handlers, side effects). No JSX.

## Text
All user-visible text uses `app/shared/Heading.tsx`.
Do not use raw `<Text>` for titles, labels, or messages.

## Shared components
Before creating anything new, check `app/shared/` and `app/shared/index.ts`.
Reuse: Button, Heading, Loader, CardWrapper, Chip, Divider.

## SVGs
All SVGs go in `app/svgs/index.tsx` as named exports.
Import from `app/svgs` — never inline `<Svg>` in screens.

## Code quality
- Minimal state — only what the UI requires
- No over-optimization (no memo/useCallback unless proven necessary)
- No extra abstractions or helper files for one-off logic
- Pure game logic (path check, win condition) goes in `app/game/engine/` as plain TS

## Styling
Use `tw` from `app/utils/tailwind.ts` with tailwind.config.js theme colors.

## Reference
Follow `app/screens/home/` and `app/screens/level/` as the index + useHook pattern.
