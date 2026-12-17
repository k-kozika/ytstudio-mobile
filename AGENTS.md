# Repository Guidelines

## Project Structure

This userscript adapts YouTube Studio for narrow screens and touch input. `src/main.ts` initializes the viewport, injects CSS, and starts the controls and touch handlers. Keep interaction logic in `src/controls.ts`, `src/touch.ts`, or `src/reports.ts`. Import feature stylesheets through `src/style.css`. Add new labels to both `src/messages/en.ts` and `src/messages/ja.ts`.

`studio/` contains a reference snapshot of Studio assets. Make layout fixes in `src/`. The scripts in `scripts/` support snapshot collection and width audits.

## Build and Development

Run these commands from the repository root with Node.js and pnpm.

- `pnpm install --frozen-lockfile` installs the locked dependencies.
- `pnpm run dev` starts the Vite userscript development server.
- `pnpm run build` type-checks the source and build configuration, then generates `dist/youtube-studio-mobile.user.js`. See [installation instructions](README.md#installation) to try it in Studio.
- `pnpm exec playwright install chromium webkit` installs both test browsers.
- `pnpm test` rebuilds the userscript and runs Playwright in both browsers.

## Coding Style

Use strict TypeScript, two-space indentation, single quotes, and camelCase function and variable names. Follow the existing semicolon-free style in `src/` and `tests/`. No separate formatter or linter is configured.

Scope CSS overrides under `html[data-ysm]` and prefix custom properties with `--ysm-`. Preserve pinch zoom and reuse Studio’s native controls. Keep the userscript free of network requests, credential access, and persistent storage.

## Testing Guidelines

Add regression cases to `tests/<feature>.spec.ts`. Use `studio()` from `tests/fixture.ts` with anonymized HTML and saved CSS. Keep requests local and never execute captured Studio JavaScript.

For layout changes, check for overflow at 320, 390, 768, and 1024px. After rebuilding, run a focused spec with `pnpm exec playwright test tests/navigation.spec.ts`. No coverage percentage is configured.

## Commits and Pull Requests

The only commit, `first commit`, establishes no naming convention. Use short, imperative subjects such as `Fix subtitle navigation after a tap`.

Describe the affected screen, reproduction steps, and test results. Link related issues when available. For visual changes, include anonymized before-and-after screenshots with the browser, viewport size, and orientation. Keep HAR files and account details private.
