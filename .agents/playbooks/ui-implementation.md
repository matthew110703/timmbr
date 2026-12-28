# Playbook: UI Implementation

Use for Storefront, Console, Companion, Design System (`@timmbr/ui`, `@timmbr/native-ui`, `@timmbr/motion`), or Storybook UI work.

1. **Load owning context only:** Read the target app's nested `AGENTS.md` plus `.agents/rules/component-organization.md` (and `motion-guidelines.md` / `.agents/skills/timmbr-motion/SKILL.md` only if animations are touched).
2. **Design-system & RSC first:**
   - Compose from `@timmbr/ui`, `@timmbr/icons`, `@timmbr/motion` (web) or `@timmbr/native-ui` (Companion). Never import web UI packages into `apps/companion`.
   - Default to Server Components for `GET` reads; use `"use client"` only for interactive islands.
   - Co-locate route-specific components in `_components/` (never pollute global `src/components/`).
3. **Handle full UX states:** Cover loading, error, empty, keyboard/accessibility, and reduced-motion (`motion={false}`) states.
4. **Verify real rendered behaviour (not build alone):**
   - Run `lint`, `typecheck`, unit tests, and `build` for affected projects.
   - Verify the actual rendered UI: browser inspection / Playwright (`@smoke` or targeted spec) for web; Storybook build when DS components change; Vitest + Expo typecheck/device guidance for Companion.
   - If browser automation is unavailable in the active host, run Playwright CLI or Testing Library DOM tests and explicitly state the visual verification limitation.
