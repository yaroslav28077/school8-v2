# Gymnasium redesign implementation plan

> **For agentic workers** — Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task by task. Check boxes record progress.

**Goal** — Implement the selected miniature concept across the public Ukrainian school website.

**Architecture** — Preserve the existing Astro layout, data and CMS schema. Local fonts, responsive images, native controls and shared CSS support a hero with several pre-rendered views of the school.

**Tech stack** — Astro 7, TypeScript, CSS, Blender and Playwright.

**Spec** — [Approved concept](../specs/2026-12-26-gymnasium-design.md)

## Global constraints

Preserve content, destinations, current CMS and external service contracts. Keep admin, API, hosting and publication untouched. Use Ukrainian UI, Onest with Cyrillic and the existing emblem. Never show both desktop navigation and a mobile menu button. Respect reduced motion.

## Review focus

- An open mobile drawer must release focus and scrolling after a resize to desktop.
- Large text or a long Ukrainian title must wrap at 320 px.
- A failed secondary render must leave a visible image.
- A reduced motion visitor must be able to change angle without waiting for an animation.
- A visitor must still find every school service, even when the announcement is dismissed.

---

### Task 1 • Shared frame

**Files** — src/layouts/BaseLayout.astro, src/components/nav/{Header,CampusNavigator,Footer}.astro, src/styles/{tokens,layout}.css, public/fonts, tests/design.py.

**Interface** — Retain the current header triggers and CMS menuItems. The desktop navigation and #open-mobile-menu have mutually exclusive visibility.

- [x] Add and run the navigation test before changing the layout. Require `assert desktop_visible != menu_visible`, local Onest and an unlocked page after changing from 390 to 1440 with the menu open.
- [x] Bundle the font and license, style header and footer, adjust focus and resize handling, and check search and accessibility mode.
- [x] Run `python tests/design.py nav` against port 3000. Require no assertion failures. Commit the checked changes by path.

### Task 2 • Main entrance

**Files** — src/components/interactive/CampusModel.astro, src/pages/index.astro, src/styles/home.css, public/assets/campus, tests/design.py.

**Interface** — CampusModel renders with no props. Keep #open-video, #bell-toggle, #schedule-toggle and the configured school destinations. Provide real buttons for different angles.

- [x] Add and run the hero test against the old hero. Require `assert image.evaluate('(i) => i.naturalWidth > 0')` even when a secondary view is blocked. Verify switching under reduced motion.
- [x] Render wider wings, a more accurate entrance and birches in Blender. Encode local WebP views. Serve the initial view without waiting on scripts and swap only after successful loading.
- [x] Rebuild the hero and quick links. Keep the title, admission, video, diary, bell and schedule actions usable without scrolling through effects.
- [x] Run `python tests/design.py hero` and inspect screenshots at 390 and 1440. Commit changed paths.

### Task 3 • Editorial content and service pages

**Files** — src/pages/index.astro, src/styles/{home,blocks}.css, src/components/blocks/PageHero.astro, src/pages/{schedule,appeal,appeal-success,404,ostapenko}.astro as needed, tests/design.py.

**Interface** — Preserve news category filters, year controls, all block types and existing URLs. Use the shared visual language with a quieter memorial variant.

- [x] Add tests for mobile overflow and service reachability after banner dismissal. Require `assert scroll_width <= viewport_width + 1` across public pages. Run on the baseline.
- [x] Implement the news layout, real photography, transparency and team sections, restrained memorial, page hierarchy, list, portrait and form styling. Retain CMS content and keyboard access.
- [x] Run `npm run check`, `npm run build`, `python tests/design.py`. Require zero errors and passing browser checks. Inspect final screenshots. Commit scoped changes, leave local only.
