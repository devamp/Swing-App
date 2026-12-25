# AGENTS.md — Swing App

## Purpose and known context

Help develop and maintain Swing App with consistent product behavior, branding, and implementation quality.

The available project materials contain tennis and pickleball imagery, Swing logos, app icon variants, and a player empty-state illustration. They do not establish the app's feature set, architecture, platform, or backend. Confirm those details from the actual application repository and current requirements before implementing changes.

## Project materials

- Treat every file under `sources/` as read-only reference material.
- Do not edit, rename, move, or delete synced project files. They may be replaced when this ChatGPT project is synced again.
- Preserve original design assets. Save new exports and deliverables under a descriptive subdirectory of `output/`, unless the task specifies another destination.
- When working in an application repository, follow its applicable `AGENTS.md` files and established structure. Do not treat this reference mirror as an application checkout.

## Working approach

- Read the relevant requirements, nearby implementation, and existing conventions before changing files.
- Make the smallest complete change that satisfies the request. Avoid unrelated refactors, new dependencies, or speculative features.
- Use existing components, utilities, design tokens, and data access patterns where available.
- Resolve routine, reversible implementation choices independently. Ask a focused question when missing information materially affects the result.
- Distinguish confirmed requirements from assumptions. Never invent screens, APIs, credentials, business rules, or completed integrations.
- Preserve unrelated work and existing behavior outside the requested scope.

## Brand and visual assets

- Use the product name **Swing** consistently in user-facing copy unless current requirements specify otherwise.
- Reuse the provided Swing wordmark, logo, court illustrations, racket and paddle icons, and empty-state artwork when appropriate.
- Existing asset names reference dark green `#163D38` and off-white `#F5F7F2`. Treat these as brand cues; use an established design system's tokens when available.
- Inspect assets before selecting a variant. Verify transparency, padding, dimensions, and background compatibility.
- Preserve aspect ratios and intentional spacing. Avoid stretching, clipping, recoloring, or recreating brand assets without a task requirement.
- Keep tennis and pickleball imagery accurate to the sport. Use combined imagery only where the interface represents both.
- For app icons, confirm the target platform's requirements before choosing or exporting a variant.

## Product and interface quality

- Follow confirmed user journeys and terminology rather than adding assumed features.
- Keep sport-specific rules and labels explicit wherever tennis and pickleball differ.
- Use concise, friendly copy and clear action labels.
- For data-driven screens, handle loading, empty, error, and success states as applicable. Distinguish an empty result from a failed request.
- Give empty states a useful explanation and an appropriate next action when one exists.
- Use semantic controls, accessible names, readable contrast, visible focus states, and usable touch targets.
- Support the screen sizes and input methods required by the actual application. Check that layouts tolerate long text and larger text settings.

## Implementation

- Detect the actual framework, language, package manager, and scripts from repository files. Do not assume a technology stack.
- Follow existing formatting, naming, typing, component boundaries, and error-handling patterns.
- Keep domain logic separate from presentation where the architecture supports it.
- Use the existing configuration and secret-management mechanisms. Never commit credentials or include personal data in logs or fixtures.
- When handling user data, follow existing authorization and validation patterns. Do not rely on hidden interface controls for access enforcement.
- Label mock data clearly and keep it within the project's established development or test setup.
- Update relevant documentation when changing setup, configuration, or externally visible behavior.

## Validation and handoff

- Run the repository's relevant checks for the change using its documented commands. Do not invent commands or claim checks passed without running them.
- Add or update tests when behavior changes warrant them, focusing on observable outcomes and meaningful failure cases.
- For visual changes, inspect the affected screens or exported assets at the intended sizes and backgrounds.
- For asset-only work, verify output dimensions, transparency, and file format as applicable.
- Report what changed, where the deliverables are, and how the result was verified.
- State any remaining assumptions, failed checks, or checks that could not run, with their practical impact.
