# Agents Guide

## Project Overview

This repository is a Vite + React + TypeScript MVP for the SIMUGO medical representative compliance module. It is currently a static frontend demo with hard-coded data and no backend service.

Primary product surface:
- Compliance dashboard
- Training task flow
- Representative management
- Personal compliance profile
- Drug knowledge display
- Audit preview and export demo

## Tech Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS 4
- lucide-react for icons
- Recharts for charts

## Key Files

- `src/App.tsx`: Main application shell, routing state, page components, modals, interaction logic.
- `src/data.ts`: Static domain data and shared interfaces.
- `src/styles.css`: Global styles and design tokens.
- `NEXT_SPRINT.md`: Current product requirements and acceptance criteria.
- `package.json`: Scripts and dependencies.

The `SIMUGO_medical_UX 优化/` directory contains UX reference material and older/prototype assets. Treat it as reference unless a task explicitly asks to modify it.

## Commands

Install dependencies:

```bash
npm install
```

Run local development server:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Implementation Notes

- Keep the app frontend-only unless the user explicitly asks for backend work.
- Prefer changes in `src/App.tsx` and `src/data.ts` for Sprint 1 work, matching `NEXT_SPRINT.md`.
- Do not commit `.env.local` or API keys.
- Use `VITE_` prefixed environment variables for browser-side configuration.
- Preserve existing Chinese product copy and domain terminology.
- Keep UI changes consistent with the current restrained compliance-workbench style.
- Use `lucide-react` icons for new controls when an icon is useful.
- Use structured data from `src/data.ts` instead of duplicating domain records in components.

## Testing And Verification

There is no dedicated test suite in this repo. For code changes:

1. Run `npm run build`.
2. For UI changes, run `npm run dev` and verify the affected workflow in a browser.
3. Check that no console errors appear during the touched flow.

## Product Constraints From Current Sprint

- The MVP is intentionally static and browser-only.
- Drug knowledge upload should use client-side file reading and a browser-side model API call when implemented.
- Audit export should generate a real downloadable HTML file via `Blob` and `URL.createObjectURL`.
- Role switching is display-layer only and does not require authentication or persistence.

## Agent Workflow

- Read `NEXT_SPRINT.md` before implementing Sprint 1 requirements.
- Keep edits scoped to the requested feature or bug.
- Avoid unrelated refactors.
- If adding dependencies, explain why they are necessary and prefer existing libraries first.
- When changing UI, verify both desktop and narrow viewport behavior.
